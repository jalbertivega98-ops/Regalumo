import { createProject } from "../projects";
import { CHARACTERS, type CharacterId } from "./characters";
import { videoSchema, type VideoData } from "./model";
import { enqueueVideo } from "./jobs";

/**
 * Datos FICTICIOS de las demostraciones (los que pidió el propietario). En la web siempre se
 * indica que es una demostración con datos de ejemplo, nunca como si fuera un pedido real.
 */
export function demoData(character: CharacterId): VideoData {
  return videoSchema.parse({
    plan: "video",
    character,
    children: [
      {
        name: "Joel",
        gender: "nino",
        age: 9,
        letter: "si",
        gift: "VIRUS!, el juego de cartas",
        behavior: "regular",
        improve: "ayudar en casa y hacer caso a sus padres",
      },
    ],
    guardianConsent: true,
    guardianConsentAt: new Date().toISOString(),
  });
}

/** Guion de referencia de Melchor (tal cual lo escribió el propietario) para la demo. */
export const MELCHOR_REFERENCE = `¡Hola, Joel! ¿Cómo estás? Soy Melchor y te mando un saludo muy especial desde Oriente. Estamos preparando todos los regalos y, entre tantas cartas, ¿sabes qué carta hemos encontrado? ¡La tuya! Así que ya tienes nueve años... ¡Cómo pasa el tiempo! He visto que este año has pedido el juego de cartas Virus. ¡Menudo peligro! [chuckles] Espero que no quieras contagiar a Gaspar y a Baltasar cuando pasemos por tu casa. También me han contado que este año te has portado... bueno... ¡regulín, regular! Pero sé que eres un niño estupendo y que puedes esforzarte un poquito más, ayudar en casa y hacer caso a tus padres. Todavía quedan unos días para Navidad y estoy seguro de que vas a hacerlo genial. Te mando un abrazo enorme de parte de los tres Reyes Magos. [warmly] ¡Feliz Navidad, Joel! ¡Nos vemos muy pronto!`;

/** Guion de Papá Noel con los mismos datos, adaptado a su personalidad. */
export const NOEL_REFERENCE = `[laughs] ¡Hola, Joel! ¿Qué tal estás? Soy Papá Noel, y te hablo desde mi taller del Polo Norte, donde los elfos no paran de envolver regalos. Esta mañana, entre montañas de cartas... ¿a que no sabes cuál ha llegado hasta mi mesa? ¡La tuya! Así que ya tienes nueve años... ¡Madre mía, cómo creces! He leído que este año has pedido el juego de cartas Virus. [chuckles] ¡Menudo peligro! Espero que no contagies a los renos, que tienen que estar sanos para volar. Y sobre cómo te has portado... bueno... digamos que regulín, regular, ¿a que sí? Pero yo sé que eres un niño estupendo. Un poquito más de esfuerzo, ayudar en casa y hacer caso a tus padres... y ya verás qué bien. Todavía quedan unos días para Navidad, y estoy seguro de que lo vas a conseguir. Un abrazo enorme desde el Polo Norte. [warmly] ¡Feliz Navidad, Joel! ¡Hasta muy pronto!`;

/** Crea una demostración (sin pedido). Usa el guion de referencia si existe para ese personaje. */
export async function createDemo(character: CharacterId) {
  const { project } = await createProject("video", demoData(character));
  const ref = character === "melchor" ? MELCHOR_REFERENCE : character === "noel" ? NOEL_REFERENCE : null;
  const job = await enqueueVideo({
    projectId: project.id,
    demo: true,
    script: ref ? { text: ref, source: "plantilla", notes: ["Guion de referencia de la demostración"], at: new Date().toISOString() } : undefined,
  });
  return { job, name: CHARACTERS[character].name };
}
