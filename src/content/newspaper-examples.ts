import { newspaperSchema, type NewspaperData } from "@/lib/newspaper/model";

/**
 * Ejemplos reales del periódico (datos ficticios), renderizados con el mismo generador que los PDF de pago.
 * Las imágenes están en public/samples/periodico/<id>.webp y se regeneran con
 * `npx vitest run tests/unit/newspaper-examples.test.ts` (REGENERAR=1).
 * Se muestran en las guías del periódico: Google Imágenes y Pinterest traen mucha gente a estas búsquedas.
 */
export interface NewspaperExample {
  id: string;
  /** Texto alternativo: describe la imagen con las palabras con las que se busca. */
  alt: string;
  caption: string;
  /** Foto de muestra (licencia CC0, assets/samples). */
  photo: "chelsea" | "coffee";
  data: NewspaperData;
}

export const NEWSPAPER_EXAMPLES: NewspaperExample[] = [
  {
    id: "diario-de-cumpleanos-60-anos-vintage",
    alt: "Ejemplo de diario de cumpleaños personalizado para unos 60 años, plantilla vintage, con las noticias de 1966",
    caption: "Cumpleaños de 60 años · plantilla vintage · con «1966, el año en que nació»",
    photo: "chelsea",
    data: newspaperSchema.parse({
      template: "vintage",
      occasion: "cumpleanos",
      honoree: "Carmen López",
      paperName: "El Diario de Carmen",
      editionDate: "2026-03-08",
      place: "Zaragoza",
      age: "60",
      headline: "¡Carmen cumple 60 años!",
      subheadline: "Seis décadas de risas, viajes y comidas de domingo.",
      lead: "Hoy toda la familia se ha puesto de acuerdo para contar lo que siempre decimos en las sobremesas: que Carmen es el alma de cada celebración. En esta edición especial reunimos sus anécdotas más famosas y los mensajes de quienes la quieren.",
      quote: "Lo mejor de cumplir años es celebrarlo juntos.",
      signoff: "Tus hijos y nietos",
      photos: [{ id: "a", caption: "Misi, la reina de la casa" }],
      anecdotes: [
        { title: "El viaje a Lisboa", text: "Tres días de lluvia, un paraguas para cuatro y el mejor bacalao de su vida." },
        { title: "La paella de los domingos", text: "Nadie ha conseguido todavía la receta exacta. Ni lo conseguirá." },
      ],
      messages: [
        { from: "Lucía", text: "¡Abuela, eres la mejor!" },
        { from: "Javier", text: "Gracias por enseñarnos a disfrutar de lo sencillo." },
        { from: "Tu hermana Pilar", text: "Sesenta y como siempre, la primera en bailar." },
      ],
      dates: [
        { date: "1966", label: "Nace en Zaragoza" },
        { date: "1990", label: "Llega Javier" },
      ],
      factYear: "1966",
    }),
  },
  {
    id: "periodico-de-boda-clasico",
    alt: "Ejemplo de periódico de boda personalizado para los invitados, plantilla clásica, con el programa del día y el menú",
    caption: "Boda · plantilla clásica · con el programa del día y el menú",
    photo: "coffee",
    data: newspaperSchema.parse({
      template: "clasico",
      occasion: "boda",
      honoree: "Ana y Luis",
      paperName: "La Gaceta de Ana y Luis",
      editionDate: "2026-06-20",
      place: "Sevilla",
      headline: "¡Ana y Luis se casan!",
      subheadline: "Crónica especial de un día para recordar.",
      lead: "Se conocieron en la cola de un café un lunes lluvioso y desde entonces no han dejado de compartir mesa. Hoy, rodeados de familia y amigos, dan el sí quiero. Esta edición se reparte en cada plato del banquete: léela entre plato y plato.",
      quote: "Gracias por acompañarnos en el día más feliz.",
      signoff: "Ana y Luis",
      photos: [{ id: "a", caption: "El café donde empezó todo" }],
      anecdotes: [
        { title: "La pedida", text: "En lo alto de un mirador, con el anillo escondido en una caja de galletas." },
        { title: "El menú", text: "Salmorejo, lubina a la sal y la tarta de la abuela de Ana." },
      ],
      messages: [
        { from: "Los padrinos", text: "Que cada día sea tan bonito como hoy." },
        { from: "Las amigas del cole", text: "¡Por fin! Llevábamos diez años esperando." },
      ],
      dates: [
        { date: "12:30", label: "Ceremonia" },
        { date: "14:00", label: "Banquete" },
        { date: "18:00", label: "Baile" },
      ],
    }),
  },
  {
    id: "periodico-de-aniversario-bodas-de-plata-moderno",
    alt: "Ejemplo de periódico de aniversario personalizado por unas bodas de plata, plantilla moderna, con las noticias de 2001",
    caption: "Bodas de plata · plantilla moderna · con «2001, el año en que empezó todo»",
    photo: "coffee",
    data: newspaperSchema.parse({
      template: "moderno",
      occasion: "aniversario",
      honoree: "Marta y Pablo",
      paperName: "Noticias de Marta y Pablo",
      editionDate: "2026-09-12",
      age: "25",
      headline: "Bodas de plata en portada",
      subheadline: "Veinticinco años de viajes, mudanzas y risas.",
      lead: "Un cuarto de siglo después, siguen discutiendo por la música del coche y eligiéndose cada día. Sus hijos han preparado esta edición especial con los recuerdos que más se repiten en casa.",
      quote: "Veinticinco años y la historia continúa.",
      signoff: "Con cariño, Irene y Dani",
      photos: [{ id: "a", caption: "El primer café juntos" }],
      anecdotes: [{ title: "La primera casa", text: "Un piso sin ascensor, un sofá prestado y la mejor vista de la ciudad." }],
      messages: [
        { from: "Irene", text: "Gracias por enseñarnos lo que es un equipo." },
        { from: "Dani", text: "¡Por otros veinticinco!" },
      ],
      dates: [
        { date: "2001", label: "Se casan en Valencia" },
        { date: "2004", label: "Llega Irene" },
      ],
      factYear: "2001",
    }),
  },
];

/** Orden de los ejemplos según la guía: el más parecido a lo que se busca va primero. */
export function examplesFor(slug: string) {
  const first = /boda/.test(slug) ? "periodico-de-boda-clasico" : /aniversario/.test(slug) ? "periodico-de-aniversario-bodas-de-plata-moderno" : "diario-de-cumpleanos-60-anos-vintage";
  return [...NEWSPAPER_EXAMPLES].sort((a, b) => Number(b.id === first) - Number(a.id === first));
}

export const exampleSrc = (id: string) => `/samples/periodico/${id}.webp`;
