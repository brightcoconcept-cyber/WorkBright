// Funciones compartidas por los endpoints. Vercel no publica archivos que empiezan con "_".
const { script } = require('./_motor');

function params(req) {
  const p = Object.assign({}, req.query || {});
  if (req.body && typeof req.body === 'object') Object.assign(p, req.body);
  if (typeof req.body === 'string') {
    try { Object.assign(p, JSON.parse(req.body)); } catch (e) { /* cuerpo vacío */ }
  }
  return p;
}

// Quién usa la app en este dispositivo (sin contraseña): encabezado x-bright-yo o parámetro yo
function quien(req, p) {
  const n = String(req.headers['x-bright-yo'] || p.yo || '').trim();
  return n ? { nombre: n } : null;
}

function lunes(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

function iso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Fecha de hoy en Bogotá (UTC-5, sin horario de verano)
function hoyBogota() {
  const ahora = new Date(Date.now() - 5 * 3600 * 1000);
  return new Date(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate());
}

function pendientesDeSemana(tareas, persona) {
  const semana = iso(lunes(hoyBogota()));
  return tareas.filter((t) => {
    if (t.estado === 'Hecha') return false;
    if (persona && t.responsable !== persona) return false;
    if (t.semana) return t.semana === semana;
    return true;
  });
}

function responder(res, estado, cuerpo) {
  res.setHeader('Cache-Control', 'no-store');
  if (typeof cuerpo === 'string') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(estado).send(cuerpo);
  }
  return res.status(estado).json(cuerpo);
}

function manejar(fn) {
  return async (req, res) => {
    const p = params(req);
    const yo = quien(req, p);
    try {
      await fn(req, res, p, yo);
    } catch (e) {
      responder(res, 500, { ok: false, error: e.message });
    }
  };
}

module.exports = { script, manejar, responder, pendientesDeSemana, iso, hoyBogota };
