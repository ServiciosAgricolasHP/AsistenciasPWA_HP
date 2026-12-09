# Asistencia HP

PWA instalable para registrar la asistencia diaria de una cuadrilla en terreno.
Reemplaza la planilla de asistencia en papel.

- **El registro en Firestore es la fuente de verdad.**
- **La imagen "planilla del día"** se genera en el teléfono, se comparte por
  WhatsApp y no se guarda en ninguna parte.
- Funciona **sin señal**: se prepara el día con red, se pasa lista en la faena y
  sube solo al volver la cobertura.

Comparte el proyecto de Firebase con [TeRRaAdmin](https://github.com/ServiciosAgricolasHP/TeRRaAdmin),
donde viven `firestore.rules`, las Cloud Functions y `docs/data-model.md`.

## Desarrollo

```bash
npm install
cp ../TeRRaAdmin/.env .env   # las credenciales de Firebase
npm run dev
```

| Comando | Para qué |
|---|---|
| `npm run dev` | servidor de desarrollo |
| `npm run build` | build de producción → `dist/` |
| `npm run lint` | ESLint; falla con cualquier error o aviso |
| `npm test` | tests de la lógica pura |
| `npm run deploy` | deploy manual a GitHub Pages |

Contra datos descartables, con los emuladores de TeRRaAdmin levantados:

```bash
VITE_FIRESTORE_EMULATOR=127.0.0.1:8080 VITE_FIREBASE_PROJECT_ID=demo-terra-test npm run dev
```

## Antes de tocar nada

Lee [AGENTS.md](AGENTS.md). Lo que más importa: **los datos reales no entran al
repo**, que es público.
