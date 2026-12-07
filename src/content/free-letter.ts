/**
 * Plantillas GRATIS para que los niños escriban su carta a los Reyes Magos o a Papá Noel.
 * Son páginas pensadas para compartirse (grupos de padres, Pinterest) y para Google, y llevan
 * de forma natural a la carta de respuesta personalizada (producto de pago).
 */

export type FreeLetterWorld = "reyes" | "noel";

export interface FreeLetterPage {
  slug: string;
  world: FreeLetterWorld;
  label: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** Texto del mensaje de WhatsApp (sin el enlace, que se añade solo). */
  share: string;
  /** Bloque de venta: la respuesta personalizada. */
  upsell: { h2: string; text: string; cta: string };
  tips: { h2: string; bullets: string[] };
  faq: { q: string; a: string }[];
}

export const FREE_LETTER_PAGES: FreeLetterPage[] = [
  {
    slug: "carta-a-los-reyes-magos-para-imprimir",
    world: "reyes",
    label: "Carta a los Reyes Magos para imprimir gratis",
    title: "Carta a los Reyes Magos para imprimir gratis (PDF con su nombre)",
    description:
      "Plantilla gratis de carta a los Reyes Magos para niños: versión guiada para peques y versión con renglones. Con su nombre si quieres. PDF A4, sin registro.",
    h1: "Carta a los Reyes Magos para imprimir, gratis",
    intro:
      "Una plantilla bonita para que tu peque escriba su carta a Melchor, Gaspar y Baltasar. Trae dos páginas: una guiada (su nombre, cómo se ha portado, lo que pide y un hueco para dibujar) y otra con renglones para quien ya escribe solo. Gratis, sin registro y sin correo.",
    share: "He encontrado esta carta para los Reyes Magos para imprimir gratis, con el nombre del peque. Por si os sirve 👑✨",
    upsell: {
      h2: "¿Y si esta vez los Reyes le contestan?",
      text:
        "Cuando entregue su carta, que el 6 de enero encuentre la respuesta: Melchor, Gaspar y Baltasar le escriben por su nombre, saben lo que ha hecho bien este año y le dan su Diploma Real de Buen Comportamiento. La ves entera gratis antes de pagar.",
      cta: "Ver su respuesta gratis",
    },
    tips: {
      h2: "Ideas para que escribir la carta sea un momento especial",
      bullets: [
        "Escribid su nombre antes de descargarla: le hará ilusión verlo ya escrito en la carta.",
        "Si aún no escribe, que dibuje sus regalos y tú escribes al lado lo que te dicte.",
        "La línea «Y para mi familia pido» suele dar las respuestas más bonitas: guarda una foto.",
        "Entregadla en el buzón real de vuestra ciudad, a un paje o dejadla en la ventana la noche del 5.",
        "Hasta 4 regalos: así es más fácil que pida lo que de verdad le hace ilusión.",
      ],
    },
    faq: [
      { q: "¿Es gratis de verdad?", a: "Sí. Descargas el PDF sin registrarte, sin dejar tu correo y sin pagar nada. Puedes imprimir todas las copias que quieras para casa o para clase." },
      { q: "¿Qué tamaño tiene?", a: "Es un PDF A4 vertical con dos páginas: la carta guiada y la carta con renglones. Se imprime bien en cualquier impresora de casa." },
      { q: "¿Para qué edad es?", a: "La página guiada va genial de 3 a 7 años (casillas, cuatro regalos y un hueco para dibujar). La de renglones, para quien ya escribe con soltura." },
      { q: "¿Gasta mucha tinta?", a: "Con fondo pergamino gasta algo de color. Si eliges «fondo blanco» solo se imprimen los adornos y las líneas." },
      { q: "¿Guardáis el nombre que escribo?", a: "No. El nombre solo se usa para dibujar tu PDF en ese momento y no se guarda en ningún sitio." },
    ],
  },
  {
    slug: "carta-a-papa-noel-para-imprimir",
    world: "noel",
    label: "Carta a Papá Noel para imprimir gratis",
    title: "Carta a Papá Noel para imprimir gratis (PDF con su nombre)",
    description:
      "Plantilla gratis de carta a Papá Noel para niños: versión guiada para peques y versión con renglones. Con su nombre si quieres. PDF A4, sin registro.",
    h1: "Carta a Papá Noel para imprimir, gratis",
    intro:
      "Una plantilla bonita para que tu peque escriba su carta a Papá Noel. Trae dos páginas: una guiada (su nombre, cómo se ha portado, lo que pide y un hueco para dibujar) y otra con renglones para quien ya escribe solo. Gratis, sin registro y sin correo.",
    share: "He encontrado esta carta para Papá Noel para imprimir gratis, con el nombre del peque. Por si os sirve 🎅🎄",
    upsell: {
      h2: "¿Y si esta vez Papá Noel le contesta?",
      text:
        "Que la mañana del 25 encuentre la respuesta: Papá Noel le escribe por su nombre, sabe lo que ha hecho bien este año y le da su diploma de Buen Comportamiento firmado en el Polo Norte. La ves entera gratis antes de pagar.",
      cta: "Ver su respuesta gratis",
    },
    tips: {
      h2: "Ideas para que escribir la carta sea un momento especial",
      bullets: [
        "Escribid su nombre antes de descargarla: le hará ilusión verlo ya escrito en la carta.",
        "Si aún no escribe, que dibuje sus regalos y tú escribes al lado lo que te dicte.",
        "La línea «Y para mi familia pido» suele dar las respuestas más bonitas: guarda una foto.",
        "Dejadla junto a la chimenea o el árbol con un vaso de leche y unas galletas.",
        "Hasta 4 regalos: así es más fácil que pida lo que de verdad le hace ilusión.",
      ],
    },
    faq: [
      { q: "¿Es gratis de verdad?", a: "Sí. Descargas el PDF sin registrarte, sin dejar tu correo y sin pagar nada. Puedes imprimir todas las copias que quieras para casa o para clase." },
      { q: "¿Qué tamaño tiene?", a: "Es un PDF A4 vertical con dos páginas: la carta guiada y la carta con renglones. Se imprime bien en cualquier impresora de casa." },
      { q: "¿Para qué edad es?", a: "La página guiada va genial de 3 a 7 años (casillas, cuatro regalos y un hueco para dibujar). La de renglones, para quien ya escribe con soltura." },
      { q: "¿Gasta mucha tinta?", a: "Con fondo pergamino gasta algo de color. Si eliges «fondo blanco» solo se imprimen los adornos y las líneas." },
      { q: "¿Guardáis el nombre que escribo?", a: "No. El nombre solo se usa para dibujar tu PDF en ese momento y no se guarda en ningún sitio." },
    ],
  },
];

export const getFreeLetterPage = (world: FreeLetterWorld) => FREE_LETTER_PAGES.find((p) => p.world === world)!;
