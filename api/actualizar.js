// GET o POST /api/actualizar?tarea=Nombre&estado=Hecha   (o id=12 en lugar de tarea)
// Para reasignar: responsable=David (o su correo). La persona nueva recibe un correo.
const { script, manejar, responder } = require('./_lib');

module.exports = manejar(async (req, res, p, yo) => {
  const responsable = p.responsable;
  const r = await script('update', {
    id: p.id, tarea: p.tarea, cliente: p.cliente, tipo: p.tipo, frecuencia: p.frecuencia, estado: p.estado, responsable,
    semana: p.semana, horas: p.horas, fecha: p.fecha, prioridad: p.prioridad, notas: p.notas,
    por: yo ? yo.nombre : ''
  });
  if (p.formato === 'texto') return responder(res, r.ok ? 200 : 400, r.ok ? r.mensaje : r.error);
  responder(res, r.ok ? 200 : 400, r);
});
