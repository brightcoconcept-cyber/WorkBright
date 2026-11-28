// GET /api/pendientes?persona=Paula -> pendientes de esta semana, uno por línea (texto)
// Sin persona: todo el equipo.
const { script, manejar, responder, pendientesDeSemana } = require('./_lib');

module.exports = manejar(async (req, res, p, yo) => {
  const datos = await script('list', {});
  if (!datos.ok) return responder(res, 502, datos.error || 'Error');
  const persona = p.persona === 'Equipo' ? '' : (p.persona || (yo ? yo.nombre : ''));
  const lista = pendientesDeSemana(datos.tareas, persona);
  responder(res, 200, lista.map((t) => t.tarea).join('\n') || 'Sin pendientes');
});
