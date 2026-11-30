import { z } from "zod";
import { HttpError, saveProject, type Project } from "../projects";
import { VIDEO_PLANS, isVideoSku, type VideoSkuId } from "../products/catalog";
import { CHARACTERS, isCharacterId, type CharacterId } from "./characters";

/**
 * Datos del vídeo mágico. El borrador acepta campos a medias (el asistente guarda mientras se
 * rellena); antes de cobrar se exige el formulario completo con `checkVideoComplete`.
 * Solo se piden los datos necesarios para el mensaje: nada de apellidos, colegio ni dirección.
 */
export { LANGUAGES, BEHAVIOR, LETTER, GENDER, type LanguageId } from "./options";
import { LANGUAGES } from "./options";

const txt = (max: number) => z.string().max(max).default("");

export const childSchema = z.object({
  name: txt(30),
  /** Cómo se pronuncia, si no es evidente (p. ej. «Yoel», «Áitor»). Solo para la voz. */
  pronunciation: txt(40),
  gender: z.enum(["nino", "nina", "neutro"]).default("nino"),
  age: z.number().int().min(1).max(14).nullable().default(null),
  birthdayDay: z.number().int().min(1).max(31).nullable().default(null),
  birthdayMonth: z.number().int().min(1).max(12).nullable().default(null),
  letter: z.enum(["si", "no", "preparando"]).default("si"),
  gift: txt(80),
  behavior: z.enum(["genial", "bien", "regular", "mejorar"]).default("bien"),
  didWell: txt(140),
  improve: txt(140),
  hobbies: txt(120),
});
export type VideoChild = z.infer<typeof childSchema>;

export const videoSchema = z.object({
  plan: z.enum(["video", "video_premium", "video_hermanos"]).default("video"),
  character: z.enum(["noel", "melchor", "gaspar", "baltasar"]).default("melchor"),
  language: z.enum(["es-ES", "ca-ES", "eu-ES", "gl-ES"]).default("es-ES"),
  children: z.array(childSchema).min(1).max(3).default([childSchema.parse({})]),
  /** Hermano, familiar o mascota que se puede nombrar (opcional). */
  companion: txt(60),
  parentMessage: txt(220),
  /** Autorización del padre, madre o tutor legal para usar estos datos (obligatoria antes de pagar). */
  guardianConsent: z.boolean().default(false),
  guardianConsentAt: z.string().max(40).optional(),
});
export type VideoData = z.infer<typeof videoSchema>;

export function parseVideo(raw: unknown): VideoData {
  const r = videoSchema.safeParse(raw ?? {});
  if (!r.success) throw new HttpError(400, "Datos no válidos: revisa la longitud de los textos.");
  return r.data;
}

/** Lista de problemas que impiden pagar (vacía si está todo bien). */
export function checkVideoComplete(d: VideoData): string[] {
  const errs: string[] = [];
  const plan = VIDEO_PLANS[d.plan];
  if (!LANGUAGES[d.language].enabled) errs.push("De momento los vídeos se hacen en castellano.");
  if (d.children.length > plan.maxChildren) errs.push(`La modalidad «${plan.name}» es para ${plan.maxChildren === 1 ? "un niño o niña" : `hasta ${plan.maxChildren} niños`}.`);
  d.children.forEach((c, i) => {
    const who = d.children.length > 1 ? ` (niño ${i + 1})` : "";
    if (c.name.trim().length < 2) errs.push(`Falta el nombre${who}.`);
    if (!c.age) errs.push(`Falta la edad${who}.`);
    if ((c.birthdayDay == null) !== (c.birthdayMonth == null)) errs.push(`El cumpleaños necesita día y mes${who}.`);
    if (c.letter !== "no" && c.gift.trim().length < 2) errs.push(`Falta qué regalo ha pedido${who}.`);
  });
  if (!d.guardianConsent) errs.push("Falta la autorización del padre, madre o tutor legal.");
  return errs;
}

export function videoSku(d: Pick<VideoData, "plan">): VideoSkuId {
  return isVideoSku(d.plan) ? d.plan : "video";
}

export function childNames(d: VideoData) {
  const names = d.children.map((c) => c.name.trim()).filter(Boolean);
  if (names.length <= 1) return names[0] ?? "";
  return names.slice(0, -1).join(", ") + " y " + names[names.length - 1];
}

/** Valida y deja el proyecto listo para el pago. Devuelve la modalidad a cobrar. */
export async function prepareVideoCheckout(project: Project, email: string) {
  const { videoSalesStatus } = await import("./config");
  const status = await videoSalesStatus();
  const d = parseVideo(project.data);
  if (!status.open) throw new HttpError(503, "Estamos terminando de preparar los vídeos mágicos. Vuelve en unas horas: tus datos quedan guardados en este navegador.");
  if (!status.characters.includes(d.character)) throw new HttpError(503, `El vídeo de ${CHARACTERS[d.character].name} estará disponible en unas horas. Puedes elegir otro personaje.`);
  if (!email) throw new HttpError(400, "Escribe tu correo: te enviaremos ahí el enlace del vídeo cuando esté listo.");
  const errs = checkVideoComplete(d);
  if (errs.length) throw new HttpError(400, errs[0]);
  if (!d.guardianConsentAt) {
    d.guardianConsentAt = new Date().toISOString();
    project.data = d;
    await saveProject(project);
  }
  return { sku: videoSku(d), data: d };
}

export function characterOf(d: VideoData) {
  return CHARACTERS[isCharacterId(d.character) ? d.character : "melchor"] satisfies (typeof CHARACTERS)[CharacterId];
}
