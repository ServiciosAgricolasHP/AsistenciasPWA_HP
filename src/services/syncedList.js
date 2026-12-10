import { collection, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { db } from '../firebase'
import { getCountFromServer, getDocs, recordCacheHit } from './readMeter'
import { idbDelete, idbGet, idbSet } from './idbStore'
import { localIsoDate } from '../utils/dates'
import { advanceMarks, applyChanges, deltaSince, markOf, syncMode } from '../utils/syncedList'

// Como máximo una puesta al día por minuto.
const MIN_GAP_MS = 60 * 1000
// Lo escrito en el minuto antes de la marca se vuelve a traer hasta que pasa
// ese minuto (`advanceMarks`, utils/syncedList.js).
const MARGIN_MS = 60 * 1000
// Un conteo cobra una lectura por cada 1.000 documentos contados.
const COUNT_BATCH = 1000

// Lo guardado en IndexedDB: la marca y la copia en JSON (un Timestamp queda
// como `{ seconds, nanoseconds }`). `null` si no hay o no se puede leer.
async function readSaved(syncKey) {
  const saved = await idbGet(syncKey)
  if (!saved?.meta || typeof saved.json !== 'string') return null
  try {
    const data = JSON.parse(saved.json)
    return Array.isArray(data) ? { meta: saved.meta, data } : null
  } catch {
    return null
  }
}

// Una colección que esta app solo lee, listada entera y guardada en el
// teléfono. La copia vive en memoria y, entre una carga de página y otra, en
// IndexedDB con su marca; sin IndexedDB queda solo en memoria y la primera vez
// de cada carga se lee entera. Se pone al día con una consulta: los documentos
// con `updatedAt` desde la marca, que cuesta 1 lectura si no cambió nada.
//
// - `name`: la colección.
// - `order`: el orden de la lista, `[campo, "asc" | "desc"]`.
// - `syncKey`: la clave de la copia en IndexedDB.
// - `fullEveryDays`: cada cuántos días se lee entera, para que entre lo que se
//   escribió sin `updatedAt`. Con 1, la primera vez del día.
// - `checkCount`: cada puesta al día cuenta además los documentos en el
//   servidor y, si no calzan con la copia (se eliminó alguno), la lee entera.
// - `drop`: campos que no se guardan en el teléfono. Es la minimización: lo
//   que la app no usa no se queda en el aparato que anda en terreno.
export function createSyncedList({ name, order, syncKey, fullEveryDays = 1, checkCount = false, drop }) {
  let data = null
  let meta // undefined: sin leer todavía lo guardado en IndexedDB
  let lastSyncAt = 0
  let pending = null

  const keep = (doc) => {
    if (!drop?.length) return doc
    const out = { ...doc }
    for (const field of drop) delete out[field]
    return out
  }

  const docsOf = (snap) => snap.docs.map((d) => keep({ id: d.id, ...d.data() }))

  function save(next, nextMeta) {
    data = next
    meta = nextMeta
    lastSyncAt = Date.now()
    idbSet(syncKey, { meta, json: JSON.stringify(data) })
  }

  async function readFull(today) {
    const base = collection(db, name)
    const snap = await getDocs(order ? query(base, orderBy(order[0], order[1] || 'asc')) : base)
    const next = docsOf(snap)
    const mark = markOf(next, 'updatedAt')
    save(next, { fullDate: today, mark, checkpoints: [{ mark, at: Date.now() }] })
    return { data: next, reads: Math.max(1, next.length) }
  }

  // Los documentos que trae la lista entera: con `order`, solo los que tienen
  // ese campo, como en Firestore.
  async function countAll() {
    const base = collection(db, name)
    const target = order ? query(base, orderBy(order[0], order[1] || 'asc')) : base
    const snap = await getCountFromServer(target)
    return snap.data().count
  }

  async function run(fresh) {
    if (meta === undefined) {
      const saved = await readSaved(syncKey)
      meta = saved?.meta || null
      if (saved) data = saved.data
    }
    const today = localIsoDate()
    const mode = syncMode({
      hasCopy: Array.isArray(data) && !!meta,
      fullDate: meta?.fullDate,
      today,
      fullEveryDays,
      lastSyncAt,
      now: Date.now(),
      fresh,
      minGapMs: MIN_GAP_MS,
    })
    if (mode === 'cached') {
      recordCacheHit({ collection: name, order }, data.length)
      return { data, reads: 0 }
    }
    if (mode === 'full') return readFull(today)

    const start = Date.now()
    const since = Timestamp.fromMillis(Math.max(0, deltaSince(meta, MARGIN_MS)))
    // Un conteo no se puede servir desde la caché: sin señal falla, y ahí la
    // puesta al día sigue sin él (`null`), que es lo mismo que no pedirlo.
    const [snap, count] = await Promise.all([
      getDocs(query(collection(db, name), where('updatedAt', '>', since))),
      checkCount ? countAll().catch(() => null) : null,
    ])
    const changed = docsOf(snap)
    const next = changed.length ? applyChanges(data, changed, order) : data
    const deltaReads = Math.max(1, changed.length) + (count === null ? 0 : Math.max(1, Math.ceil(count / COUNT_BATCH)))
    if (count !== null && count !== next.length) {
      const full = await readFull(today)
      return { data: full.data, reads: deltaReads + full.reads }
    }
    const newMark = markOf(changed, 'updatedAt', meta.mark)
    save(next, { fullDate: meta.fullDate, ...advanceMarks(meta, { start, end: Date.now(), newMark, marginMs: MARGIN_MS }) })
    return { data: next, reads: deltaReads }
  }

  // La lista y cuántas lecturas costó (0 si salió de la copia). `fresh` pone
  // al día sin esperar el minuto. Las llamadas simultáneas comparten la misma.
  function sync({ fresh = false } = {}) {
    if (!pending) {
      pending = run(fresh).finally(() => {
        pending = null
      })
    }
    return pending
  }

  async function list(opts) {
    return (await sync(opts)).data
  }

  // La copia guardada, sin ir a la red: es lo que hay para trabajar sin señal.
  async function cached() {
    if (meta === undefined) {
      const saved = await readSaved(syncKey)
      meta = saved?.meta || null
      if (saved) data = saved.data
    }
    return data
  }

  // La próxima vez se lee entera.
  function invalidate() {
    data = null
    meta = null
    lastSyncAt = 0
    idbDelete(syncKey)
  }

  return { name, sync, list, cached, invalidate }
}
