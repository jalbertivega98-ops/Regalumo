/**
 * Registro de productos. Para añadir un producto nuevo:
 * 1. Añade su entrada aquí (id, precio, textos).
 * 2. Implementa su generador en src/lib/<producto>/ (validación + PDF).
 * 3. Regístralo en src/lib/products/generators.ts.
 * El checkout, los pedidos, las descargas y el panel lo recogen solos.
 */
export type ProductId = "newspaper" | "escape" | "coloring" | "letter" | "video";
/** Productos en PDF que entran en el pack de 3 regalos (el vídeo mágico va aparte). */
export type PdfProductId = Exclude<ProductId, "video">;
/** Modalidades del vídeo mágico: «video» es la básica (un personaje y un niño). */
export type VideoSkuId = "video" | "video_premium" | "video_hermanos";
export type SkuId = ProductId | "pack" | Exclude<VideoSkuId, "video">;

export interface Product {
  id: ProductId;
  name: string;
  short: string;
  /** Precio por defecto en céntimos (EUR). El panel puede sobrescribirlo. */
  defaultPriceCents: number;
  editorPath: string;
  landingPath: string;
  free: string[];
  paid: string[];
  /** Coste variable estimado por generación completa (EUR), sin contar Stripe. */
  estimatedCostEur: number;
  accent: string;
}

export const PRODUCTS: Record<ProductId, Product> = {
  newspaper: {
    id: "newspaper",
    name: "Periódico personalizado",
    short: "Una portada de periódico protagonizada por quien tú quieras.",
    defaultPriceCents: 699,
    editorPath: "/crear/periodico",
    landingPath: "/periodico-personalizado",
    free: [
      "Portada completa con tus textos y fotos",
      "3 plantillas y edición ilimitada",
      "Vista previa en pantalla con marca de agua",
    ],
    paid: [
      "PDF A3 de alta calidad, listo para imprimir",
      "Sin marca de agua",
      "Enlace de descarga seguro durante 30 días",
    ],
    estimatedCostEur: 0.002,
    accent: "#FF6B4A",
  },
  escape: {
    id: "escape",
    name: "Escape room personalizado",
    short: "Una aventura imprimible con historia, acertijos, pistas y soluciones.",
    defaultPriceCents: 999,
    editorPath: "/crear/escape-room",
    landingPath: "/escape-room-personalizado",
    free: [
      "Mini aventura interactiva de 3 acertijos",
      "Generada con la edad, temática y nombres que elijas",
      "Pistas y comprobación de respuestas",
    ],
    paid: [
      "Juego completo de 4 a 9 acertijos según la duración",
      "Guía del organizador, historia para leer en voz alta y tarjetas de pistas",
      "Soluciones, diploma final y PDF imprimible",
    ],
    estimatedCostEur: 0.002,
    accent: "#7C5CFF",
  },
  coloring: {
    id: "coloring",
    name: "Libro para colorear personalizado",
    short: "Tus fotos convertidas en láminas para colorear.",
    defaultPriceCents: 799,
    editorPath: "/crear/libro-colorear",
    landingPath: "/libro-para-colorear-personalizado",
    free: [
      "Muestra real de una página a partir de tu foto",
      "Resolución limitada y marca de agua",
      "Estilos infantil, sencillo y detallado",
    ],
    paid: [
      "Libro de hasta 12 láminas en alta resolución (300 ppp)",
      "Portada con título personalizado",
      "PDF A4 listo para imprimir, sin marca de agua",
    ],
    estimatedCostEur: 0.01,
    accent: "#18B48E",
  },
  letter: {
    id: "letter",
    name: "Carta de los Reyes Magos o Papá Noel",
    short: "Una carta mágica con su nombre, lo bien que lo ha hecho este año y su diploma real.",
    defaultPriceCents: 499,
    editorPath: "/crear/carta-reyes-magos",
    landingPath: "/carta-de-los-reyes-magos-personalizada",
    free: [
      "La carta completa en pantalla con sus datos",
      "Reyes Magos, un solo Rey o Papá Noel",
      "Cambia textos y versiones las veces que quieras",
    ],
    paid: [
      "Carta en PDF A4 lista para imprimir, sin marca de agua",
      "Diploma real (o nombramiento) para cada peque",
      "Etiqueta del sobre y sellos de lacre para recortar",
    ],
    estimatedCostEur: 0.001,
    accent: "#9C7426",
  },
  video: {
    id: "video",
    name: "Vídeo mágico de Papá Noel o los Reyes",
    short: "Papá Noel o su Rey Mago favorito le habla por su nombre y sabe qué ha pedido.",
    defaultPriceCents: 999,
    editorPath: "/crear/video-magico",
    landingPath: "/video-personalizado-papa-noel-reyes-magos",
    free: [
      "Eliges personaje y rellenas sus datos en 2 minutos",
      "Revisas todo antes de pagar",
      "Ejemplos de demostración en la página",
    ],
    paid: [
      "Vídeo de 45 a 60 segundos en 1080p, horizontal",
      "Mensaje con su nombre, edad, carta y regalo",
      "Enlace privado para verlo y descargarlo durante 30 días",
    ],
    // Coste variable real por vídeo (voz + animación + guion), ver docs/VIDEO-MAGICO.md.
    estimatedCostEur: 2.6,
    accent: "#C9A227",
  },
};

/** Modalidades del vídeo mágico. Los precios son editables en el panel. */
export const VIDEO_PLANS: Record<VideoSkuId, { name: string; short: string; defaultPriceCents: number; maxChildren: number; seconds: [number, number] }> = {
  video: { name: "Vídeo mágico", short: "Un personaje y un niño o niña. 45 a 60 segundos.", defaultPriceCents: 999, maxChildren: 1, seconds: [45, 60] },
  video_premium: { name: "Vídeo mágico premium", short: "Más largo y con todos los detalles: aficiones, hermanos, mascota y vuestro mensaje. 75 a 90 segundos.", defaultPriceCents: 1499, maxChildren: 1, seconds: [75, 90] },
  video_hermanos: { name: "Pack hermanos", short: "Hasta tres niños mencionados en el mismo vídeo. 80 a 100 segundos.", defaultPriceCents: 1999, maxChildren: 3, seconds: [80, 100] },
};
export const VIDEO_SKUS = Object.keys(VIDEO_PLANS) as VideoSkuId[];

/**
 * Precio mínimo de cada modalidad (con IVA). Por debajo se perdería dinero en el peor caso
 * (vídeo más largo + un reintento + comisión de Stripe + IVA). Ni el panel ni los códigos
 * promocionales pueden bajar de aquí. Cálculo en docs/VIDEO-MAGICO.md.
 */
export const VIDEO_MIN_PRICE_CENTS: Record<VideoSkuId, number> = { video: 699, video_premium: 999, video_hermanos: 1199 };
export const isVideoSku = (v: unknown): v is VideoSkuId => typeof v === "string" && v in VIDEO_PLANS;

export const PACK = {
  id: "pack" as const,
  name: "Pack 3 regalos",
  short: "Periódico + escape room + libro para colorear.",
  defaultPriceCents: 1999,
};

export const PRODUCT_IDS = Object.keys(PRODUCTS) as ProductId[];
/** Los tres productos del pack (el pack no incluye ni la carta ni el vídeo mágico). */
export const PACK_PRODUCTS: PdfProductId[] = ["newspaper", "escape", "coloring"];
export const inPack = (p: ProductId) => (PACK_PRODUCTS as ProductId[]).includes(p);
export const ALL_SKUS: SkuId[] = [...PRODUCT_IDS, "pack", "video_premium", "video_hermanos"];
export const isSkuId = (v: unknown): v is SkuId => typeof v === "string" && (ALL_SKUS as string[]).includes(v);

/** Nombre comercial de cualquier modalidad que se puede pagar. */
export function skuName(sku: SkuId): string {
  if (sku === "pack") return PACK.name;
  if (isVideoSku(sku)) return VIDEO_PLANS[sku].name;
  return PRODUCTS[sku].name;
}

export function isProductId(v: unknown): v is ProductId {
  return typeof v === "string" && v in PRODUCTS;
}

export function formatEur(cents: number) {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(cents / 100);
}
