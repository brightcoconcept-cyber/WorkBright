# Bright Co. · Tareas

App web del equipo de Bright Co. (móvil y escritorio) para tareas, calendario y cuentas.
Tiene su propia base de datos, se instala como app en el iPhone y se conecta con Atajos de iOS.

## Cómo funciona

iPhone o computador → app en Vercel → base de datos de la app (Upstash Redis, dentro de Vercel)

La app es independiente: no usa Google Sheets ni Excel. Todo se guarda en su propia base de datos.
La primera vez que se abre, arranca con las tareas, el equipo, los clientes y las categorías que había en la hoja.

## 1. Subir a Vercel

1. Descomprime el zip. Crea un repositorio **privado** en GitHub (`bright-tareas`) y arrastra **el contenido** de la carpeta
   (que `index.html` quede en la raíz, junto a la carpeta `api`). **Commit changes**.
2. En vercel.com (entra con tu cuenta de GitHub): **Add New > Project** > `bright-tareas` > **Import**.
   Framework Preset: **Other**. No hace falta nada más. **Deploy**.

## 2. Conectar la base de datos (una sola vez)

1. En el proyecto de Vercel, ve a la pestaña **Storage** > **Create Database** (o **Browse Marketplace**).
2. Elige **Upstash** > **Redis** (plan gratis). Ponle un nombre (por ejemplo `bright`) y la región más cercana (Estados Unidos este).
3. En **Connect Project** elige `bright-tareas`. Vercel agrega solo las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN`.
4. Ve a **Deployments** > los tres puntos del último > **Redeploy**.

Listo: abre `https://TU-APP.vercel.app`. Si ves el aviso "Modo demostración", la base de datos todavía no está conectada: revisa el paso 2 y vuelve a hacer Redeploy.

El plan gratis de Upstash alcanza de sobra para el equipo (miles de cambios al día).

## 3. Avisos por correo (opcional)

Sin esto la app funciona igual; solo no llega el correo cuando te asignan una tarea.

1. Crea una cuenta gratis en resend.com y verifica un dominio (por ejemplo, el de Bright). Copia una **API Key**.
2. En Vercel > **Settings > Environment Variables** agrega:

| Variable | Valor |
|---|---|
| `RESEND_API_KEY` | La API Key de Resend |
| `AVISOS_DESDE` | Quién envía, por ejemplo `Bright Co. <tareas@tudominio.com>` |
| `APP_URL` | El link de la app, para incluirlo en el correo |

3. **Redeploy**.

## Dónde se guarda la información

Todo lo que se crea o cambia en la app (o desde los Atajos) se guarda al instante en la base de datos de la app.
Por eso el link muestra siempre lo mismo en cualquier teléfono o computador, y nada se pierde si se cierra la app.
Cada dispositivo guarda además una copia de lo último que vio, para abrir rápido y mostrar algo si no hay internet.

Como no hay contraseña, cualquiera con el link puede ver y editar. Compártelo solo con el equipo.

**Copia de seguridad:** en **Ajustes > Copia de seguridad** se descarga un archivo con todo (tareas, historial, cuentas y ajustes). Hazlo una vez al mes.

## Renovación semanal

La primera vez que alguien abre la app en una semana nueva:

- Las tareas **esporádicas** marcadas como Hecha pasan al historial (quedan en la copia de seguridad).
- Las tareas **fijas** marcadas como Hecha vuelven a "Por hacer", y su semana y fecha límite se corren a la semana actual.

No hay que instalar nada para esto.

## Equipo y asignación

- La primera vez, cada dispositivo pregunta **¿Quién eres?** (Paula, Luisa o David) y lo recuerda. Se puede cambiar tocando la inicial arriba a la izquierda.
- Al crear una tarea o desde su detalle (campo **Asignada a**) se elige a quién va.
- Si están configurados los avisos (paso 3) y asignas una tarea a otra persona, le llega un correo con la tarea, el cliente, la fecha límite, las horas y la prioridad. Si te la asignas a ti, no se envía nada.
- Los correos de cada persona se editan en **Ajustes**.
- Cada tarea y cada movimiento se puede **editar** o **eliminar** desde su detalle. Eliminar pide tocar dos veces.

## Ajustes (lo que cambia con el tiempo)

El ícono de engranaje (arriba en el celular, en la barra lateral en el computador) abre **Ajustes**.
Todo se guarda en la base de datos de la app, así que se ve igual en todos los dispositivos.

- **Clientes**: agregar o quitar. Aparecen de una vez en los formularios de la app.
- **Equipo**: nombre, correo y horas de cada persona (trabajo, reuniones y colchón por semana). Hasta 10 personas.
  Si cambias el nombre de alguien, sus tareas anteriores quedan con el nombre viejo.
- **Capacidad**: desde qué porcentaje de ocupación alguien aparece "Al límite".
- **Finanzas**: año del flujo de caja, saldo inicial, TRM por defecto, TRM de cada mes y días de aviso antes de un pago.
- **Categorías** de ingresos y egresos, con su bloque.

Quitar un cliente, una persona o una categoría no borra las tareas ni los movimientos que ya lo usan.

## 4. Tipografía y logo de Bright

La app usa **Notch Grotesk** si encuentra los archivos, y Space Grotesk si no.
Copia de la carpeta **Bright fuentes** de Drive a la carpeta `fonts/` de este proyecto:

- `NotchGrotesk-NormalRegular.ttf`
- `NotchGrotesk-NormalBold.ttf`

El logo (`logo-bright.png` negro y `logo-bright-claro.png` para modo oscuro) y el ícono de la app salen de la carpeta BRIGHT BRAND:
el ícono es el ojo de Bright sobre el degradado menta a morado de la marca.

## 5. Instalar en el iPhone

Abre la URL en **Safari** > botón **Compartir** > **Agregar a pantalla de inicio**.
Se abre a pantalla completa, como una app.

Enlaces directos (sirven para Atajos o para guardar en favoritos):

- `https://TU-APP.vercel.app/?vista=agregar` abre directo el formulario de nueva tarea
- `https://TU-APP.vercel.app/?vista=calendario`
- `https://TU-APP.vercel.app/?vista=cuentas`
- `https://TU-APP.vercel.app/?vista=movimiento` abre directo el formulario de nuevo ingreso o egreso
- `https://TU-APP.vercel.app/?persona=Paula` abre filtrado por persona

## 6. Endpoints para Atajos de iOS

No piden clave. Para que el resumen y los pendientes sean los tuyos, agrega `persona=TuNombre`; para que el aviso de una tarea diga quién la asignó, agrega `yo=TuNombre`.
Aceptan GET con parámetros en la URL o POST con JSON.

| Endpoint | Para qué | Responde |
|---|---|---|
| `/api/resumen?persona=Paula` | Resumen de la semana para que Siri lo lea (sin `persona`: todo el equipo) | Texto |
| `/api/pendientes?persona=Paula` | Pendientes de la semana, uno por línea | Texto |
| `/api/agregar` | Agrega una tarea (`tarea`, `responsable` con nombre o correo, `cliente`, `fecha` AAAA-MM-DD, `horas`, `tipo`, `prioridad`, `notas`) | JSON, o texto con `formato=texto` |
| `/api/actualizar` | Cambia o reasigna una tarea (`tarea` o `id`, y `estado`, `responsable`, `horas`, `fecha`, `prioridad`) | JSON, o texto con `formato=texto` |
| `/api/tareas` | Todas las tareas y las horas del equipo | JSON |
| `/api/cuentas?formato=texto` | Resumen del mes: ingresos, egresos, flujo neto, por cobrar y vencidos | Texto |
| `/api/movimiento` | Registra un ingreso o egreso (`tipo`, `concepto`, `fecha`, `cop` o `usd`, `cliente`, `categoria`, `estado`), lo cambia (`id` + campos) o lo borra (`id` + `eliminar=true`) | JSON, o texto con `formato=texto` |
| `/api/eliminar` | Borra una tarea (`id` o `tarea`) | JSON, o texto con `formato=texto` |
| `/api/respaldo` | Copia de seguridad completa | JSON |

### Atajo 1: "Mi semana Bright" (Siri lee tus pendientes)

1. **Obtener contenido de URL**: `https://TU-APP.vercel.app/api/resumen?persona=Paula`
2. **Leer texto** (o **Mostrar resultado**) con el contenido obtenido.

Dile a Siri: "Mi semana Bright".

### Atajo 2: "Nueva tarea Bright"

1. **Solicitar entrada** (Texto): "¿Qué tarea?"
2. **Elegir del menú**: Paula, Luisa, David (en cada opción, una acción **Texto** con el nombre)
3. **Solicitar entrada** (Fecha): "¿Para cuándo?" y luego **Formatear fecha** con formato personalizado `yyyy-MM-dd`
4. **Obtener contenido de URL**
   - URL: `https://TU-APP.vercel.app/api/agregar`
   - Método: **POST**, Cuerpo de la solicitud: **JSON**
   - Campos: `yo` = Paula, `tarea` = Entrada proporcionada, `responsable` = Menú, `fecha` = Fecha formateada, `formato` = texto
5. **Mostrar notificación** con el contenido obtenido.

### Atajo 3: "Marcar hecha"

1. **Obtener contenido de URL**: `https://TU-APP.vercel.app/api/pendientes?persona=Paula`
2. **Dividir texto** por **Saltos de línea**
3. **Elegir de la lista**
4. **Obtener contenido de URL**: `https://TU-APP.vercel.app/api/actualizar`, método POST, JSON:
   `yo` = Paula, `tarea` = Elemento elegido, `estado` = Hecha, `formato` = texto
5. **Mostrar notificación** con el resultado.

### Atajo 4: "Registrar gasto"

1. **Solicitar entrada** (Texto): "¿Qué pagaste?"
2. **Solicitar entrada** (Número): "¿Cuánto en pesos?"
3. **Elegir del menú**: Plataformas / Software, Transporte / Viáticos, Producción, Otros (una acción **Texto** en cada opción)
4. **Obtener contenido de URL**: `https://TU-APP.vercel.app/api/movimiento`, método POST, JSON:
   `tipo` = Egreso, `concepto` = primera entrada, `cop` = Número, `categoria` = Menú, `fecha` = Fecha actual formateada `yyyy-MM-dd`, `estado` = Pagado, `formato` = texto
5. **Mostrar notificación** con el resultado.

Para "Registrar ingreso" es igual con `tipo` = Ingreso, `categoria` = Fee mensual cliente y un menú de clientes.

### Atajo 5: "¿Cómo van las cuentas?"

1. **Obtener contenido de URL**: `https://TU-APP.vercel.app/api/cuentas?formato=texto`
2. **Leer texto**.

### Atajo 6: abrir la app en "nueva tarea"

1. **Abrir URL**: `https://TU-APP.vercel.app/?vista=agregar`

Cada persona del equipo instala los mismos atajos y cambia `Paula` por su nombre.

## Archivos

- `index.html`: la app (sin dependencias ni build)
- `manifest.webmanifest`, íconos: instalación en el teléfono
- `api/`: funciones de Vercel con la lógica de la app y la conexión a la base de datos
- `api/_semilla.json`: los datos con los que arranca la app la primera vez (lo que había en la hoja)
