# Informe de seguridad: API (`packages/api`)

- **Alcance:** solo `packages/api` (Express 5 + SQLite + JWT). No se han revisado los frontends.
- **Marco:** OWASP Top 10 (2021).
- **Método:** revisión manual del código fuente (solo lectura) y `npm audit --workspace=packages/api`.
- **Fecha:** 2026-12-01

## Resumen ejecutivo

La API tiene **dos problemas críticos** que, juntos, permiten tomar el control total de la aplicación:

1. **Secreto JWT hardcodeado.** Si no se define `JWT_SECRET`, se usa un secreto fijo escrito en el código. Además, `dotenv` está en las dependencias pero nunca se importa, así que un fichero `.env` no tendría efecto. Cualquiera que lea el repositorio puede firmar un token con `role: "admin"`.
2. **Los endpoints de pedidos (`/api/v1/orders`) no comprueban rol ni restaurante.** El registro público crea usuarios `cliente`, y con esa cuenta se pueden leer los pedidos activos de cualquier restaurante, leer cualquier pedido por id y cambiar el estado de cualquier línea de pedido.

Además:

- **No hay aislamiento entre restaurantes (multi-tenant)** en platos e ingredientes.
- **Un pedido con una `quantity` enorme puede tumbar el proceso** (denegación de servicio).
- **Las credenciales de seed son débiles** (la contraseña es igual al email, también la del admin).
- **La base de datos `resttek.db` está versionada en git.**
- **Hay dependencias vulnerables** (body-parser, qs, sqlite3→tar).
- **Faltan rate limiting, cabeceras de seguridad y logging.**

**Puntos positivos:**

- Todas las consultas SQL usan parámetros (`?`). No se ha encontrado inyección SQL.
- Las contraseñas se guardan con bcrypt.
- El registro público fuerza el rol `cliente`.
- Las respuestas de empleados no devuelven `password_hash`.
- No hay peticiones salientes desde el servidor, así que no hay superficie SSRF (A10).

### Hallazgos por severidad

| Severidad | Nº |
|---|---|
| Crítica | 2 |
| Alta | 4 |
| Media | 5 |
| Baja | 5 |
| **Total** | **16** |

## Tabla de hallazgos (ordenada por severidad)

| ID | Severidad | OWASP | Título | Ubicación principal |
|---|---|---|---|---|
| SEC-01 | Crítica | A02 / A07 | Secreto JWT hardcodeado y `dotenv` no cargado | `src/contexts/shared/infrastructure/http/middlewares.ts:4`, `src/contexts/employee/infrastructure/BcryptAuthService.ts:5` |
| SEC-02 | Crítica | A01 | Endpoints de pedidos sin autorización por rol ni restaurante | `src/routes/order.routes.ts:14-18`, `src/controllers/order.controller.ts:28-85` |
| SEC-03 | Alta | A01 | IDOR entre restaurantes en platos e ingredientes | `src/routes/dish.routes.ts:14-18`, `src/routes/ingredient.routes.ts:14-18`, controladores y servicios |
| SEC-04 | Alta | A04 | DoS por `quantity` sin límite al crear pedidos | `src/services/order.service.ts:27-37` |
| SEC-05 | Alta | A07 | Credenciales de seed predecibles (contraseña = email, incluido el admin) | `src/scripts/seed.ts:22,51,206-216` |
| SEC-06 | Alta | A06 | Dependencias con vulnerabilidades conocidas | `packages/api/package.json:12-17`, `package-lock.json` |
| SEC-07 | Media | A02 / A05 | Base de datos `resttek.db` (hashes y datos personales) versionada en git | `packages/api/resttek.db` |
| SEC-08 | Media | A07 | Sin rate limiting ni política de contraseñas en login y registro | `src/contexts/employee/infrastructure/http/auth.routes.ts:6-7`, `RegisterClientUseCase.ts:38` |
| SEC-09 | Media | A05 | CORS abierto a cualquier origen y sin cabeceras de seguridad | `src/app.ts:80-81` |
| SEC-10 | Media | A09 | No se registran errores ni eventos de seguridad | `src/contexts/shared/infrastructure/http/errorHandler.ts:15-33`, `src/controllers/order.controller.ts` |
| SEC-11 | Media | A01 / A04 | Los endpoints públicos exponen datos personales de los propietarios | `src/controllers/restaurant.controller.ts:54-61,80-93`, `src/routes/restaurant.public.routes.ts:13-14` |
| SEC-12 | Baja | A05 | Los mensajes de error internos se devuelven al cliente | `src/controllers/order.controller.ts:20-21` |
| SEC-13 | Baja | A07 | Enumeración de usuarios (por mensaje en el registro y por tiempo en el login) | `src/contexts/employee/application/RegisterClientUseCase.ts:33-36`, `LoginUseCase.ts:29-38` |
| SEC-14 | Baja | A02 / A07 | Configuración JWT mejorable (sin lista de algoritmos, issuer ni audience; sin revocación) | `middlewares.ts:25`, `BcryptAuthService.ts:18` |
| SEC-15 | Baja | A03 / A04 | Falta validar el tipo y formato de las entradas (`logoUrl`, `price`, `items`, etc.) | `src/services/restaurant.service.ts:131`, `src/services/dish.service.ts:103`, `src/controllers/order.controller.ts:9` |
| SEC-16 | Baja | A08 | Escrituras de varios pasos sin transacción (pueden quedar datos inconsistentes) | `src/repositories/order.repository.ts:44-56`, `src/repositories/dish.repository.ts:56-77` |

Todas las rutas son relativas a `packages/api/`.

---

## Detalle de hallazgos

### SEC-01: Secreto JWT hardcodeado y `dotenv` no cargado

- **Categoría:** A02 Cryptographic Failures / A07 Identification and Authentication Failures
- **Severidad:** Crítica
- **Ubicación:**
  - `src/contexts/shared/infrastructure/http/middlewares.ts:4`
  - `src/contexts/employee/infrastructure/BcryptAuthService.ts:5`
- **Descripción:**
  - `JWT_SECRET` se lee como `process.env.JWT_SECRET || '<valor literal>'`. El valor literal no se copia en este informe.
  - `dotenv` está en `package.json`, pero ningún fichero de `src/` lo importa. Por eso un `.env` no se cargaría, y en la práctica la API arranca casi siempre con el secreto por defecto.
  - El secreto está duplicado en dos ficheros.
- **Impacto:**
  - Cualquiera con acceso al repositorio puede firmar un JWT con `{ role: 'admin' }` y saltarse toda la autorización.
  - Con ese token podría crear administradores (`POST /api/v1/employees`), modificar restaurantes, borrar platos, etc.
  - Es un compromiso total de la aplicación.
- **Recomendación:**
  - Quitar el valor por defecto.
  - Hacer que el arranque falle si `JWT_SECRET` no existe o es corto (por ejemplo, menos de 32 bytes aleatorios).
  - Centralizar la configuración en un único módulo (por ejemplo, `src/config/env.ts`) que importe `dotenv/config`.
  - Rotar el secreto en todos los entornos.

### SEC-02: Endpoints de pedidos sin autorización por rol ni restaurante

- **Categoría:** A01 Broken Access Control
- **Severidad:** Crítica
- **Ubicación:**
  - `src/routes/order.routes.ts:14-18`: solo usa `authenticate`, nunca `authorize`.
  - `src/controllers/order.controller.ts:28-41`: `getActiveOrders`.
  - `src/controllers/order.controller.ts:57-68`: `getById`.
  - `src/controllers/order.controller.ts:70-85`: `updateItemStatus`.
- **Descripción:**
  - Cualquier usuario autenticado puede usar estos endpoints. Eso incluye un `cliente` creado con el registro público `POST /api/v1/auth/register`.
  - `GET /orders/active?restaurantId=X` devuelve los pedidos activos de cualquier restaurante.
  - `GET /orders/:id` devuelve cualquier pedido, con su `clientId`, sin comprobar que sea del usuario.
  - `PATCH /orders/:orderId/items/:itemId/status` permite cambiar el estado de cualquier línea, en cualquier restaurante.
- **Impacto:**
  - Cualquier persona en Internet puede leer los pedidos de todos los restaurantes (fuga de información).
  - También puede sabotear la operativa de cocina y sala, por ejemplo marcando pedidos como "entregado" para que desaparezcan de las pantallas.
- **Recomendación:**
  - Añadir `authorize(['admin','manager','camarero','cocinero'])` a `/active` y a `PATCH .../status`.
  - Comprobar que `req.user.restaurantId === order.restaurantId` (o `=== query.restaurantId`), salvo para `admin`.
  - En `GET /:id`, permitir el acceso solo si `order.clientId === req.user.id` o si el usuario es personal de ese restaurante.
  - Añadir tests de autorización negativos.

### SEC-03: IDOR entre restaurantes en platos e ingredientes

- **Categoría:** A01 Broken Access Control
- **Severidad:** Alta
- **Ubicación:**
  - `src/routes/dish.routes.ts:14-18`
  - `src/routes/ingredient.routes.ts:14-18`
  - `src/controllers/dish.controller.ts:9-70`
  - `src/controllers/ingredient.controller.ts:9-64`
  - `src/services/dish.service.ts:48-82`
  - `src/services/ingredient.service.ts:39-69`
- **Descripción:**
  - `authorize` solo valida el rol. Nunca compara `req.user.restaurantId` con `:restaurantId`.
  - Además, `getById`, `update` y `delete` buscan solo por `:id` e ignoran el `:restaurantId` de la URL.
  - Ejemplos con el seed: el `manager` de `rest-1` puede crear, editar o borrar platos de `rest-2`, y un `cocinero` puede leer el inventario de otros restaurantes.
  - Al crear o editar un plato también se pueden asociar ingredientes de otro restaurante (`dish.model.ts:33-40` no lo valida).
- **Impacto:**
  - Se rompe el aislamiento entre restaurantes.
  - Se pueden modificar o borrar cartas y precios ajenos, y filtrar inventario.
- **Recomendación:**
  - Crear un middleware `requireSameRestaurant` que compare `req.params.restaurantId` con `req.user.restaurantId` (excepto `admin`).
  - En los servicios, filtrar siempre por `id AND restaurant_id`.
  - Validar que los `ingredientId` pertenecen al mismo restaurante.

### SEC-04: DoS por `quantity` sin límite al crear pedidos

- **Categoría:** A04 Insecure Design
- **Severidad:** Alta
- **Ubicación:**
  - `src/services/order.service.ts:27-37`
  - `src/controllers/order.controller.ts:9-17`
- **Descripción:**
  - Por cada ítem se ejecuta `for (let i = 0; i < item.quantity; i++) items.push(...)`, con `quantity` tal cual llega del cliente y sin límite.
  - Después se hace un `INSERT` por cada elemento, uno detrás de otro.
  - Tampoco se valida que `items` sea un array, ni que `quantity` sea un entero positivo, ni el número de ítems.
- **Impacto:**
  - Un `cliente` registrado puede enviar `quantity: 100000000` y agotar memoria y CPU, o bloquear SQLite durante minutos.
  - Así puede tumbar la API para todos los restaurantes.
- **Recomendación:**
  - Validar el body con un esquema (zod, joi, etc.): `items` como array de 1 a N elementos, y `quantity` entero entre 1 y un máximo razonable (por ejemplo, 50).
  - Insertar los pedidos en una transacción o por lotes.
  - Añadir rate limiting en `POST /orders`.

### SEC-05: Credenciales de seed predecibles

- **Categoría:** A07 Identification and Authentication Failures
- **Severidad:** Alta
- **Ubicación:** `src/scripts/seed.ts`
  - Línea 22: contraseña del admin.
  - Línea 51: contraseñas de los demás usuarios.
  - Líneas 27, 56 y 206-216: se imprimen las credenciales por consola.
- **Descripción:**
  - Todas las cuentas sembradas, incluido el `admin`, tienen como contraseña su propio email.
  - Las credenciales se muestran en los logs.
  - No hay ninguna protección que impida ejecutar el seed fuera de desarrollo.
- **Impacto:**
  - Si el seed llega a un entorno accesible, cualquiera entra como admin en el primer intento.
  - Esto se combina con la falta de rate limiting (SEC-08).
- **Recomendación:**
  - Generar contraseñas aleatorias, o leerlas de variables de entorno.
  - Bloquear el seed si `NODE_ENV === 'production'`.
  - No imprimir contraseñas.
  - Obligar a cambiar la contraseña en el primer login.

### SEC-06: Dependencias con vulnerabilidades conocidas

- **Categoría:** A06 Vulnerable and Outdated Components
- **Severidad:** Alta
- **Ubicación:** `packages/api/package.json:12-17` y `package-lock.json` de la raíz.
- **Descripción:** `npm audit --workspace=packages/api --omit=dev` encuentra **12 vulnerabilidades** (2 críticas, 7 altas, 1 moderada, 2 bajas). Si se incluyen las de desarrollo, son 22. Las relevantes:

  | Paquete | Versión instalada | Severidad | Ruta / relevancia |
  |---|---|---|---|
  | `body-parser` | 2.2.2 | Alta | Transitiva vía express. DoS en tiempo de ejecución. Afecta directamente a `express.json()`. |
  | `qs` | 6.15.0 | Moderada | Transitiva vía express. DoS y bypass de `arrayLimit` en el parseo de la query string. |
  | `proxy-addr` | — | Crítica | Transitiva vía express. Suplantación de IP solo si se usa `trust proxy`, que hoy no está configurado. Impacto real bajo. |
  | `sqlite3` | 5.1.7 | Alta (directa) | Arrastra `tar` (crítica, path traversal), `node-gyp`, `cacache`, `make-fetch-happen`, `http-proxy-agent` y `@tootallnate/once`. Afecta sobre todo a la instalación y compilación nativa, no al runtime. La corrección exige `sqlite3@6.0.1`, que es un cambio mayor. |
  | `brace-expansion`, `ip-address` | — | Alta | Transitivas. Impacto en runtime limitado. |

- **Impacto:**
  - DoS remoto mediante el parseo del body o de la query.
  - Riesgo en la cadena de suministro durante la instalación.
- **Recomendación:**
  - Ejecutar `npm audit fix` para actualizar express, body-parser, qs y proxy-addr dentro del mismo rango.
  - Planificar la migración a `sqlite3@6`, o evaluar `better-sqlite3`.
  - Añadir `npm audit --omit=dev --audit-level=high` y Dependabot/Renovate al CI.

### SEC-07: Base de datos versionada en git

- **Categoría:** A02 Cryptographic Failures / A05 Security Misconfiguration
- **Severidad:** Media
- **Ubicación:** `packages/api/resttek.db`. Está versionada desde el commit inicial `ff8ea54`, y el `.gitignore` de la raíz no excluye `*.db`.
- **Descripción:**
  - El fichero SQLite contiene datos personales de empleados (nombre, email) y hashes bcrypt de sus contraseñas.
  - Ver SEC-05: como las contraseñas son predecibles y el coste es 10, los hashes se rompen de inmediato.
- **Impacto:**
  - Fuga de credenciales y datos personales a cualquiera con acceso al repositorio, que ya está en GitHub.
- **Recomendación:**
  - Hacer `git rm --cached packages/api/resttek.db` y añadir `*.db` al `.gitignore`.
  - Si hubo datos reales, purgar el historial (git filter-repo).
  - Rotar las credenciales afectadas.
  - Valorar subir el coste de bcrypt a 12.

### SEC-08: Sin rate limiting ni política de contraseñas

- **Categoría:** A07 Identification and Authentication Failures
- **Severidad:** Media
- **Ubicación:**
  - `src/contexts/employee/infrastructure/http/auth.routes.ts:6-7`
  - `src/contexts/employee/application/RegisterClientUseCase.ts:38`
  - `src/contexts/employee/application/CreateEmployeeUseCase.ts:28`
- **Descripción:**
  - `/auth/login` y `/auth/register` no limitan los intentos y no bloquean cuentas.
  - No se valida la contraseña: se acepta la cadena vacía, y si falta `password`, bcrypt lanza un error y se devuelve un 500.
- **Impacto:**
  - Permite fuerza bruta y credential stuffing contra las cuentas, y la creación masiva de cuentas `cliente`.
  - Esas cuentas sirven después para explotar SEC-02 y SEC-04.
- **Recomendación:**
  - Añadir `express-rate-limit` (o similar) por IP y por email en login y registro.
  - Exigir contraseñas de al menos 8-12 caracteres en registro y alta de empleados.
  - Validar que `email` y `password` sean strings.

### SEC-09: CORS abierto y sin cabeceras de seguridad

- **Categoría:** A05 Security Misconfiguration
- **Severidad:** Media
- **Ubicación:** `src/app.ts:80-81`
- **Descripción:**
  - `app.use(cors())` acepta cualquier origen.
  - No se usa `helmet`, no se desactiva `x-powered-by` y no se fija explícitamente un límite al body.
- **Impacto:**
  - Cualquier web puede llamar a la API desde el navegador. Hoy el riesgo es limitado porque se usa un Bearer token y no cookies, pero quedaría expuesta si se cambia el mecanismo de sesión.
  - Además, la API revela que usa Express.
- **Recomendación:**
  - Limitar `origin` a una lista blanca de los frontends, configurable por entorno.
  - Añadir `helmet()` y `app.disable('x-powered-by')`.
  - Fijar `express.json({ limit: '100kb' })` de forma explícita.

### SEC-10: No se registran errores ni eventos de seguridad

- **Categoría:** A09 Security Logging and Monitoring Failures
- **Severidad:** Media
- **Ubicación:**
  - `src/contexts/shared/infrastructure/http/errorHandler.ts:15-33`
  - `src/controllers/order.controller.ts:20-24,38-40,52-54,64-66,81-83`
  - `src/contexts/shared/infrastructure/http/middlewares.ts:28-30,35-37`
- **Descripción:**
  - El manejador de errores responde 500 sin registrar el error.
  - Los fallos de login, los tokens inválidos y los 403 tampoco se registran.
  - No hay logging estructurado ni correlación de peticiones.
- **Impacto:**
  - No se pueden detectar ataques (fuerza bruta, IDOR, tokens falsificados) ni investigar incidentes.
- **Recomendación:**
  - Añadir un logger estructurado (pino o winston) con un id de petición.
  - Registrar los 401/403, los logins fallidos y correctos, y los errores 500 con su stack (sin datos sensibles).
  - Enviar los logs a un sistema centralizado con alertas.

### SEC-11: Los endpoints públicos exponen datos personales de los propietarios

- **Categoría:** A01 Broken Access Control / A04 Insecure Design (exposición excesiva de datos)
- **Severidad:** Media
- **Ubicación:**
  - `src/routes/restaurant.public.routes.ts:13-14`
  - `src/controllers/restaurant.controller.ts:54-61,80-93`
- **Descripción:**
  - `GET /api/v1/public/restaurants` y `/:id` no requieren autenticación.
  - Usan el mismo `toJSON` que la parte privada, así que devuelven `ownerFirstName`, `ownerLastName`, `email`, `phone` y las fechas internas.
- **Impacto:**
  - Cualquiera puede extraer en bloque los datos personales de los propietarios (relevante para el RGPD).
- **Recomendación:**
  - Crear un DTO público con solo los campos necesarios: id, nombre, dirección y logo.

### SEC-12: Los mensajes de error internos se devuelven al cliente

- **Categoría:** A05 Security Misconfiguration
- **Severidad:** Baja
- **Ubicación:** `src/controllers/order.controller.ts:20-21`
- **Descripción:**
  - Cualquier `Error` se devuelve tal cual con `{ error: error.message }`.
  - Eso incluye errores de SQLite (por ejemplo, `SQLITE_CONSTRAINT: FOREIGN KEY constraint failed`) y `TypeError` de JavaScript.
- **Impacto:**
  - Revela detalles internos (motor de base de datos, estructura del código) que ayudan a un atacante.
- **Recomendación:**
  - Usar `next(error)` y el `errorHandler` común.
  - Devolver al cliente solo los mensajes de `AppError`.

### SEC-13: Enumeración de usuarios

- **Categoría:** A07 Identification and Authentication Failures
- **Severidad:** Baja
- **Ubicación:**
  - `src/contexts/employee/application/RegisterClientUseCase.ts:33-36`
  - `src/contexts/employee/application/LoginUseCase.ts:29-38`
- **Descripción:**
  - El registro responde "Email is already in use".
  - En el login, si el email no existe no se ejecuta `bcrypt.compare`, así que la respuesta es medible y más rápida.
- **Impacto:**
  - Un atacante puede descubrir qué emails de empleados y clientes existen, para usarlos después en fuerza bruta o phishing.
- **Recomendación:**
  - En el login, ejecutar siempre un `compare` contra un hash ficticio.
  - En el registro, dar una respuesta genérica, o confirmar por email.
  - Aplicar rate limiting (SEC-08).

### SEC-14: Configuración JWT mejorable

- **Categoría:** A02 / A07
- **Severidad:** Baja
- **Ubicación:**
  - `src/contexts/shared/infrastructure/http/middlewares.ts:25`
  - `src/contexts/employee/infrastructure/BcryptAuthService.ts:18`
- **Descripción:**
  - `jwt.verify` se llama sin `algorithms`, `issuer` ni `audience`.
  - El token dura 8 h y no se puede revocar.
  - El rol y el `restaurantId` van en el token y no se vuelven a comprobar en la base de datos, así que un cambio de rol o una baja no surten efecto hasta que el token expira.
  - `req.user` tiene tipo `any`.
- **Impacto:**
  - Ventana de 8 h de acceso tras una baja o un cambio de rol.
  - Menos defensa en profundidad.
- **Recomendación:**
  - Usar `jwt.verify(token, secret, { algorithms: ['HS256'], issuer, audience })`.
  - Usar tokens de vida corta más refresh token, o comprobar el estado del usuario.
  - Tipar el payload.

### SEC-15: Falta validar el tipo y formato de las entradas

- **Categoría:** A03 Injection / A04 Insecure Design
- **Severidad:** Baja
- **Ubicación:**
  - `src/services/restaurant.service.ts:131`: `logoUrl` sin validar.
  - `src/services/dish.service.ts:103`: `price` solo se compara con `<= 0`, sin comprobar el tipo.
  - `src/controllers/order.controller.ts:9`: `items` y `tableId` sin validar.
  - `src/contexts/employee/infrastructure/http/AuthController.ts:13-16`
- **Descripción:**
  - No hay validación de esquema.
  - `logoUrl` acepta cualquier esquema, incluido `javascript:`.
  - `price` acepta strings (`"abc" <= 0` es `false`).
  - Los campos pueden llegar como objetos o arrays.
  - No hay inyección SQL, porque las consultas están parametrizadas.
- **Impacto:**
  - Datos corruptos en la base de datos.
  - Posible XSS almacenado en los frontends si `logoUrl` o `notes` se pintan sin sanear (Angular sanea por defecto, pero no es una garantía).
  - Errores 500.
- **Recomendación:**
  - Añadir un middleware de validación con un esquema (zod) por endpoint.
  - Aceptar en `logoUrl` solo `https://`.
  - Limitar la longitud de los strings, incluido `notes`.

### SEC-16: Escrituras de varios pasos sin transacción

- **Categoría:** A08 Software and Data Integrity Failures
- **Severidad:** Baja
- **Ubicación:**
  - `src/repositories/order.repository.ts:44-56`
  - `src/repositories/dish.repository.ts:56-77`
- **Descripción:**
  - El pedido se inserta y después sus líneas, una a una, sin `BEGIN/COMMIT`.
  - Si una línea falla (por ejemplo, un `dishId` inexistente choca con la FK), queda un pedido a medias.
  - En los platos se borran los ingredientes y se vuelven a insertar sin transacción.
- **Impacto:**
  - Datos inconsistentes, que un atacante puede provocar a propósito.
- **Recomendación:**
  - Envolver estas operaciones en transacciones.
  - Validar los `dishId` contra el restaurante antes de insertar.

---

## Categorías sin hallazgos relevantes

- **A03 (inyección SQL):** todas las consultas usan placeholders. No hay concatenación de entrada del usuario en el SQL.
- **A10 (SSRF):** la API no hace peticiones HTTP salientes. `logoUrl` solo se guarda, nunca se descarga desde el servidor.

## Prioridad de corrección sugerida

1. SEC-01 y SEC-02 (inmediato).
2. SEC-03, SEC-04, SEC-05 y SEC-07.
3. SEC-06 (`npm audit fix`) y SEC-08.
4. Resto.
