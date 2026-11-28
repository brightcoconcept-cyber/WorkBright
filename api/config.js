// GET  /api/config -> clientes, equipo (correos y horas), umbral de capacidad y finanzas (año, saldo, TRM, categorías)
// POST /api/config  {datos: {clientes:[...], equipo:[{nombre,email,trabajo,reuniones,colchon}], umbral, finanzas:{...}, categorias:[...]}}
// Todo se guarda en la base de datos de la app.
const { script, manejar, responder } = require('./_lib');

module.exports = manejar(async (req, res, p) => {
  const r = req.method === 'POST' && p.datos
    ? await script('setConfig', {}, { datos: p.datos })
    : await script('config', {});
  responder(res, r.ok ? 200 : 400, r);
});
