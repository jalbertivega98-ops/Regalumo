import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Modelo de caché clásico: páginas de marketing estáticas, rutas de proyecto dinámicas.
  cacheComponents: false,
  poweredByHeader: false,
  // Las fuentes del PDF se leen desde disco en las funciones del servidor.
  outputFileTracingIncludes: {
    "/api/**/*": ["./assets/fonts/**/*", "./assets/samples/**/*", "./assets/models/**/*", "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime.so.1"],
    // Vídeo mágico: ffmpeg (montaje), la música de fondo y el logo del cierre.
    // Solo en las rutas que hacen avanzar los trabajos de vídeo (el binario pesa ~77 MB).
    ...Object.fromEntries(
      ["/api/webhooks/stripe", "/api/webhooks/heygen", "/api/dev/mock-pay", "/api/orders/*", "/api/cron/cleanup", "/api/admin/video"].map((r) => [
        r,
        ["./node_modules/ffmpeg-static/ffmpeg", "./assets/video/**/*", "./assets/fonts/**/*", "./public/icon.svg"],
      ]),
    ),
    // Imágenes para compartir: se generan al compilar, pero por si se regeneran en el servidor.
    "/og/**/*": [
      "./assets/fonts/fraunces-latin-900-normal.woff",
      "./assets/fonts/inter-latin-800-normal.woff",
      "./assets/fonts/playfair-display-latin-900-normal.woff",
      "./assets/fonts/playfair-display-latin-400-italic.woff",
      "./assets/fonts/inter-latin-600-normal.woff",
      "./public/icon.svg",
    ],
    "/apple-icon": ["./public/icon.svg"],
  },
  // Motor ONNX nativo (separar sujeto y fondo en las láminas). Solo hace falta el binario de Linux x64.
  serverExternalPackages: ["onnxruntime-node", "ffmpeg-static"],
  outputFileTracingExcludes: {
    "/**/*": [
      "./node_modules/onnxruntime-node/bin/napi-v6/darwin/**",
      "./node_modules/onnxruntime-node/bin/napi-v6/win32/**",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/arm64/**",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime_providers_*",
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  /**
   * Con dominio propio (NEXT_PUBLIC_SITE_URL), la dirección *.vercel.app de producción
   * redirige al dominio para que Google solo indexe una versión. /api queda fuera:
   * el webhook de Stripe y las descargas no deben recibir redirecciones.
   */
  async redirects() {
    const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
    if (process.env.VERCEL_ENV !== "production" || !site || site.includes(".vercel.app")) return [];
    return [
      {
        source: "/:path((?!api/).*)",
        has: [{ type: "host", value: "(?<sub>.+)\\.vercel\\.app" }],
        destination: `${site}/:path`,
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // Zonas privadas: nunca indexar.
        source: "/(crear|pedido|admin|api)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Panel de juego del escape room: lleva su clave en la URL.
        source: "/jugar/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        // "Mis pedidos" lleva el enlace mágico en la URL: ni indexar ni enviarlo como referer.
        source: "/mis-pedidos",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default nextConfig;
