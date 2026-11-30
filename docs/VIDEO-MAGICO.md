# Vídeo mágico de Papá Noel y los Reyes Magos

Cuarto producto de REGALUMO: un vídeo horizontal 1080p en el que Papá Noel, Melchor, Gaspar o Baltasar
hablan al niño por su nombre (edad, carta, regalo, comportamiento, aficiones, familiar o mascota y un
mensaje de los padres).

- Landing: `/video-personalizado-papa-noel-reyes-magos` (indexable, en el sitemap, imagen para compartir `/og/video-magico`).
- Asistente: `/crear/video-magico` (4 pasos: personaje · datos · detalles · revisar y pagar). Acepta `?personaje=melchor` y `?modalidad=video_premium`.
- Pedido: `/pedido/<id>?k=…` muestra el progreso, el reproductor y el botón de descarga.
- Panel: `/admin/videos` (lista, costes, márgenes, imágenes de personajes, demostraciones) y `/admin/videos/<id>` (datos, guion editable, voz, vídeo, errores y acciones).

## Cómo se fabrica un vídeo

```
pago (webhook de Stripe) → cola «videojobs»
  1. guion      Claude (src/lib/video/script.ts) con salida estructurada y filtros de seguridad;
                si falla dos veces, plantillas propias variadas.
  2. voz        ElevenLabs eleven_v3 con la voz fija del personaje (Voice Design).
  3. render     HeyGen API v3, Avatar IV a partir de la imagen fija del personaje + el audio.
  4. espera     aviso firmado del proveedor (/api/webhooks/heygen) o consulta cada 15 s.
  5. montaje    ffmpeg: intro con el nombre (4 s) + mensaje + cierre REGALUMO (4,5 s) y
                «Noche de paz» instrumental (grabación propia, dominio público) bajo la voz.
  6. entrega    correo con el enlace privado (Resend).
```

**Solo se paga lo que cambia.** El escenario y el personaje son una imagen fija que se sube una vez
(panel › Vídeos mágicos) y se reutiliza en todos los pedidos; las voces se diseñaron una vez. Por
pedido solo se generan el guion, el audio (unos 700 caracteres) y la animación de ese audio. La intro,
el cierre y la música se montan gratis en nuestro servidor.

**Sin navegador.** El trabajo vive en la base de datos y avanza con: el webhook de Stripe (al pagar),
el aviso de HeyGen, cada visita a la página del pedido, las acciones del panel y la tarea diaria
`/api/cron/cleanup`. Un «turno» atómico (contador `vlock:<id>:<n>`) impide que dos procesos ejecuten
el mismo paso. Un trabajo por proyecto, así que un webhook repetido no crea otro vídeo.

**Reintentos.** Hasta 3 intentos por paso (esperas de 3 s y 15 s) y como mucho 2 renders pagados por
pedido. Después pasa a «Revisión manual» y se avisa por correo a la dirección de contacto. Desde el panel
se puede editar el guion y rehacer el guion, la voz, la animación o el montaje, o reenviar el enlace.

**Seguridad del guion.** Los textos de los padres van como datos, no instrucciones. El guion se rechaza si
no dice el nombre, si amenaza, castiga, menciona el carbón, promete un regalo concreto, usa palabras
hirientes, lleva enlaces o se sale de la duración de la modalidad (`checkScript`).

**Privacidad.** No se piden fotos del niño. El padre, madre o tutor lo autoriza y se guarda la fecha.
El vídeo se sirve con URL firmada de Supabase (6 horas) solo con el enlace del pedido. A los 30 días de
entregarlo se borran el vídeo, el audio, el guion y los datos (`sweepVideos` → `expireJob`); solo quedan
las cifras para contabilidad. Las claves de API solo se leen en el servidor.

## Variables de entorno (Vercel › Settings › Environment Variables)

| Variable | Obligatoria | Dónde se consigue |
|---|---|---|
| `ELEVENLABS_API_KEY` | Sí | elevenlabs.io › Developers › API keys. Hace falta un plan de pago (Starter o superior) para uso comercial. |
| `HEYGEN_API_KEY` | Sí | app.heygen.com › Settings › API. Con saldo de API (pago por uso). |
| `ANTHROPIC_API_KEY` | Sí | console.anthropic.com › API keys (con saldo). Reescribe con naturalidad lo que cuentan los padres. |
| `RESEND_API_KEY` | Ya está | Correos de pedido y de vídeo listo. |
| `ELEVENLABS_VOICE_NOEL` / `_MELCHOR` / `_GASPAR` / `_BALTASAR` | No | Solo para cambiar las voces elegidas (ver `src/lib/video/characters.ts`). |
| `VIDEO_SCRIPT_MODEL` | No | Modelo del guion (por defecto `claude-opus-5-5`). |
| `HEYGEN_USD_PER_MIN`, `ELEVENLABS_EUR_PER_1K_CHARS`, `VIDEO_USD_EUR`, `STRIPE_FEE_PCT`, `VAT_PCT` | No | Para que el panel calcule bien costes y márgenes si cambian las tarifas. |
| `RETENTION_VIDEO_DAYS` | No | Días que se guarda el vídeo (30 por defecto). |
| `VIDEO_MODE=mock` | Solo desarrollo | Simula todo sin llamar a nadie (nunca funciona en producción). |

Mientras falte algo, la landing se ve pero el pago está desactivado («Disponible muy pronto») y el panel
dice exactamente qué falta. Además hay que subir la imagen de cada personaje en el panel: solo se
venden los personajes que tienen imagen.

## Imágenes de los personajes

Cada personaje necesita una imagen 16:9 fotorrealista, mirando a cámara, con licencia comercial (por
ejemplo, generada en HeyGen o en otra herramienta cuya licencia permita uso comercial). El panel enseña el
texto (prompt) recomendado para cada una. Se normaliza a 1920×1080 al subirla.

## Costes y márgenes (precios con IVA)

Tarifas consultadas el 30/11/2026: HeyGen Avatar IV por API 2,31 $/min; ElevenLabs ≈ 0,30 € por 1.000
caracteres; Claude ≈ 0,03 € por guion; Stripe 1,5 % + 0,25 €; IVA 21 %.

| | Vídeo 9,99 € | Premium 14,99 € | Hermanos 19,99 € |
|---|---|---|---|
| Duración del mensaje | 45-60 s | 75-90 s | 80-100 s |
| IVA | 1,73 € | 2,60 € | 3,47 € |
| Stripe | 0,40 € | 0,47 € | 0,55 € |
| **Neto** | **7,86 €** | **11,92 €** | **15,97 €** |
| Animación (peor caso de duración) | 2,19 € | 3,29 € | 3,66 € |
| Voz + guion | 0,25 € | 0,35 € | 0,40 € |
| **Margen normal** | **≈ 5,4 €** | **≈ 8,3 €** | **≈ 11,9 €** |
| Margen si hay que repetir la animación | ≈ 3,2 € | ≈ 5,0 € | ≈ 8,2 € |

Precios mínimos (`VIDEO_MIN_PRICE_CENTS`): 6,99 / 9,99 / 11,99 €. Ni el panel ni un código promocional
pueden bajar de ahí, para no perder dinero ni en el peor caso.

**Almacenamiento.** Cada vídeo ocupa unos 12-17 MB. El plan gratuito de Supabase (1 GB) da para unos
60-80 vídeos guardados a la vez; con más ventas conviene Supabase Pro (25 $/mes, 100 GB).

## Por qué estos proveedores

- **HeyGen Avatar IV**: anima una foto con sincronización labial a partir de un audio propio, en 1080p y
  sin marca de agua por API. Pago por minuto, sin cuota mensual.
- **ElevenLabs v3**: las voces más naturales en castellano de España, con etiquetas de interpretación
  ([chuckles], [warmly]…), y voces propias creadas con Voice Design.
- **Claude**: guion distinto en cada pedido, respetando las reglas de tono.

Alternativas valoradas: D-ID (más barato, peor calidad de labios), Hedra y Higgsfield (más caros o sin API
estable para producción).

## Demostraciones

En el panel, «Generar demostración» crea un vídeo con los datos ficticios de Joel (9 años, ha pedido
VIRUS!, se ha portado regulín). Melchor y Papá Noel usan el guion de referencia del propietario. Al
publicarla aparece en la landing con el aviso «Demostración con datos ficticios». Nunca se publica como si
fuera un pedido real.

## Pruebas

- `tests/unit/video.test.ts`: validación, seguridad y variedad de guiones, precios mínimos, márgenes y el
  flujo completo simulado hasta un MP4 1080p con intro, mensaje visible y cierre.
- `tests/e2e/video.spec.ts`: landing → asistente → pago simulado → vídeo listo para ver y descargar.
