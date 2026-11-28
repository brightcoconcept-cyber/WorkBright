// GET o POST /api/agregar?tarea=...&responsable=Luisa (o su correo)&cliente=...&fecha=AAAA-MM-DD&horas=2&yo=Paula
// Si la tarea queda asignada a otra persona, le llega un correo.
const { script, manejar, responder } = require('./_lib');

module.exports = manejar(async (req, res, p, yo) => {
  const responsable = p.responsable;
  const r = await script('add', {
    tarea: p.tarea, cliente: p.cliente, tipo: p.tipo, frecuencia: p.frecuencia,
    responsable, semana: p.semana, horas: p.horas, fecha: p.fecha,
    prioridad: p.prioridad, estado: p.estado, notas: p.notas,
    por: yo ? yo.nombre : ''
  });
  if (p.formato === 'texto') return responder(res, r.ok ? 200 : 400, r.ok ? r.mensaje : r.error);
  responder(res, r.ok ? 200 : 400, r);
});
