# SEED

> **Cada conocimiento es una semilla. Cada semilla puede cambiar algo.**

SEED es una plataforma educativa web, en español, de aprendizaje breve, accesible e interactivo sobre conocimientos útiles para la vida cotidiana, la comunidad y el mundo. Pensada para niñez, adolescencia y personas adultas, con contexto inicial en Puriscal, Costa Rica.

- **Sin cuentas ni registro.** El progreso se asocia a un UUID anónimo guardado en el navegador.
- **5 categorías · 20 cursos · 4 adaptaciones por curso (80 versiones)**, de 9 diapositivas cada una, con actividades validadas en el servidor.
- Sin publicidad, rastreo ni analítica. Tipografías autoalojadas (no se contacta a terceros).

## Tecnologías

| Capa | Herramientas |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, SVG/CSS propios |
| Backend | Node.js 22 (≥ 20), Express 5, Zod 4, Helmet, CORS, express-rate-limit |
| Datos | PostgreSQL + Prisma 7 (cliente JS con `engineType = "client"` y adaptador `pg`) |
| Calidad | Vitest, Supertest, Testing Library, ESLint 9, Prettier |

## Arquitectura

```
client/          Frontend (Vite). En desarrollo hace proxy de /api hacia Express.
server/src/      Express: app.js (middleware), routes/, services/, validators/, middleware/
prisma/          schema.prisma, migrations/ (SQL), seed.js
content/         Contenido educativo (categorías, curiosidades, courses/NN-*.js)
tests/api/       Vitest + Supertest contra PostgreSQL real (base *_test)
tests/frontend/  Vitest + Testing Library (jsdom)
render.yaml      Blueprint de Render (web + PostgreSQL)
```

- **Desarrollo:** Vite (5173) sirve el frontend y reenvía `/api` a Express (3000).
- **Producción (Render):** `vite build` genera `client/dist`; Express sirve los estáticos y atiende `/api`, escucha en `0.0.0.0:$PORT`.
- **PostgreSQL es la única fuente de datos.** No hay datos simulados ni archivos locales para cursos o progreso (el contenido vive en `content/` solo como *origen del seed*).

## Requisitos

Node.js ≥ 20 (recomendado 22), npm, PostgreSQL ≥ 14.

## Instalación y ejecución local

```bash
npm install
cp .env.example .env              # completá DATABASE_URL y ADMIN_API_KEY
createdb seed                      # o crea la base con tu herramienta preferida
npm run db:generate                # genera el cliente Prisma
npm run db:deploy                  # aplica las migraciones
npm run db:seed                    # carga 5 categorías, 20 cursos, 80 adaptaciones, curiosidades
npm run dev                        # API en :3000 y web en http://localhost:5173
```

### Variables de entorno

Ver `.env.example`. Obligatoria: `DATABASE_URL`. Importantes: `ADMIN_API_KEY` (≥ 16 caracteres; sin ella `/api/admin` queda deshabilitado), `ALLOWED_ORIGINS` (CORS), `RATE_LIMIT_MAX`, `CONTACT_EMAIL|PHONE|SOCIAL` (pie de página; si están vacías se muestran como «pendiente de configurar»).

### Migraciones y seed

- Las migraciones están en `prisma/migrations/*/migration.sql`. Para crear nuevas: editá `schema.prisma` y ejecutá `npm run db:migrate`.
- `npm run db:seed` **solo siembra si la base está vacía**, así los redeploys no pisan ediciones hechas por la API de administración. Para reescribir todo el contenido desde `content/`: `SEED_FORCE=true npm run db:seed`.

## Pruebas, lint y compilación

```bash
npm test          # API (Supertest + PostgreSQL real) y frontend (jsdom)
npm run lint
npm run build     # prisma generate + vite build
npm start         # producción local (NODE_ENV=production sirve client/dist)
```

Las pruebas de API usan la base `seed_test` (o `TEST_DATABASE_URL`, que **debe terminar en `_test`**): en cada ejecución se reinicia el esquema, se aplican las migraciones y se carga el seed completo. El usuario de PostgreSQL necesita permiso `CREATEDB` la primera vez.

## Despliegue en Render

1. Subí el repositorio a GitHub/GitLab.
2. En Render: **New → Blueprint** y elegí el repositorio (usa `render.yaml`).
3. Cuando lo pida, completá `ADMIN_API_KEY` (generala con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) y, si querés, los datos de contacto.
4. Render ejecuta `npm run render:build`, luego `npm run render:start` (migraciones → seed si la base está vacía → servidor) y consulta `/api/health`.

> ⚠️ **Base gratuita:** las bases PostgreSQL del plan gratuito de Render caducan a los 30 días. Para persistencia real en producción cambiá `plan` de `seed-db` a un plan de pago en `render.yaml`.

## Administración de contenidos

Los endpoints `/api/admin/*` requieren la cabecera `x-admin-key: <ADMIN_API_KEY>`. La clave vive solo en variables de entorno del servidor; el frontend no la conoce y no existe ningún panel público. Ejemplo:

```bash
curl -H "x-admin-key: $ADMIN_API_KEY" https://tu-app.onrender.com/api/admin/courses
curl -X PATCH -H "x-admin-key: $ADMIN_API_KEY" -H 'content-type: application/json' \
  -d '{"url":"https://…","verified":true}' https://tu-app.onrender.com/api/admin/resources/12
```

Desactivar (`DELETE`) hace un borrado lógico (`active=false`). Los recursos externos vienen **sin URL y sin verificar**; para publicar uno, verificá el enlace y editá el recurso con `url` y `verified: true`.

## API REST

Respuestas `{ "data": … }`; errores `{ "error": { "code", "message", "details?" } }`.

| Método y ruta | Descripción |
| --- | --- |
| `GET /api/health` | Estado del servicio y de la base de datos |
| `GET /api/site` | Contacto configurable |
| `GET /api/categories`, `/api/categories/:slug` | Categorías (con cursos) |
| `GET /api/courses?category=&ageGroup=` | Cursos filtrables; con `ageGroup` incluye el resumen adaptado |
| `GET /api/courses/:slug?ageGroup=` | Curso con 9 diapositivas y recursos de esa edad |
| `GET /api/courses/:courseId/activities?ageGroup=` | Actividades (sin respuestas ni retroalimentación) |
| `POST /api/activities/complete` | `{activityId, answer}` → valida en servidor y devuelve retroalimentación |
| `GET /api/facts/random[?category=]` | Curiosidad aleatoria desde PostgreSQL |
| `GET /api/progress/:sessionId` | Progreso anónimo |
| `POST /api/progress` | `{sessionId, courseId, slidePosition}` (en orden, sin saltos) |
| `PATCH /api/progress` | `{sessionId, courseId, action: "complete" \| "reset"}`; `complete` exige las 9 diapositivas |
| `DELETE /api/progress/:sessionId` | Elimina todo el progreso anónimo |
| `/api/admin/{categories,courses,resources,facts}` | Listar, crear, editar (`PATCH`) y desactivar (`DELETE`) |
| `/api/admin/adaptations` (+ `PUT /:id/slides`, `PUT /:id/activities`) | Adaptaciones, diapositivas y actividades |

`ageGroup`: `semillitas` (6–8), `exploradores` (9–11), `creadores` (12–17), `transformadores` (18+).

## Seguridad y privacidad

Validación Zod de toda entrada; consultas Prisma parametrizadas; Helmet con CSP estricta; CORS limitado a `ALLOWED_ORIGINS`; rate limiting general, de escritura y de administración; comparación de clave en tiempo constante; errores centralizados sin detalles internos; límite de 100 kB por cuerpo. No se guardan nombres, correos, teléfonos, fechas de nacimiento, fotos ni respuestas de actividades.

## Calidad del contenido

El contenido es educativo, preventivo y **no sustituye** asesoría legal, financiera ni de salud. Los datos legales/institucionales usados (Ley 8839, Convención sobre los Derechos del Niño de 1989, Declaración Universal de 1948, ODS/Agenda 2030, línea 1147 del PANI, 911, Ley 7600, TSE) deben pasar por revisión pedagógica y editorial antes de publicarse. Ningún enlace externo se inventó: los recursos están marcados como **pendientes de revisión**.
