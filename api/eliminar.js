// POST /api/eliminar {id} (o tarea=Nombre) -> borra una tarea
const { script, manejar, responder } = require('./_lib');

module.exports = manejar(async (req, res, p) => {
  const r = await script('delete', { id: p.id, tarea: p.tarea });
  if (p.formato === 'texto') return responder(res, r.ok ? 200 : 400, r.ok ? r.mensaje : r.error);
  responder(res, r.ok ? 200 : 400, r);
});
