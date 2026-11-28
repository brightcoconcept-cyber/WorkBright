// GET /api/resumen?persona=Paula -> resumen de la semana en texto para que Siri lo lea
// Sin persona: todo el equipo.
const { script, manejar, responder, pendientesDeSemana, iso, hoyBogota } = require('./_lib');

module.exports = manejar(async (req, res, p, yo) => {
  const datos = await script('list', {});
  if (!datos.ok) return responder(res, 502, datos.error || 'Error');
  const persona = p.persona === 'Equipo' ? '' : (p.persona || (yo ? yo.nombre : ''));
  const lista = pendientesDeSemana(datos.tareas, persona);
  const hoy = iso(hoyBogota());
  const deHoy = lista.filter((t) => t.fecha === hoy);
  const vencidas = lista.filter((t) => t.fecha && t.fecha < hoy);
  const sujeto = persona ? persona + ', tienes ' : 'El equipo tiene ';
  let texto = sujeto + lista.length + (lista.length === 1 ? ' tarea pendiente esta semana.' : ' tareas pendientes esta semana.');
  if (deHoy.length) texto += ' Para hoy: ' + deHoy.map((t) => t.tarea).join('; ') + '.';
  if (vencidas.length) texto += ' Vencidas: ' + vencidas.map((t) => t.tarea).join('; ') + '.';
  const altas = lista.filter((t) => t.prioridad === 'Alta' && !deHoy.includes(t));
  if (altas.length) texto += ' Prioridad alta: ' + altas.map((t) => t.tarea).join('; ') + '.';
  responder(res, 200, texto);
});
