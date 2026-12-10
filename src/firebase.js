import { initializeApp } from 'firebase/app'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'
import { connectAuthEmulator, getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)

// La base se llama `hpdatabase` y no existe la `(default)`: el nombre va
// siempre, acá y en los triggers de Cloud Functions.
//
// `persistentLocalCache` deja la caché en IndexedDB: en una faena sin señal la
// app abre, lee de la caché y encola lo que escribe hasta que vuelve la red.
// `persistentMultipleTabManager` la comparte entre pestañas, así una segunda
// no se queda sin caché.
export const db = initializeFirestore(
  app,
  { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) },
  'hpdatabase',
)

export const auth = getAuth(app)

// No hay cliente de Cloud Functions: encolar un job en `functionJobs` es solo
// de admin por reglas, y esta app no encola ninguno.

// Enganche del emulador, solo si `VITE_FIRESTORE_EMULATOR` viene como
// "host:puerto". En producción la variable no existe y esto es código muerto.
// El project id "demo-*" es la barrera de fondo: con ese prefijo el SDK nunca
// contacta servidores de Google.
//
//   VITE_FIRESTORE_EMULATOR=127.0.0.1:8080 VITE_AUTH_EMULATOR=127.0.0.1:9099 \
//   VITE_FIREBASE_PROJECT_ID=demo-terra-test npm run dev
const emulatorHost = import.meta.env.VITE_FIRESTORE_EMULATOR
if (emulatorHost) {
  const [host, port] = String(emulatorHost).split(':')
  connectFirestoreEmulator(db, host, Number(port))
}

const authEmulatorHost = import.meta.env.VITE_AUTH_EMULATOR
if (authEmulatorHost) {
  connectAuthEmulator(auth, `http://${authEmulatorHost}`, { disableWarnings: true })
}

export default app
