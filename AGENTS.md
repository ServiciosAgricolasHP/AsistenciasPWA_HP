# AGENTS.md

Las reglas de este repo, para personas y agentes.

**Qué es.** Una PWA instalable (sin Play Store y sin APK) para que los
supervisores de terreno registren la asistencia diaria de una cuadrilla.
Reemplaza la planilla de asistencia en papel. Tiene dos salidas: el registro en
Firestore, que es la fuente de verdad, y una imagen "planilla del día" que se
genera en el cliente, se comparte por WhatsApp y **no se guarda**.

**Es una app de asistencia y se sostiene sola.** El registro existe para tener
la constancia del día y para compararlo después con lo que se pagó por cosecha o
por trato. **No escribe `workdays`**: pasar la asistencia a las jornadas del
ciclo es opcional y no está comprometido.

## Lo primero

- **Los datos reales no entran al repo, que es público.** Ni planillas, ni
  nóminas, ni contactos, ni el nombre, RUT, cuenta o correo de una persona real
  en el código, los tests, la documentación o las capturas. Lo que se prueba se
  inventa. Los archivos reales que se usen en local van en `.git/info/exclude`.
- **Minimización.** El supervisor no ve AFP, salud, domicilio ni sueldo. La
  imagen que se comparte lleva nombre e identificador y **ningún monto**. Sin
  GPS y sin fotos de personas.
- **`-B` y `-H` son identificadores internos.** No se infiere ni se guarda nada
  de la situación migratoria de nadie.
- **No hay borrado físico de asistencias**: solo anulación con motivo.
- **Lo que separa a un rol de otro vive en `firestore.rules`**, no en la
  interfaz. Las reglas están en el repo `TeRRaAdmin` y **se publican a mano**.

## El sistema del que cuelga

Comparte proyecto de Firebase y colecciones con **TeRRaAdmin**
(`C:\dev\TeRRaAdmin`), pero son dos builds: **nada se importa de ahí por ruta
relativa**. Lo que se comparte se **copia**, y la copia se anota con de dónde
vino.

- La base se llama **`hpdatabase`** y **no existe la `(default)`**:
  `getFirestore(app, "hpdatabase")`.
- El rol de las cuentas de esta app es **`harvest`** ("Terreno" en pantalla). Se
  crean desde Usuarios en TeRRa; **sin registro público**.
- **Una cuenta `admin` también entra**: ve las planillas de cualquier
  supervisor, eligiendo el día, y las corrige aunque estén cerradas. Lo que se
  lo permite son las reglas (`isStaff`), no la interfaz.
- Lo que esta app lee: `attendanceCycles` (el árbol de faenas y ciclos, **sin
  montos**), `harvestWorkers` (la ficha esencial), `qrPrefixes` (los padrones) y
  `groupLeader`. **`cycles`, `worker`, `workdays` y `payrolls` no se leen**: un
  documento de `cycles` trae los precios y el margen, y las reglas autorizan el
  documento entero.
- Lo que escribe: `attendanceSheets` y sus `entries`, `workerRequests` y `logs`.
- El modelo completo está en `docs/data-model.md` de TeRRaAdmin.

## Idioma y comentarios

- Los textos de la interfaz, los comentarios y las descripciones de los tests
  van en **español neutro, sin voseo**. Los identificadores, nombres de archivo
  y campos de Firestore van en **inglés**.
- **Los comentarios describen lo que hace el código, como si siempre hubiera
  sido así.** No cuentan la historia (el error que motivó un cambio, lo que se
  descartó), ni planes ni fases. Si el código ya lo dice, no se comenta.
- **Los avisos y los errores nunca van en inglés.** El motivo pasa por
  `errorText`, nunca `err.message` directo en pantalla.

## Commits

- **Un commit por criterio**, con un mensaje corto en camelCase
  (`burstScanLock`), sin prefijos (`feat:`) ni líneas `Co-Authored-By`.
- Antes de commitear: `npm run lint` en cero y `npm test` pasando.
- **El CI corre lo mismo en cada pull request** y en cada push a `develop`
  (`.github/workflows/ci.yml`): el lint, los tests y el build en Linux.
- `.claude/settings.local.json` no se commitea.
- No se commitea, pushea ni deploya sin que se pida.

## Código

React 19 · Vite 7 · Tailwind CSS 4 · Firebase · React Router 7 · ESLint flat
config. **Solo JavaScript**, sin TypeScript. React Compiler 1.0 vía
`babel-plugin-react-compiler`.

### Organización

```
src/
  main.jsx       ← punto de entrada
  App.jsx        ← las rutas
  firebase.js    ← Firebase (db = "hpdatabase")
  components/    ← lo que usan dos o más pantallas
  hooks/         ← hooks que usan dos o más pantallas
  screens/       ← un componente por ruta y, al lado, la carpeta con sus piezas
  contexts/      ← XContext.js + XProvider.jsx
  services/      ← Firestore y las copias locales
  utils/         ← cálculo puro, sin React ni Firestore, con su *.test.js al lado
```

- **Pantalla**: `screens/<Pantalla>.jsx`. **Pieza** que usa una sola pantalla:
  `screens/<pantalla>/<Pieza>.jsx`. **Compartido**: `components/`.
- La carpeta aparece cuando hay piezas que separar, se llama como el archivo con
  la primera letra en minúscula.
- **Un componente por archivo `.jsx`**, en PascalCase. Lo que no es componente
  va en `.js`: si un `.jsx` exporta algo más, Fast Refresh recarga la página
  entera.
- **Un componente dibuja; la lógica va aparte**: el estado y los efectos que
  forman una unidad, en un hook `use<Algo>.js`; el cálculo, en `utils/` con
  tests; los datos, en `services/`.
- **Un componente no se define dentro de otro.**
- Un archivo de más de ~800 líneas o un componente de más de ~400 está haciendo
  varias cosas.
- **La mayúscula de un import tiene que ser exacta**: Windows no distingue, el
  build de Linux sí.

### React Compiler

Lo que el compilador no sabe leer no va en un componente ni en un hook, porque
se salta el archivo entero sin avisar:

- **Un `try`.** Un error se maneja con `attempt(fn)` (`utils/attempt.js`), que
  devuelve `{ value }` o `{ error }` sin lanzar.
- **`localStorage`**, que se lee y escribe con `utils/browserStorage.js`.
- **Un `import()` dinámico**, un `new Set()`/`new Map()`/función/template string
  como valor por defecto, una clave calculada con una llamada, `||=`.
- Las dependencias de un efecto se declaran todas: un `eslint-disable` de
  `react-hooks` hace que el compilador se salte el archivo.
- **Una lista que puede faltar tiene por defecto una lista vacía guardada en una
  constante del módulo** (`const NONE = []`), nunca `null`.

### Firestore

- **Toda lectura y escritura pasa por `services/readMeter.js`**, que las cuenta.
  El lint impide importarlas directo de `firebase/firestore`.
- **Abrir o mirar no escribe.** Se escribe solo después de una acción de la
  persona.
- **La fecha de hoy sale de `localIsoDate()`**, nunca de
  `toISOString().slice(0, 10)`: esa da la fecha en UTC, y en Chile desde las 20 h
  ya es el día siguiente.
- **`serverTimestamp()` no se resuelve dentro de un elemento de un array**, y
  escrito sin señal se resuelve al sincronizar, horas después del hecho. Por eso
  cada asistencia guarda `deviceAt` (la hora del teléfono, la real) y `serverAt`
  (`request.time`, la prueba).

## Interfaz

- **Es un teléfono, en vertical, en la mano de alguien que está de pie.** El
  ancho de referencia es **412 px**. Lo que se toca mide al menos 44 px y la
  página no se desplaza a lo ancho.
- **Tiene que funcionar sin señal.** En las faenas rurales no hay red: preparar
  el día, pasar lista y cerrar la planilla andan sin conexión, y lo pendiente se
  ve en pantalla.
- **Los colores salen de las variables del tema** (`var(--color-*)`), nunca
  fijos ni de la paleta de Tailwind.
- **Mayúsculas de lo que se escribe a mano**: los nombres de registros pasan por
  `toTitleName`; las notas libres y `laborText`, por `unshout`, que solo corrige
  si vienen enteras en mayúsculas.
- **La imagen que se comparte sale siempre en tema claro**, y lo marcado con
  `data-export-hide` no aparece.

## Despliegue

- GitHub Pages: `https://serviciosagricolashp.github.io/AsistenciasPWA_HP/`
- **Cada push a `main` publica** (`.github/workflows/deploy.yml`): el Action
  corre el lint y los tests, construye con las `VITE_FIREBASE_*` que están
  cargadas como secrets del repositorio y sube `dist/` a la rama `gh-pages`. El
  checkout va con el historial completo porque la versión cuenta los commits.
  `npm run deploy` publica lo mismo a mano.
- El path base está en **dos archivos** y tiene que calzar letra por letra con
  la URL: `vite.config.js` → `base`, y `src/App.jsx` → `<BrowserRouter
  basename>`.
- `public/.nojekyll` y `gh-pages -t` son obligatorios: sin ellos, los chunks con
  nombre que empieza en `_` dan 404 en producción.
- La cámara exige **HTTPS**.

## Variables de entorno

`.env` está en `.gitignore` y lleva las credenciales de Firebase (las
`VITE_FIREBASE_*`). Se copia del `.env` de TeRRaAdmin o de la consola de
Firebase.
