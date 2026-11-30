import { after } from "next/server";
import { config } from "../config";
import { getFiles, getStore } from "../store";
import { logError } from "../errors";
import { sendEmail } from "../email/send";
import { sign, verify } from "../security/tokens";
import { deleteProject, type Project } from "../projects";
import { orderUrl, type Order } from "../payments/orders";
import { CHARACTERS } from "./characters";
import { getVideoSettings, videoConfig } from "./config";
import { childNames, characterOf, parseVideo, type VideoData } from "./model";
import { writeScript } from "./script";
import { ConfigError, mp3Seconds, synthesize } from "./tts";
import { downloadRender, renderCostEur, renderStatus, startRender } from "./provider";
import { composeVideo } from "./compose";
import { videoReadyEmail } from "./emails";

/**
 * Cola de trabajos del vídeo mágico, persistida en la base de datos (colección «videojobs»).
 *
 *   guion → voz → render (proveedor) → espera del render → montaje → entrega por correo
 *
 * - No depende del navegador: el primer empujón lo da el webhook de Stripe al confirmar el pago
 *   y los siguientes, el aviso del proveedor de vídeo (callback), las visitas a la página del
 *   pedido, el panel y la tarea diaria.
 * - Sin duplicados: un trabajo por proyecto (id = id del proyecto) y un «turno» atómico (contador
 *   en la base de datos) para que dos procesos nunca ejecuten el mismo paso a la vez.
 * - Reintentos controlados: hasta 3 intentos por paso y como mucho 2 renders de vídeo pagados
 *   por pedido; después pasa a revisión manual en el panel.
 */
export type JobStep = "script" | "voice" | "render" | "wait_render" | "compose" | "deliver" | "done";
export type JobState = "working" | "waiting" | "ready" | "failed" | "blocked" | "expired";

export interface VideoJob {
  id: string;
  projectId: string;
  orderId?: string;
  demo?: boolean;
  step: JobStep;
  state: JobState;
  attempts: Partial<Record<JobStep, number>>;
  renders: number;
  script?: { text: string; source: "ia" | "plantilla"; model?: string; notes: string[]; at: string };
  audioKey?: string;
  audioSeconds?: number;
  ttsChars?: number;
  providerId?: string;
  renderStartedAt?: string;
  rawKey?: string;
  finalKey?: string;
  finalSeconds?: number;
  costs: { scriptEur: number; voiceEur: number; videoEur: number };
  errors: { at: string; step: JobStep; message: string }[];
  lease: { seq: number; until?: string };
  nextRunAt?: string;
  createdAt: string;
  updatedAt: string;
  readyAt?: string;
  expiresAt?: string;
  emailSentAt?: string;
  emailsSent: number;
  /** Resumen sin datos personales para el panel cuando el vídeo ya se ha borrado. */
  label?: string;
}

const STEP_LABEL: Record<JobStep, string> = {
  script: "Escribiendo el guion",
  voice: "Grabando la voz",
  render: "Preparando la animación",
  wait_render: "Animando al personaje",
  compose: "Montaje final con música",
  deliver: "Enviando el enlace",
  done: "Listo",
};
export const stepLabel = (s: JobStep) => STEP_LABEL[s];
export const STEPS_ORDER: JobStep[] = ["script", "voice", "render", "wait_render", "compose", "deliver", "done"];

const now = () => new Date().toISOString();
const store = () => getStore();
const LEASE_MS = 6 * 60_000;
/** Si el proveedor no ha terminado en este tiempo, se da el render por perdido. */
const RENDER_TIMEOUT_MS = 60 * 60_000;

export const getJob = (id: string) => store().get<VideoJob>("videojobs", id);
export async function saveJob(j: VideoJob) {
  j.updatedAt = now();
  await store().put("videojobs", j.id, j);
}

export const totalCost = (j: VideoJob) => j.costs.scriptEur + j.costs.voiceEur + j.costs.videoEur;

/** Crea el trabajo (si no existe ya) y lo pone en marcha. Idempotente. */
export async function enqueueVideo(opts: { projectId: string; orderId?: string; demo?: boolean; script?: VideoJob["script"] }) {
  let job = await getJob(opts.projectId);
  if (!job) {
    job = {
      id: opts.projectId,
      projectId: opts.projectId,
      orderId: opts.orderId,
      demo: opts.demo,
      step: opts.script ? "voice" : "script",
      state: "working",
      script: opts.script,
      attempts: {},
      renders: 0,
      costs: { scriptEur: 0, voiceEur: 0, videoEur: 0 },
      errors: [],
      lease: { seq: 0 },
      createdAt: now(),
      updatedAt: now(),
      emailsSent: 0,
    };
    await saveJob(job);
  }
  kick(job.id);
  return job;
}

/**
 * Ejecuta el trabajo cuando ya se ha respondido a la petición (Next `after`), dentro del
 * tiempo máximo de la función. Fuera de una petición (pruebas, scripts) se lanza sin esperar.
 */
export function kick(id: string, maxMs = 250_000) {
  const run = () => runJob(id, maxMs).catch((e) => logError(e, "video:run"));
  try {
    after(run);
  } catch {
    void run();
  }
}

/** ¿Le toca avanzar? (para los empujones desde la página del pedido, el panel o la tarea diaria). */
export function isDue(j: VideoJob, at = Date.now()) {
  if (j.state === "ready" || j.state === "failed" || j.state === "expired") return false;
  if (j.lease.until && Date.parse(j.lease.until) > at) return false;
  if (j.nextRunAt && Date.parse(j.nextRunAt) > at) return false;
  return true;
}

async function acquire(j: VideoJob): Promise<boolean> {
  if (j.lease.until && Date.parse(j.lease.until) > Date.now()) return false;
  const n = await store().incr(`vlock:${j.id}:${j.lease.seq}`);
  if (n !== 1) return false;
  j.lease = { seq: j.lease.seq + 1, until: new Date(Date.now() + LEASE_MS).toISOString() };
  await saveJob(j);
  return true;
}

async function loadData(j: VideoJob): Promise<{ project: Project; data: VideoData }> {
  const project = await store().get<Project>("projects", j.projectId);
  if (!project) throw new Error("El proyecto del vídeo ya no existe");
  return { project, data: parseVideo(project.data) };
}

/** Avanza el trabajo todo lo posible en `maxMs`. */
export async function runJob(id: string, maxMs = 250_000): Promise<VideoJob | null> {
  const start = Date.now();
  const j = await getJob(id);
  if (!j || !isDue(j) || !(await acquire(j))) return j;
  try {
    while (Date.now() - start < maxMs) {
      const before = j.step;
      try {
        const r = await doStep(j, maxMs - (Date.now() - start));
        if (r === "wait") {
          j.state = "waiting";
          break;
        }
        j.state = j.step === "done" ? "ready" : "working";
        j.nextRunAt = undefined;
        await saveJob(j);
        if (j.step === "done") break;
      } catch (e) {
        const message = (e instanceof Error ? e.message : String(e)).slice(0, 500);
        j.errors = [...j.errors.slice(-19), { at: now(), step: before, message }];
        if (e instanceof ConfigError) {
          // Falta una clave o saldo: se avisa una vez al dueño y se reintenta solo cada 10 minutos.
          if (j.state !== "blocked") await notifyOwner(j, message);
          j.state = "blocked";
          j.nextRunAt = new Date(Date.now() + 10 * 60_000).toISOString();
          break;
        }
        const n = (j.attempts[before] ?? 0) + 1;
        j.attempts[before] = n;
        if (n >= videoConfig.maxAttempts || (e as { final?: boolean }).final) {
          j.state = "failed";
          await logError(new Error(`Vídeo ${j.id} (${STEP_LABEL[before]}): ${message}`), "video:failed");
          await notifyOwner(j, message);
          break;
        }
        // Reintento con espera creciente (en la misma ejecución si da tiempo).
        const wait = n === 1 ? 3_000 : 15_000;
        if (Date.now() - start + wait > maxMs) {
          j.state = "working";
          j.nextRunAt = new Date(Date.now() + wait).toISOString();
          break;
        }
        await saveJob(j);
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  } finally {
    j.lease = { seq: j.lease.seq, until: undefined };
    await saveJob(j);
  }
  return j;
}

async function doStep(j: VideoJob, timeLeft: number): Promise<"next" | "wait"> {
  const files = getFiles();
  switch (j.step) {
    case "script": {
      const { data } = await loadData(j);
      const r = await writeScript(data, j.id + ":" + (j.attempts.script ?? 0) + ":" + j.renders);
      j.script = { text: r.text, source: r.source, model: r.model, notes: r.notes, at: now() };
      j.costs.scriptEur += r.costUsd * videoConfig.cost.usdToEur;
      j.step = "voice";
      return "next";
    }
    case "voice": {
      const { data } = await loadData(j);
      if (!j.script) {
        j.step = "script";
        return "next";
      }
      const r = await synthesize(j.script.text, data);
      j.audioKey = `projects/${j.projectId}/video-voz.mp3`;
      await files.put(j.audioKey, r.audio, "audio/mpeg");
      j.audioSeconds = Math.round(mp3Seconds(r.audio) * 10) / 10;
      j.ttsChars = r.chars;
      j.costs.voiceEur += r.costEur;
      j.step = "render";
      return "next";
    }
    case "render": {
      const { data } = await loadData(j);
      if (!j.audioKey) {
        j.step = "voice";
        return "next";
      }
      if (j.renders >= videoConfig.maxRenders) throw Object.assign(new Error("Se ha alcanzado el máximo de renders automáticos"), { final: true });
      const ch = characterOf(data);
      const settings = await getVideoSettings();
      const img = settings.images[ch.id];
      let imageUrl = "";
      let audioUrl = "";
      if (!videoConfig.mock) {
        if (!img) throw new ConfigError(`Falta la imagen de ${ch.name} (panel › Vídeos mágicos)`);
        imageUrl = (await files.signedUrl(img.key, 6 * 3600)) ?? "";
        audioUrl = (await files.signedUrl(j.audioKey, 6 * 3600)) ?? "";
        if (!imageUrl || !audioUrl) throw new ConfigError("El almacenamiento no puede crear enlaces temporales (¿Supabase configurado?)");
      }
      const r = await startRender({ jobId: j.id, character: ch, imageUrl, audioUrl, callbackUrl: heygenCallbackUrl(j.id) });
      j.providerId = r.providerId;
      j.renderStartedAt = now();
      j.renders += 1;
      // Se cobra por segundos generados: se apunta ya el coste esperado y se corrige al terminar.
      j.costs.videoEur += renderCostEur(j.audioSeconds ?? 60);
      j.step = "wait_render";
      return "next";
    }
    case "wait_render": {
      if (!j.providerId) {
        j.step = "render";
        return "next";
      }
      // Espera activa mientras quede tiempo; si no, se queda esperando el aviso del proveedor.
      for (;;) {
        const s = await renderStatus(j.providerId);
        if (s.state === "completed") {
          let mockAudio: Buffer | undefined;
          if (videoConfig.mock && j.audioKey) mockAudio = (await files.get(j.audioKey))?.data;
          const raw = await downloadRender(s.videoUrl, mockAudio);
          j.rawKey = `projects/${j.projectId}/video-bruto.mp4`;
          await files.put(j.rawKey, raw, "video/mp4");
          if (s.seconds) j.costs.videoEur += renderCostEur(s.seconds) - renderCostEur(j.audioSeconds ?? 60);
          j.step = "compose";
          return "next";
        }
        if (s.state === "failed") {
          j.providerId = undefined;
          j.step = "render";
          throw new Error(`El proveedor no pudo generar el vídeo: ${s.reason}`);
        }
        if (j.renderStartedAt && Date.now() - Date.parse(j.renderStartedAt) > RENDER_TIMEOUT_MS) {
          j.providerId = undefined;
          j.step = "render";
          throw new Error("El proveedor ha tardado más de una hora");
        }
        if (timeLeft < 40_000) {
          j.nextRunAt = new Date(Date.now() + 60_000).toISOString();
          return "wait";
        }
        await new Promise((r) => setTimeout(r, 15_000));
        timeLeft -= 15_000;
      }
    }
    case "compose": {
      const { data } = await loadData(j);
      const raw = j.rawKey ? await files.get(j.rawKey) : null;
      if (!raw) {
        j.step = "render";
        return "next";
      }
      const ch = characterOf(data);
      const r = await composeVideo({ raw: raw.data, character: ch, names: childNames(data) });
      j.finalKey = `projects/${j.projectId}/video-final.mp4`;
      await files.put(j.finalKey, r.video, "video/mp4");
      j.finalSeconds = Math.round(r.seconds);
      // El vídeo sin montar ya no hace falta: se borra para no ocupar espacio.
      await files.del(j.rawKey!).catch(() => undefined);
      j.rawKey = undefined;
      j.step = "deliver";
      return "next";
    }
    case "deliver": {
      j.readyAt ??= now();
      j.expiresAt ??= new Date(Date.now() + videoConfig.retentionDays * 86400000).toISOString();
      if (j.orderId && !j.emailSentAt) {
        const order = await store().get<Order>("orders", j.orderId);
        const { data } = await loadData(j);
        if (order?.email) {
          await sendEmail(order.email, `El vídeo de ${characterOf(data).name} ya está listo 🎄`, videoReadyEmail({ orderUrl: orderUrl(order.id), names: childNames(data), character: characterOf(data).name, days: videoConfig.retentionDays }));
          j.emailSentAt = now();
          j.emailsSent += 1;
        }
      }
      j.step = "done";
      return "next";
    }
    case "done":
      return "next";
  }
}

// ───────────────────────── Aviso del proveedor (callback) ─────────────────────────

export function heygenCallbackUrl(jobId: string) {
  return `${config.siteUrl}/api/webhooks/heygen?j=${encodeURIComponent(jobId)}&s=${encodeURIComponent(sign({ j: jobId }, "heygen-cb"))}`;
}
export const checkCallback = (jobId: string, s: string) => verify<{ j: string }>(s, "heygen-cb")?.j === jobId;

// ───────────────────────── Acciones del panel ─────────────────────────

/** Vuelve a generar desde un paso (las claves previas se conservan si no hacen falta). */
export async function restartFrom(id: string, step: "script" | "voice" | "render" | "compose" | "deliver") {
  const j = await getJob(id);
  if (!j) throw new Error("Trabajo no encontrado");
  if (j.state === "expired") throw new Error("Este vídeo ya se borró por la política de privacidad");
  j.step = step;
  j.state = "working";
  j.attempts = {};
  j.nextRunAt = undefined;
  j.lease = { seq: j.lease.seq, until: undefined };
  if (step === "script" || step === "voice" || step === "render") {
    // Una regeneración manual autoriza un render más.
    j.renders = Math.min(j.renders, videoConfig.maxRenders - 1);
    j.providerId = undefined;
  }
  if (step === "deliver") j.emailSentAt = undefined;
  else {
    j.readyAt = undefined;
    j.expiresAt = undefined;
  }
  await saveJob(j);
  kick(j.id);
  return j;
}

/** Reenvía el correo con el enlace privado al cliente. */
export async function resendLink(id: string) {
  const j = await getJob(id);
  if (!j?.orderId) throw new Error("Este vídeo no tiene pedido asociado");
  const order = await store().get<Order>("orders", j.orderId);
  if (!order?.email) throw new Error("El pedido no tiene correo");
  const { data } = await loadData(j);
  const ready = j.state === "ready";
  await sendEmail(
    order.email,
    ready ? `Tu vídeo de ${characterOf(data).name} (enlace)` : "Tu vídeo mágico: enlace a tu pedido",
    ready
      ? videoReadyEmail({ orderUrl: orderUrl(order.id), names: childNames(data), character: characterOf(data).name, days: videoConfig.retentionDays })
      : (await import("./emails")).videoOrderEmail({ orderUrl: orderUrl(order.id), total: (order.amountCents / 100).toFixed(2).replace(".", ",") + " €", plan: "Vídeo mágico" }),
  );
  j.emailsSent += 1;
  await saveJob(j);
}

async function notifyOwner(j: VideoJob, message: string) {
  if (!config.contactEmail) return;
  await sendEmail(
    config.contactEmail,
    `⚠️ Vídeo mágico con error (${j.id})`,
    `<p>Un vídeo necesita revisión manual en el panel (Vídeos mágicos).</p><p>Pedido: ${j.orderId ?? "demo"}<br>Paso: ${STEP_LABEL[j.step]}<br>Error: ${message.replace(/</g, "&lt;")}</p><p><a href="${config.siteUrl}/admin/videos/${j.id}">Abrir en el panel</a></p>`,
  ).catch(() => undefined);
}

// ───────────────────────── Tareas periódicas ─────────────────────────

/** Empuja los trabajos pendientes y borra los vídeos caducados (privacidad de menores). */
export async function sweepVideos(limit = 5) {
  const jobs = await store().list<VideoJob>("videojobs", 2000);
  let advanced = 0;
  let expired = 0;
  for (const j of jobs) {
    if (j.state === "ready" && !j.demo && j.expiresAt && Date.parse(j.expiresAt) < Date.now()) {
      await expireJob(j);
      expired++;
    } else if (advanced < limit && isDue(j)) {
      kick(j.id, 200_000);
      advanced++;
    }
  }
  return { advanced, expired };
}

/** Borra el vídeo, el audio y los datos del niño; deja solo cifras para la contabilidad. */
export async function expireJob(j: VideoJob) {
  let label = "";
  try {
    const { data } = await loadData(j);
    label = `${CHARACTERS[data.character].name} · ${data.children.length} niño(s) · ${data.plan}`;
  } catch {
    /* ya borrado */
  }
  await deleteProject(j.projectId).catch(() => undefined);
  await store().delCounters(`vlock:${j.id}:`).catch(() => undefined);
  await saveJob({ ...j, state: "expired", script: undefined, audioKey: undefined, rawKey: undefined, finalKey: undefined, label: label || j.label });
}
