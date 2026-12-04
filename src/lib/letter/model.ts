import { z } from "zod";

/**
 * Carta personalizada de los Reyes Magos o de Papá Noel.
 *
 * Módulo puro (sin dependencias de servidor): el editor del navegador, la vista previa
 * y el PDF usan exactamente las mismas reglas y el mismo texto (ver compose.ts).
 * Todo el texto se escribe con plantillas propias: no hay IA ni ningún coste por pedido.
 */

export const SENDERS = {
  reyes: { label: "Los tres Reyes Magos", short: "Reyes Magos", world: "reyes", plural: true, signatures: ["Melchor", "Gaspar", "Baltasar"] },
  melchor: { label: "Melchor", short: "Melchor", world: "reyes", plural: false, signatures: ["Melchor"] },
  gaspar: { label: "Gaspar", short: "Gaspar", world: "reyes", plural: false, signatures: ["Gaspar"] },
  baltasar: { label: "Baltasar", short: "Baltasar", world: "reyes", plural: false, signatures: ["Baltasar"] },
  papanoel: { label: "Papá Noel", short: "Papá Noel", world: "noel", plural: false, signatures: ["Papá Noel"] },
} as const;
export type SenderId = keyof typeof SENDERS;
export const SENDER_IDS = Object.keys(SENDERS) as SenderId[];

export const KINDS = {
  ilusion: { label: "Carta mágica", hint: "Le responden a su carta: lo bien que lo ha hecho este año, lo que ha pedido y un pequeño reto." },
  verdad: { label: "Carta para contarle el secreto", hint: "Para cuando ya pregunta: le cuentan la verdad con cariño y le nombran ayudante oficial." },
} as const;
export type KindId = keyof typeof KINDS;

/** Cuándo la encontrará: cambia el tiempo verbal («esta noche pasaremos» / «ya hemos pasado»). */
export const MOMENTS = {
  antes: "Antes de la noche mágica",
  despues: "Junto a los regalos",
} as const;
export type MomentId = keyof typeof MOMENTS;

export const PAPERS = {
  pergamino: "Pergamino",
  blanco: "Blanco (ahorra tinta)",
} as const;
export type PaperId = keyof typeof PAPERS;

/**
 * Cosas buenas del año. Plantillas con formas {singular|plural} o
 * {niño|niña|niños|niñas}; ver fill() en compose.ts.
 */
export const GOOD_DEEDS = {
  casa: { chip: "Ayuda en casa", text: "{has ayudado|habéis ayudado} en casa sin que nadie {te lo pidiera|os lo pidiera}" },
  cole: { chip: "Se esfuerza en el cole", text: "{te has esforzado|os habéis esforzado} muchísimo en el cole" },
  aprender: { chip: "Ha aprendido algo nuevo", text: "{has aprendido|habéis aprendido} un montón de cosas nuevas" },
  compartir: { chip: "Comparte", text: "{has compartido tus|habéis compartido vuestros} juguetes" },
  hermanos: { chip: "Cuida de sus hermanos", text: "{has cuidado de tus hermanos con mucho cariño|has cuidado de tus hermanos con mucho cariño|os habéis cuidado mucho entre vosotros|os habéis cuidado mucho entre vosotras}" },
  amigo: { chip: "Buen amigo/a", text: "{has sido un amigo estupendo|has sido una amiga estupenda|habéis sido unos amigos estupendos|habéis sido unas amigas estupendas}" },
  valiente: { chip: "Valiente", text: "{has sido muy valiente|has sido muy valiente|habéis sido muy valientes|habéis sido muy valientes} cuando las cosas costaban" },
  ordenar: { chip: "Recoge sus cosas", text: "{has recogido tus|habéis recogido vuestros} juguetes (¡casi siempre!)" },
  comer: { chip: "Come de todo", text: "{te has comido|os habéis comido} hasta la verdura" },
  dormir: { chip: "Se va pronto a la cama", text: "{te has ido|os habéis ido} a dormir sin protestar" },
  educado: { chip: "Dice «por favor» y «gracias»", text: "{has dicho|habéis dicho} «por favor» y «gracias»" },
  carino: { chip: "Muy cariñoso/a", text: "{has repartido|habéis repartido} abrazos a toda {tu|vuestra} familia" },
  animales: { chip: "Cuida a su mascota", text: "{has cuidado|habéis cuidado} con mucho cariño a {tu|vuestra} mascota" },
  paciencia: { chip: "Ha tenido paciencia", text: "{has tenido|habéis tenido} mucha paciencia" },
  deporte: { chip: "Se esfuerza en su deporte", text: "{has entrenado|habéis entrenado} con muchas ganas" },
  generoso: { chip: "Ha ayudado a otros", text: "{has ayudado|habéis ayudado} a quien lo necesitaba" },
} as const;
export type DeedId = keyof typeof GOOD_DEEDS;
export const DEED_IDS = Object.keys(GOOD_DEEDS) as DeedId[];

/** Pequeños retos para el año que viene (infinitivos, van tras «un pequeño favor:»). */
export const IMPROVE = {
  recoger: { chip: "Recoger los juguetes", text: "recoger {tus|vuestros} juguetes al terminar de jugar" },
  verdura: { chip: "Comer verdura", text: "probar un poquito más de verdura" },
  dormir: { chip: "Ir pronto a la cama", text: "ir a la cama a la primera" },
  hermanos: { chip: "No pelear con los hermanos", text: "{no pelear con tus hermanos|no pelear con tus hermanos|no pelearos entre vosotros|no pelearos entre vosotras}" },
  deberes: { chip: "Hacer los deberes", text: "hacer los deberes sin protestar" },
  dientes: { chip: "Lavarse los dientes", text: "{lavarte|lavaros} los dientes cada noche" },
  pantallas: { chip: "Menos pantallas", text: "pasar un poco menos de tiempo con las pantallas" },
  caso: { chip: "Hacer caso a la primera", text: "hacer caso a {tu|vuestra} familia a la primera" },
  ayudar: { chip: "Ayudar un poco más", text: "ayudar un poquito más en casa" },
  rabietas: { chip: "Menos rabietas", text: "respirar hondo antes de enfadar{te|os}" },
} as const;
export type ImproveId = keyof typeof IMPROVE;
export const IMPROVE_IDS = Object.keys(IMPROVE) as ImproveId[];

export const LIMITS = {
  children: 3,
  name: 24,
  age: 2,
  city: 40,
  deeds: 4,
  improve: 2,
  gifts: 3,
  gift: 40,
  highlight: 170,
  improveCustom: 80,
  family: 70,
  helpers: 60,
  siblings: 60,
  memory: 200,
  ps: 160,
  body: 2600,
};

const str = (max: number) => z.string().max(max).default("");

export const childSchema = z.object({
  name: str(LIMITS.name),
  gender: z.enum(["nino", "nina"]).default("nino"),
  age: z.string().regex(/^\d{0,2}$/).default(""),
});
export type Child = z.infer<typeof childSchema>;

export const letterSchema = z.object({
  kind: z.enum(["ilusion", "verdad"]).default("ilusion"),
  sender: z.enum(SENDER_IDS as [SenderId, ...SenderId[]]).default("reyes"),
  moment: z.enum(["antes", "despues"]).default("antes"),
  paper: z.enum(["pergamino", "blanco"]).default("pergamino"),
  children: z.array(childSchema).min(1).max(LIMITS.children).default([{ name: "", gender: "nino", age: "" }]),
  city: str(LIMITS.city),
  deeds: z.array(z.enum(DEED_IDS as [DeedId, ...DeedId[]])).max(LIMITS.deeds).default(["casa", "cole"]),
  highlight: str(LIMITS.highlight),
  improve: z.array(z.enum(IMPROVE_IDS as [ImproveId, ...ImproveId[]])).max(LIMITS.improve).default([]),
  improveCustom: str(LIMITS.improveCustom),
  gifts: z.array(str(LIMITS.gift)).max(LIMITS.gifts).default([]),
  family: str(LIMITS.family),
  /** Carta del secreto: quién ha ayudado siempre a los Reyes o a Papá Noel («papá y mamá»). */
  helpers: str(LIMITS.helpers),
  /** Carta del secreto: hermanos pequeños para los que hay que guardar la magia. */
  siblings: str(LIMITS.siblings),
  memory: str(LIMITS.memory),
  ps: str(LIMITS.ps),
  /** Texto escrito a mano: si no está vacío, sustituye al texto generado. Párrafos separados por una línea en blanco. */
  body: str(LIMITS.body),
  /** Versión del texto generado (botón «Otra versión»). */
  variant: z.number().int().min(0).max(99).default(0),
});
export type LetterData = z.infer<typeof letterSchema>;

export const isReyes = (d: Pick<LetterData, "sender">) => SENDERS[d.sender].world === "reyes";

/** Carta de ejemplo para las páginas públicas y las pruebas. */
export function demoLetter(patch: Partial<LetterData> = {}): LetterData {
  return letterSchema.parse({
    children: [{ name: "Lucía", gender: "nina", age: "6" }],
    city: "Zaragoza",
    deeds: ["casa", "hermanos", "aprender"],
    highlight: "aprendiste a montar en bici sin ruedines y no te rendiste ni una sola vez",
    improve: ["recoger"],
    gifts: ["un microscopio", "un libro de dinosaurios"],
    family: "papá, mamá y el abuelo Paco",
    ...patch,
  });
}
