/**
 * Personajes del vídeo mágico. Cada uno tiene su escenario, personalidad, voz (diseñada en
 * ElevenLabs con Voice Design, propiedad de la cuenta de REGALUMO) y forma de hablar.
 *
 * Los identificadores de voz no son secretos: se guardan aquí para que todos los pedidos usen
 * siempre la misma voz. Se pueden cambiar sin tocar el código con ELEVENLABS_VOICE_<PERSONAJE>.
 */
export type CharacterId = "noel" | "melchor" | "gaspar" | "baltasar";

export interface Character {
  id: CharacterId;
  name: string;
  /** Cómo se presenta en el guion. */
  selfName: string;
  scene: string;
  sceneShort: string;
  personality: string;
  /** Estilo de habla para el guion (lo lee la IA). */
  speech: string;
  voiceId: string;
  /** Movimiento para la animación (HeyGen Avatar IV, `motion_prompt`). */
  motion: string;
  /** Descripción de la imagen base fotorrealista (se crea una vez y se reutiliza en todos los pedidos). */
  imagePrompt: string;
  /** Desde dónde habla, para las despedidas. */
  home: string;
  group: "noel" | "reyes";
  /** Colores de la intro y el cierre. */
  tone: { from: string; to: string; accent: string };
}

const env = (k: string, fallback: string) => (process.env[k] || fallback).trim();

export const CHARACTERS: Record<CharacterId, Character> = {
  noel: {
    id: "noel",
    name: "Papá Noel",
    selfName: "Papá Noel",
    scene: "Su taller del Polo Norte: chimenea encendida, estanterías con juguetes de madera, luces cálidas y nieve tras la ventana.",
    sceneShort: "Taller del Polo Norte",
    personality: "Alegre, cercano y bromista, con una risa grave y natural. Habla como un abuelo cariñoso.",
    speech: "Cercano y alegre. Puede reír de forma suave y natural una o dos veces ([laughs] o [chuckles]), nunca un «jo, jo, jo» exagerado más de una vez. Menciona a los elfos, los renos o el trineo con naturalidad.",
    voiceId: env("ELEVENLABS_VOICE_NOEL", "lF7gBGdO72kvOq0IYGzY"),
    motion: "Sits warmly in an armchair by the fireplace, looks straight into the camera, gentle natural head movements, soft smile, occasional calm hand gesture, subtle breathing. No exaggerated movements.",
    imagePrompt:
      "Cinematic photorealistic medium shot of a kind elderly Santa Claus with a natural white beard, real red velvet suit, sitting in a cosy wooden workshop at the North Pole, warm fireplace light, shelves with handmade wooden toys, snow falling outside the window, shallow depth of field, looking directly into the camera with a gentle smile, 16:9, film still, warm golden lighting, no text.",
    home: "el Polo Norte",
    group: "noel",
    tone: { from: "#3B0B12", to: "#120509", accent: "#E8C36A" },
  },
  melchor: {
    id: "melchor",
    name: "Melchor",
    selfName: "Melchor",
    scene: "Un palacio oriental mágico: arcos dorados, pergaminos, cofres con regalos, velas y un cielo con estrellas.",
    sceneShort: "Palacio de Oriente",
    personality: "Mayor, sabio, elegante y cariñoso. Pausado, con humor tierno.",
    speech: "Pausado y cálido, con humor suave. Usa pausas con puntos suspensivos. Menciona a Gaspar y Baltasar, los camellos o la estrella.",
    voiceId: env("ELEVENLABS_VOICE_MELCHOR", "8z9USNMVpSUrefIdPCfk"),
    motion: "Sits calmly on an ornate throne, looks straight into the camera, slow wise nods, gentle smile, occasional elegant hand gesture, subtle breathing. Natural and restrained movement.",
    imagePrompt:
      "Cinematic photorealistic medium shot of Melchior, one of the Three Wise Men, an elderly man with a long white beard and a regal gold and purple robe with a crown, sitting in a magical oriental palace with golden arches, scrolls, wrapped gifts, candles and starry sky through an archway, warm candle lighting, shallow depth of field, looking directly into the camera with a kind smile, 16:9, film still, no text.",
    home: "Oriente",
    group: "reyes",
    tone: { from: "#2A1440", to: "#0D0618", accent: "#E8C36A" },
  },
  gaspar: {
    id: "gaspar",
    name: "Gaspar",
    selfName: "Gaspar",
    scene: "Un palacio oriental mágico con alfombras, faroles, cofres abiertos llenos de regalos y estrellas.",
    sceneShort: "Palacio de Oriente",
    personality: "Maduro, amistoso, expresivo y lleno de ilusión. Entusiasta sin exagerar.",
    speech: "Amistoso y expresivo, con ilusión y alguna exclamación. Puede reír suavemente una vez. Menciona a Melchor y Baltasar, los camellos o la estrella.",
    voiceId: env("ELEVENLABS_VOICE_GASPAR", "YDoNwphmooyhdQqO0L2P"),
    motion: "Sits on a richly decorated chair, looks straight into the camera, friendly expressive face, natural head movements, warm smile, occasional open hand gesture, subtle breathing. No exaggerated movements.",
    imagePrompt:
      "Cinematic photorealistic medium shot of Caspar, one of the Three Wise Men, a mature man with a chestnut-brown beard and a rich green and gold robe with a crown, in a magical oriental palace with lanterns, carpets, open chests full of gifts and stars, warm lantern lighting, shallow depth of field, looking directly into the camera with a friendly smile, 16:9, film still, no text.",
    home: "Oriente",
    group: "reyes",
    tone: { from: "#0F2A22", to: "#04100C", accent: "#E8C36A" },
  },
  baltasar: {
    id: "baltasar",
    name: "Baltasar",
    selfName: "Baltasar",
    scene: "Un palacio oriental mágico con columnas, telas, pergaminos, regalos y un cielo estrellado.",
    sceneShort: "Palacio de Oriente",
    personality: "Profundo, cálido, sereno, carismático y paternal.",
    speech: "Sereno, cálido y paternal, con frases tranquilas y alguna sonrisa. Menciona a Melchor y Gaspar, los camellos o la estrella.",
    voiceId: env("ELEVENLABS_VOICE_BALTASAR", "TamoicKYqSPlRqXUuVyB"),
    motion: "Sits serenely on an ornate chair, looks straight into the camera, calm natural head movements, warm paternal smile, occasional gentle hand gesture, subtle breathing. Natural and restrained movement.",
    imagePrompt:
      "Cinematic photorealistic medium shot of Balthazar, one of the Three Wise Men, a charismatic Black man with a short dark beard and an elegant deep red and gold robe with a turban crown, in a magical oriental palace with columns, fabrics, scrolls, wrapped gifts and a starry sky, warm candle lighting, shallow depth of field, looking directly into the camera with a serene smile, 16:9, film still, respectful and dignified portrayal, no text.",
    home: "Oriente",
    group: "reyes",
    tone: { from: "#3A1A08", to: "#120703", accent: "#E8C36A" },
  },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];
export const isCharacterId = (v: unknown): v is CharacterId => typeof v === "string" && v in CHARACTERS;
