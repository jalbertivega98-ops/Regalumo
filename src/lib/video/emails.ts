const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function layout(body: string) {
  return `<!doctype html><html><body style="margin:0;background:#FFF8EF;font-family:Arial,sans-serif;color:#1E1633">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <p style="font-size:22px;font-weight:800;margin:0 0 4px">REGALUMO</p>
    <p style="color:#5E5873;margin:0 0 24px">Crea algo único. Sorprende a alguien especial.</p>
    ${body}
  </div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${esc(href)}" style="background:#1E1633;color:#FFF3D1;padding:14px 22px;border-radius:999px;text-decoration:none;font-weight:700">${esc(label)}</a></p>`;

/** Justo después de pagar: el vídeo se está preparando. */
export function videoOrderEmail(o: { orderUrl: string; total: string; plan: string }) {
  return layout(`
    <h1 style="font-size:24px;margin:0 0 12px">¡Gracias! Ya estamos preparando tu vídeo mágico ✨</h1>
    <p>Pedido confirmado: ${esc(o.plan)}. Total: <strong>${esc(o.total)}</strong>.</p>
    <p>Normalmente está listo en menos de una hora (como máximo, 24 horas). Te escribiremos en cuanto esté terminado. También puedes ver cómo va desde tu enlace privado:</p>
    ${button(o.orderUrl, "Ver el estado de mi vídeo")}
    <p style="font-size:13px;color:#5E5873">No compartas este enlace. Si tienes cualquier problema, responde a este correo.</p>`);
}

/** El vídeo está listo. */
export function videoReadyEmail(o: { orderUrl: string; names: string; character: string; days: number }) {
  return layout(`
    <h1 style="font-size:24px;margin:0 0 12px">El vídeo de ${esc(o.character)} para ${esc(o.names)} ya está listo 🎄</h1>
    <p>Puedes verlo y descargarlo desde tu enlace privado. Te recomendamos descargarlo para enseñárselo cuando queráis, sin depender de internet.</p>
    ${button(o.orderUrl, "Ver y descargar el vídeo")}
    <p style="font-size:13px;color:#5E5873">El enlace funciona durante ${o.days} días. Después borramos el vídeo y los datos del niño o niña para proteger su privacidad. No compartas este enlace.</p>`);
}
