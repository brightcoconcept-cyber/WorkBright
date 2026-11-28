// GET /api/tareas -> tareas, horas del equipo, clientes y equipo (desde Ajustes)
const { script, manejar, responder } = require('./_lib');

module.exports = manejar(async (req, res, p) => {
  const datos = await script('list', {});
  if (!datos.ok) return responder(res, 502, datos);
  if (p.persona) datos.tareas = datos.tareas.filter((t) => t.responsable === p.persona);
  datos.usuarios = datos.equipo || [];
  responder(res, 200, datos);
});
