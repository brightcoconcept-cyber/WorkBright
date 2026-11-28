// GET /api/respaldo -> copia de seguridad completa (tareas, historial, movimientos y ajustes) en JSON
const { script, manejar, responder, iso, hoyBogota } = require('./_lib');

module.exports = manejar(async (req, res) => {
  const r = await script('respaldo', {});
  if (!r.ok) return responder(res, 500, r);
  res.setHeader('Content-Disposition', 'attachment; filename="bright-respaldo-' + iso(hoyBogota()) + '.json"');
  responder(res, 200, r);
});
