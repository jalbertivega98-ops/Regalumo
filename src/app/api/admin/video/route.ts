import { handle, json } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";
import { HttpError } from "@/lib/projects";
import { isCharacterId } from "@/lib/video/characters";
import { getVideoSettings, saveVideoSettings } from "@/lib/video/config";
import { expireJob, getJob, resendLink, restartFrom, runJob, saveJob } from "@/lib/video/jobs";
import { createDemo } from "@/lib/video/demo";
import { tidyScript } from "@/lib/video/script";

export const maxDuration = 300;

/** Acciones del panel sobre los vídeos mágicos. */
export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const b = await req.json().catch(() => ({}));
  const id = String(b.id || "");
  switch (b.action) {
    case "restart": {
      if (!["script", "voice", "render", "compose", "deliver"].includes(b.from)) throw new HttpError(400, "Paso no válido");
      const j = await restartFrom(id, b.from);
      return json({ ok: true, state: j.state });
    }
    case "editScript": {
      // Corrección manual del guion antes de regenerar la voz.
      const j = await getJob(id);
      if (!j) throw new HttpError(404, "No encontrado");
      const text = tidyScript(String(b.text || "")).slice(0, 3000);
      if (text.length < 40) throw new HttpError(400, "El guion es demasiado corto");
      j.script = { text, source: j.script?.source ?? "plantilla", model: j.script?.model, notes: [...(j.script?.notes ?? []), "Editado a mano en el panel"], at: new Date().toISOString() };
      await saveJob(j);
      return json({ ok: true });
    }
    case "advance": {
      const j = await runJob(id, 240_000);
      return json({ ok: true, state: j?.state });
    }
    case "resend":
      await resendLink(id);
      return json({ ok: true });
    case "delete": {
      const j = await getJob(id);
      if (!j) throw new HttpError(404, "No encontrado");
      await expireJob(j);
      return json({ ok: true });
    }
    case "demo": {
      const character: unknown = b.character;
      if (!isCharacterId(character)) throw new HttpError(400, "Personaje no válido");
      const r = await createDemo(character);
      return json({ ok: true, id: r.job.id });
    }
    case "publishDemo": {
      const character: unknown = b.character;
      if (!isCharacterId(character)) throw new HttpError(400, "Personaje no válido");
      const s = await getVideoSettings();
      if (b.id) {
        const j = await getJob(id);
        if (!j?.demo || j.state !== "ready") throw new HttpError(400, "Solo se pueden publicar demostraciones terminadas");
        s.demos[character] = j.id;
      } else delete s.demos[character];
      await saveVideoSettings(s);
      return json({ ok: true });
    }
    default:
      throw new HttpError(400, "Acción no válida");
  }
});
