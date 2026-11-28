// GET /api/cuentas -> movimientos y configuración del flujo de caja (JSON)
// GET /api/cuentas?formato=texto -> resumen del mes para Siri
const { script, manejar, responder, hoyBogota } = require('./_lib');

const fmt = (n) => '$' + Math.round(n).toLocaleString('es-CO');

module.exports = manejar(async (req, res, p) => {
  const datos = await script('finanzas', {});
  if (!datos.ok) return responder(res, 502, datos);
  if (p.formato !== 'texto') return responder(res, 200, datos);

  const hoy = hoyBogota();
  const mes = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0');
  const hoyIso = mes + '-' + String(hoy.getDate()).padStart(2, '0');
  const delMes = datos.movimientos.filter((m) => m.fecha && m.fecha.slice(0, 7) === mes && m.estado !== 'Anulado');
  const suma = (l) => l.reduce((a, m) => a + (Number(m.total) || 0), 0);
  const ing = suma(delMes.filter((m) => m.tipo === 'Ingreso'));
  const egr = suma(delMes.filter((m) => m.tipo === 'Egreso'));
  const porCobrar = suma(delMes.filter((m) => m.tipo === 'Ingreso' && m.estado === 'Pendiente'));
  const vencidos = datos.movimientos.filter((m) => m.estado === 'Pendiente' && m.fecha && m.fecha < hoyIso);
  let t = 'Este mes: ingresos ' + fmt(ing) + ', egresos ' + fmt(egr) + ', flujo neto ' + fmt(ing - egr) + '.';
  if (porCobrar) t += ' Por cobrar ' + fmt(porCobrar) + '.';
  if (vencidos.length) t += ' Vencidos: ' + vencidos.map((m) => m.concepto).join('; ') + '.';
  responder(res, 200, t);
});
