import { handle } from "@/lib/http";
import { bump } from "@/lib/analytics";
import { isAdmin } from "@/lib/admin";
import { consume } from "@/lib/security/ratelimit";
import { isBot } from "@/lib/traffic";
import { kidsFileName, parseKidsOptions, renderKidsLetterPdf } from "@/lib/letter/kids";

export const maxDuration = 60;

/**
 * Plantilla gratuita para que el niño escriba su carta a los Reyes Magos o a Papá Noel.
 * Sin registro ni pago. Solo se cuenta cuántas se descargan (por día y tipo), sin datos de nadie:
 * el nombre se usa para dibujar el PDF y no se guarda.
 */
export const GET = handle(async (req: Request) => {
  const o = parseKidsOptions(new URL(req.url).searchParams);
  await consume(req, "plantilla-carta", 60);
  const pdf = await renderKidsLetterPdf(o);
  if (!isBot(req.headers.get("user-agent")) && !(await isAdmin())) await bump(["free:carta", `free:carta:${o.world}`]);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${kidsFileName(o)}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
});
