// POST o GET /api/movimiento
// Nuevo: tipo=Ingreso|Egreso, concepto, fecha=AAAA-MM-DD, cop o usd, cliente, categoria, estado, responsable, notas
// Cambio: id + estado=Cobrado|Pagado|Anulado|Pendiente, u otros campos
// Borrar: id + eliminar=true
const { script, manejar, responder } = require('./_lib');

module.exports = manejar(async (req, res, p) => {
  const campos = {
    concepto: p.concepto, tipo: p.tipo, fecha: p.fecha, cliente: p.cliente, categoria: p.categoria,
    usd: p.usd, cop: p.cop, estado: p.estado, responsable: p.responsable, notas: p.notas,
    eliminar: p.eliminar === true || p.eliminar === 'true' || p.eliminar === '1'
  };
  const r = p.id ? await script('updateMov', Object.assign({ id: p.id }, campos)) : await script('addMov', campos);
  if (p.formato === 'texto') return responder(res, r.ok ? 200 : 400, r.ok ? r.mensaje : r.error);
  responder(res, r.ok ? 200 : 400, r);
});
