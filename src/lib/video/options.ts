/** Opciones del formulario del vídeo mágico (se usan también en el navegador). */
export const LANGUAGES = {
  "es-ES": { label: "Castellano (España)", enabled: true, tts: "es" },
  "ca-ES": { label: "Català", enabled: false, tts: "ca" },
  "eu-ES": { label: "Euskara", enabled: false, tts: "eu" },
  "gl-ES": { label: "Galego", enabled: false, tts: "gl" },
} as const;
export type LanguageId = keyof typeof LANGUAGES;

export const BEHAVIOR = {
  genial: "Genial",
  bien: "Bastante bien",
  regular: "Regulín, regular",
  mejorar: "Tiene algunas cositas que mejorar",
} as const;
export const LETTER = { si: "Sí, ya la ha escrito", no: "No", preparando: "Todavía está preparándola" } as const;
export const GENDER = { nino: "Niño", nina: "Niña", neutro: "Prefiero no indicarlo" } as const;

