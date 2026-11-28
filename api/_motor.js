// Lógica de la app: tareas, cuentas, configuración y renovación semanal.
// Reemplaza la hoja de Google: todo se guarda en la base de datos de Vercel (_db.js).
const db = require('./_db');

/* ---------- Fechas (siempre en hora de Bogotá, como texto AAAA-MM-DD) ---------- */
const DIA = 86400000;
const aFecha = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d)); };
const aTexto = (d) => d.toISOString().slice(0, 10);
const hoy = () => aTexto(new Date(Date.now() - 5 * 3600 * 1000));
const lunesDe = (s) => { const d = aFecha(s); return aTexto(new Date(d - ((d.getUTCDay() + 6) % 7) * DIA)); };
const sumarDias = (s, n) => aTexto(new Date(aFecha(s).getTime() + n * DIA));

// Acepta AAAA-MM-DD o DD/MM/AAAA
function fecha(v) {
  if (!v) return null;
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  return null;
}
const numero = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(String(v).replace(/[^0-9.,-]/g, '').replace(',', '.'));
  return isFinite(n) ? n : null;
};
const texto = (v) => (v === undefined || v === null || String(v).trim() === '' ? null : String(v).trim());

/* ---------- Renovación semanal (antes era el disparador de los lunes en Apps Script) ---------- */
// La primera vez que alguien abre la app en una semana nueva:
//  - las tareas esporádicas hechas pasan al historial
//  - las fijas hechas vuelven a "Por hacer" y su semana y fecha se corren a la semana actual
function renovar(d) {
  const lunes = lunesDe(hoy());
  if (d.renovado && d.renovado >= lunes) return false;
  const quedan = [];
  d.tareas.forEach((t) => {
    if (t.estado !== 'Hecha') return quedan.push(t);
    if (t.tipo === 'Esporádica') {
      d.historial.push(Object.assign({}, t, { archivada: hoy() }));
      return;
    }
    t.estado = 'Por hacer';
    t.hechaEl = null;
    if (t.semana && t.semana < lunes) {
      const dias = Math.round((aFecha(lunes) - aFecha(t.semana)) / DIA);
      t.semana = lunes;
      if (t.fecha) t.fecha = sumarDias(t.fecha, dias);
    }
    quedan.push(t);
  });
  d.tareas = quedan;
  d.renovado = lunes;
  return true;
}

async function datosAlDia() {
  const d = await db.leer();
  if (d.renovado && d.renovado >= lunesDe(hoy())) return d;
  return db.cambiar((x) => { renovar(x); return x; });
}

/* ---------- Equipo y avisos ---------- */
function nombreDe(d, v) {
  const t = texto(v);
  if (!t) return null;
  const u = d.config.equipo.find((x) => x.nombre.toLowerCase() === t.toLowerCase() || (x.email && x.email.toLowerCase() === t.toLowerCase()));
  return u ? u.nombre : t;
}

// Correo a quien le asignan una tarea. Solo si en Vercel están RESEND_API_KEY y AVISOS_DESDE.
async function aviso(d, t, por) {
  if (!t.responsable || (por && t.responsable === por)) return false;
  const u = d.config.equipo.find((x) => x.nombre === t.responsable);
  const llave = process.env.RESEND_API_KEY;
  if (!u || !u.email || !llave) return false;
  const corta = (s) => s.split('-').reverse().join('/');
  const lineas = [
    (por || 'Alguien del equipo') + ' te asignó una tarea en Bright Co.',
    '',
    'Tarea: ' + t.tarea,
    t.cliente && 'Cliente: ' + t.cliente,
    t.fecha && 'Fecha límite: ' + corta(t.fecha),
    t.horas && 'Horas estimadas: ' + t.horas,
    t.prioridad && 'Prioridad: ' + t.prioridad,
    t.notas && 'Notas: ' + t.notas,
    '',
    process.env.APP_URL ? 'Ábrela en la app: ' + process.env.APP_URL : ''
  ].filter((l) => l !== null && l !== undefined && l !== false);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + llave, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.AVISOS_DESDE || 'Bright Co. <onboarding@resend.dev>', to: [u.email], subject: 'Nueva tarea: ' + t.tarea, text: lineas.join('\n') })
    });
    return r.ok;
  } catch (e) {
    return false; // si el correo falla, la tarea igual queda guardada
  }
}

/* ---------- Tareas ---------- */
function listar(d) {
  return {
    ok: true,
    tareas: d.tareas,
    capacidad: d.config.equipo.map((u) => ({ persona: u.nombre, trabajo: u.trabajo, reuniones: u.reuniones, colchon: u.colchon })),
    umbral: d.config.umbral,
    clientes: d.config.clientes,
    equipo: d.config.equipo.map((u) => ({ nombre: u.nombre, email: u.email })),
    actualizado: d.actualizado || null,
    baseDeDatos: db.conectada() ? 'conectada' : 'local'
  };
}

function buscar(d, p) {
  const id = Number(p.id) || 0;
  if (id) return d.tareas.find((t) => t.id === id) || null;
  const q = String(p.tarea || '').toLowerCase().trim();
  if (!q) return null;
  return d.tareas.find((t) => t.tarea.toLowerCase().trim() === q)
    || d.tareas.find((t) => t.estado !== 'Hecha' && t.tarea.toLowerCase().includes(q)) || null;
}

async function agregar(p) {
  const nombre = texto(p.tarea);
  if (!nombre) throw new Error('Falta el nombre de la tarea');
  let datos;
  const t = await db.cambiar((d) => {
    renovar(d);
    datos = d;
    const f = fecha(p.fecha);
    const horas = numero(p.horas);
    let semana = fecha(p.semana);
    if (semana) semana = lunesDe(semana);
    if (!semana && f) semana = lunesDe(f);
    if (!semana && horas) semana = lunesDe(hoy());
    const tipo = p.tipo === 'Fija' ? 'Fija' : 'Esporádica';
    d.seq = (d.seq || 0) + 1;
    const n = {
      id: d.seq, tarea: nombre, cliente: texto(p.cliente), tipo,
      frecuencia: texto(p.frecuencia) || (tipo === 'Fija' ? 'Semanal' : 'Única vez'),
      responsable: nombreDe(d, p.responsable), semana, horas, fecha: f,
      prioridad: texto(p.prioridad) || 'Media', estado: texto(p.estado) || 'Por hacer', notas: texto(p.notas), hechaEl: null
    };
    if (n.estado === 'Hecha') n.hechaEl = hoy();
    d.tareas.push(n);
    return n;
  });
  const correo = await aviso(datos, t, p.por);
  return { ok: true, id: t.id, tarea: t, correo, mensaje: 'Tarea agregada: ' + t.tarea + (t.responsable ? ' (asignada a ' + t.responsable + ')' : '') };
}

async function actualizar(p) {
  let datos, antes;
  const t = await db.cambiar((d) => {
    renovar(d);
    datos = d;
    const t = buscar(d, p);
    if (!t) throw new Error('No encontré esa tarea');
    antes = Object.assign({}, t);
    const tiene = (k) => p[k] !== undefined && p[k] !== null;
    if (tiene('tarea') && Number(p.id)) { const n = texto(p.tarea); if (n) t.tarea = n; }
    if (tiene('cliente')) t.cliente = texto(p.cliente);
    if (tiene('tipo')) t.tipo = p.tipo === 'Fija' ? 'Fija' : 'Esporádica';
    if (tiene('frecuencia')) t.frecuencia = texto(p.frecuencia);
    if (tiene('responsable')) t.responsable = nombreDe(d, p.responsable);
    if (tiene('horas')) t.horas = numero(p.horas);
    if (tiene('prioridad')) t.prioridad = texto(p.prioridad) || 'Media';
    if (tiene('notas')) t.notas = texto(p.notas);
    if (tiene('fecha')) {
      t.fecha = fecha(p.fecha);
      if (!tiene('semana') && t.fecha) t.semana = lunesDe(t.fecha);
    }
    if (tiene('semana')) t.semana = fecha(p.semana) ? lunesDe(fecha(p.semana)) : null;
    if (!t.semana && t.horas && tiene('horas')) t.semana = lunesDe(hoy());
    if (tiene('estado')) {
      t.estado = texto(p.estado) || 'Por hacer';
      t.hechaEl = t.estado === 'Hecha' ? (antes.hechaEl || hoy()) : null;
    }
    return t;
  });
  const correo = t.responsable && t.responsable !== antes.responsable ? await aviso(datos, t, p.por) : false;
  return { ok: true, id: t.id, tarea: t, correo, mensaje: 'Tarea actualizada: ' + t.tarea };
}

async function eliminar(p) {
  const t = await db.cambiar((d) => {
    const t = buscar(d, p);
    if (!t) throw new Error('No encontré esa tarea');
    d.tareas = d.tareas.filter((x) => x !== t);
    return t;
  });
  return { ok: true, id: t.id, mensaje: 'Tarea eliminada: ' + t.tarea };
}

/* ---------- Cuentas ---------- */
function calcularMov(d, m) {
  const f = d.finanzas;
  const cat = f.categorias.find((c) => c.categoria === m.categoria);
  const mes = m.fecha ? Number(m.fecha.slice(5, 7)) : 0;
  const trm = m.usd ? (f.trm[mes - 1] || f.trmDefecto || 4000) : null;
  return Object.assign({}, m, { bloque: cat ? cat.bloque : null, trm, total: (Number(m.cop) || 0) + (m.usd ? m.usd * trm : 0) });
}

function finanzas(d) {
  return { ok: true, config: d.finanzas, movimientos: d.movimientos.map((m) => calcularMov(d, m)) };
}

function camposMov(m, p) {
  const tiene = (k) => p[k] !== undefined && p[k] !== null;
  if (tiene('fecha')) { const f = fecha(p.fecha); if (f) m.fecha = f; }
  if (tiene('tipo')) m.tipo = p.tipo === 'Ingreso' ? 'Ingreso' : 'Egreso';
  if (tiene('concepto')) { const c = texto(p.concepto); if (c) m.concepto = c; }
  if (tiene('cliente')) m.cliente = texto(p.cliente);
  if (tiene('categoria')) m.categoria = texto(p.categoria);
  if (tiene('usd')) m.usd = numero(p.usd);
  if (tiene('cop')) m.cop = numero(p.cop);
  if (tiene('estado')) m.estado = texto(p.estado) || 'Pendiente';
  if (tiene('responsable')) m.responsable = texto(p.responsable);
  if (tiene('notas')) m.notas = texto(p.notas);
}

async function agregarMov(p) {
  if (!texto(p.concepto)) throw new Error('Falta el concepto');
  if (!fecha(p.fecha)) throw new Error('Falta la fecha');
  if (!numero(p.usd) && !numero(p.cop)) throw new Error('Falta el valor');
  const m = await db.cambiar((d) => {
    d.seqMov = (d.seqMov || 0) + 1;
    const m = { id: d.seqMov, tipo: 'Egreso', estado: 'Pendiente', cliente: null, categoria: null, usd: null, cop: null, responsable: null, notas: null };
    camposMov(m, p);
    d.movimientos.push(m);
    return m;
  });
  return { ok: true, id: m.id, mensaje: (m.tipo === 'Ingreso' ? 'Ingreso' : 'Egreso') + ' guardado: ' + m.concepto };
}

async function actualizarMov(p) {
  const m = await db.cambiar((d) => {
    const m = d.movimientos.find((x) => x.id === Number(p.id));
    if (!m) throw new Error('No encontré ese movimiento');
    if (p.eliminar) { d.movimientos = d.movimientos.filter((x) => x !== m); return m; }
    camposMov(m, p);
    if (!m.usd && !m.cop) throw new Error('Falta el valor');
    return m;
  });
  return { ok: true, id: m.id, mensaje: (p.eliminar ? 'Movimiento eliminado: ' : 'Movimiento actualizado: ') + m.concepto };
}

/* ---------- Configuración ---------- */
function config(d, conFinanzas) {
  const r = { ok: true, clientes: d.config.clientes, equipo: d.config.equipo, umbral: d.config.umbral };
  if (conFinanzas) r.finanzas = d.finanzas;
  return r;
}

async function guardarConfig(datos) {
  let x = datos;
  if (typeof x === 'string') x = JSON.parse(x);
  if (!x) throw new Error('No llegaron datos');
  const d = await db.cambiar((d) => {
    if (Array.isArray(x.clientes)) {
      const vistos = new Set();
      d.config.clientes = x.clientes.map((c) => String(c).trim()).filter((c) => c && !vistos.has(c.toLowerCase()) && vistos.add(c.toLowerCase()));
    }
    if (Array.isArray(x.equipo)) {
      const e = x.equipo.filter((u) => u && String(u.nombre || '').trim());
      if (!e.length) throw new Error('Tiene que quedar al menos una persona en el equipo');
      d.config.equipo = e.map((u) => ({ nombre: String(u.nombre).trim(), email: String(u.email || '').trim(), trabajo: Number(u.trabajo) || 0, reuniones: Number(u.reuniones) || 0, colchon: Number(u.colchon) || 0 }));
    }
    if (x.umbral !== undefined) d.config.umbral = Number(x.umbral) || 0.85;
    const f = x.finanzas;
    if (f) {
      if (f.anio !== undefined) d.finanzas.anio = Number(f.anio) || d.finanzas.anio;
      if (f.saldoInicial !== undefined) d.finanzas.saldoInicial = Number(f.saldoInicial) || 0;
      if (f.trmDefecto !== undefined) d.finanzas.trmDefecto = Number(f.trmDefecto) || 4000;
      if (f.diasAlerta !== undefined) d.finanzas.diasAlerta = Number(f.diasAlerta) || 7;
      if (Array.isArray(f.trm) && f.trm.length === 12) d.finanzas.trm = f.trm.map((v) => Number(v) || d.finanzas.trmDefecto || 4000);
    }
    const cats = Array.isArray(x.categorias) ? x.categorias : (f && Array.isArray(f.categorias) ? f.categorias : null);
    if (cats) {
      d.finanzas.categorias = cats.filter((c) => c && String(c.categoria || '').trim()).map((c) => ({
        categoria: String(c.categoria).trim(), tipo: c.tipo === 'Ingreso' ? 'Ingreso' : 'Egreso',
        bloque: c.tipo === 'Ingreso' ? 'Ingresos' : (c.bloque || 'Adicionales')
      }));
    }
    return d;
  });
  return Object.assign(config(d, true), { mensaje: 'Configuración guardada' });
}

/* ---------- Punto de entrada (mismo contrato que tenía Apps Script) ---------- */
async function script(action, p, cuerpo) {
  p = Object.assign({}, p || {}, cuerpo || {});
  try {
    if (action === 'list') return listar(await datosAlDia());
    if (action === 'add') return await agregar(p);
    if (action === 'update') return await actualizar(p);
    if (action === 'delete') return await eliminar(p);
    if (action === 'finanzas') return finanzas(await datosAlDia());
    if (action === 'config') return config(await datosAlDia(), true);
    if (action === 'setConfig') return await guardarConfig(p.datos);
    if (action === 'addMov') return await agregarMov(p);
    if (action === 'updateMov') return await actualizarMov(p);
    if (action === 'respaldo') {
      const d = await datosAlDia();
      return Object.assign({ ok: true }, d, { movimientos: d.movimientos.map((m) => calcularMov(d, m)) });
    }
    return { ok: false, error: 'Acción desconocida' };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

module.exports = { script, renovar, lunesDe, hoy };
