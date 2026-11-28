// Base de datos de la app: Upstash Redis (se conecta desde Vercel > Storage).
// Toda la información de Bright vive en un solo documento JSON.
// Sin Redis configurado, guarda en memoria (solo sirve para probar en local).
const semilla = require('./_semilla.json');

const URL_DB = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN_DB = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CLAVE = 'bright:datos';
const CANDADO = 'bright:candado';

let memoria = null;
let cola = Promise.resolve();

async function redis(comando) {
  const r = await fetch(URL_DB, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN_DB, 'Content-Type': 'application/json' },
    body: JSON.stringify(comando)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('Base de datos: ' + (j.error || r.status));
  return j.result;
}

const conectada = () => !!(URL_DB && TOKEN_DB);
const copia = (o) => JSON.parse(JSON.stringify(o));

// En Vercel no se permite trabajar sin base de datos: los datos en memoria se perderían
function revisar() {
  if (!conectada() && process.env.VERCEL) {
    throw new Error('Falta conectar la base de datos: en Vercel ve a Storage > Upstash Redis, conéctala al proyecto y haz Redeploy.');
  }
}

async function leer() {
  revisar();
  if (!conectada()) {
    if (!memoria) memoria = copia(semilla);
    return copia(memoria);
  }
  const t = await redis(['GET', CLAVE]);
  if (t) return JSON.parse(t);
  // Primera vez: arranca con los datos que había en la hoja de Google
  const inicial = copia(semilla);
  await redis(['SET', CLAVE, JSON.stringify(inicial), 'NX']);
  return JSON.parse(await redis(['GET', CLAVE]));
}

async function escribir(datos) {
  datos.actualizado = new Date().toISOString();
  if (!conectada()) { memoria = copia(datos); return; }
  await redis(['SET', CLAVE, JSON.stringify(datos)]);
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// Cambia los datos de a una persona a la vez, para que dos cambios simultáneos no se pisen
async function cambiar(fn) {
  revisar();
  if (!conectada()) {
    const turno = cola.then(async () => { const d = await leer(); const r = await fn(d); await escribir(d); return r; });
    cola = turno.catch(() => {});
    return turno;
  }
  const yo = Math.random().toString(36).slice(2);
  let tengo = false;
  for (let i = 0; i < 40 && !tengo; i++) {
    tengo = (await redis(['SET', CANDADO, yo, 'NX', 'PX', '8000'])) === 'OK';
    if (!tengo) await espera(150);
  }
  if (!tengo) throw new Error('La app está ocupada guardando otro cambio. Intenta de nuevo.');
  try {
    const d = await leer();
    const r = await fn(d);
    await escribir(d);
    return r;
  } finally {
    if ((await redis(['GET', CANDADO])) === yo) await redis(['DEL', CANDADO]);
  }
}

module.exports = { leer, cambiar, conectada };
