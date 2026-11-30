import { CHARACTERS, type CharacterId } from "@/lib/video/characters";

const EMOJI: Record<CharacterId, string> = { noel: "🎅", melchor: "👑", gaspar: "👑", baltasar: "👑" };

/**
 * Retrato del personaje: la imagen real que usa el vídeo (subida desde el panel) o, si aún
 * no hay, un fondo de su escenario con su nombre. Nunca una imagen que no sea la del vídeo.
 */
export function CharacterPortrait({ id, src, className = "", eager }: { id: CharacterId; src?: string; className?: string; eager?: boolean }) {
  const ch = CHARACTERS[id];
  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${className}`}
      style={{ background: `radial-gradient(ellipse at 50% 30%, ${ch.tone.from} 0%, ${ch.tone.to} 80%)` }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`${ch.name} en ${ch.sceneShort.toLowerCase()}`} className="absolute inset-0 size-full object-cover" loading={eager ? "eager" : "lazy"} />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-center text-[#FFF3D1]">
          <div>
            <span aria-hidden className="block text-5xl drop-shadow">{EMOJI[id]}</span>
            <span className="mt-1 block text-xs uppercase tracking-[0.25em] text-[#E8C36A]">{ch.sceneShort}</span>
          </div>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-8">
        <p className="font-display text-xl font-bold text-[#FFF3D1]">{ch.name}</p>
      </div>
    </div>
  );
}
