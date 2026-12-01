# Informe de accesibilidad WCAG 2.1/2.2 AA — packages/web-admin

Fecha: 2026-12-01. Alcance: solo `packages/web-admin` (Angular, plantillas, TS y CSS). Auditoría estática de solo lectura (sin ejecutar la app ni lectores de pantalla). Los ratios de contraste se han calculado con la fórmula WCAG a partir de los valores CSS.

Fuera de alcance: la pantalla de login (`LoginComponent`) y los interceptores viven en `packages/web-shared`; deben auditarse aparte (la ruta `/login` forma parte de la app).

## 1. Resumen ejecutivo

La app tiene una base parcial buena: `lang="es"`, enlace "saltar al contenido", foco visible global y el formulario de platos (`dish-form`) ya está bien trabajado (etiquetas, resumen de errores, `aria-invalid`/`aria-describedby`, región `aria-live`). Sin embargo, el resto de la aplicación no cumple AA. Se han detectado **22 hallazgos: 7 de severidad alta, 7 media y 8 baja**.

Problemas principales:
- Todas las páginas comparten el mismo `<title>` "RestTek" (2.4.2).
- Botones e iconos de acción sin nombre accesible (logout, editar, eliminar, volver) y un interruptor "Disponible" sin nombre, rol ni estado (4.1.2).
- Formularios de restaurante, ingrediente y empleado sin indicación de obligatorios, sin mensajes de error propios ni asociación a los campos (3.3.1, 3.3.2).
- Contraste insuficiente: `--text-muted` (#5c6378) da 2,45 a 3,23:1 sobre los fondos (necesita 4,5:1) y los bordes de los inputs dan 1,19:1 (necesita 3:1).
- Sin diseño adaptable: sidebar fija de 260 px y cero `@media`, no hay reflow a 320 px (1.4.10).

## 2. Tabla de hallazgos (ordenada por severidad)

| ID | Sev. | WCAG | Nivel | Fichero:línea | Resumen |
|----|------|------|-------|---------------|---------|
| H-01 | Alta | 2.4.2 Título de página | A | src/index.html:8; src/app/app.routes.ts:5-50 | Mismo título en todas las rutas |
| H-02 | Alta | 4.1.2 Nombre, función, valor / 1.1.1 / 2.5.3 | A | shell.component.html:485; dish-list.component.html:51-56; ingredient-list.component.html:42-47; restaurant-form.component.html:4; ingredient-form.component.html:4; employee-form.component.html:4 | Botones/enlaces solo-icono sin nombre |
| H-03 | Alta | 4.1.2 Nombre, función, valor | A | dish-list.component.html:45-47 | Interruptor "Disponible" sin nombre, rol ni estado |
| H-04 | Alta | 3.3.1 Identificación de errores / 3.3.2 Etiquetas o instrucciones / 1.3.1 | A | restaurant-form.component.html:15-63; ingredient-form.component.html:15-47; employee-form.component.html:15-58 | Formularios sin obligatorios visibles, sin errores propios ni `aria-invalid` |
| H-05 | Alta | 1.4.3 Contraste mínimo | AA | styles.css:27, 156, 196, 229; shell.component.css:80, 148, 206; dish-list.component.css:18; dashboard.component.css:75, 109 | `--text-muted` no llega a 4,5:1 |
| H-06 | Alta | 1.4.11 Contraste no textual | AA | styles.css:22, 140-147; dish-list.component.css:27-58 | Bordes de campos y toggle por debajo de 3:1 |
| H-07 | Alta | 1.4.10 Reflow | AA | shell.component.css:1-14, 223-227; form-grid en *-form.component.css | Sin media queries; sidebar fija 260 px |
| H-08 | Media | 4.1.3 Mensajes de estado | AA | styles.css:236, 245-260; shell.component.html:462-467; todas las listas y 5 formularios | Errores y "cargando" no se anuncian |
| H-09 | Media | 2.4.3 Orden del foco / 2.4.1 / 4.1.3 | A/AA | shell.component.ts:515-518; app.routes.ts | Sin gestión del foco ni anuncio al cambiar de ruta |
| H-10 | Media | 1.3.1 Información y relaciones / 2.4.1 | A | shell.component.html:412, 418; not-found.component.ts:11-15; dashboard.component.html:8 | Landmarks sin nombre, 404 sin `main`, saltos de encabezado |
| H-11 | Media | 4.1.2 Nombre, función, valor | A | shell.component.html:430-434, 420, 437-456 | Botón acordeón sin `aria-expanded`; enlace activo sin `aria-current` |
| H-12 | Media | 1.3.1 Información y relaciones | A | dish-list.component.html:22-30 y análogas | Tablas sin `scope`/caption y con `<th>` vacío |
| H-13 | Media | 1.4.1 Uso del color / 1.4.3 | A/AA | ingredient-list.component.css:197-200; ingredient-list.component.html:35 | Stock cero solo en rojo; rojo 4,41:1 |
| H-14 | Media | 1.4.3 Contraste mínimo | AA | styles.css:236-243 | `.alert-error` rojo #ef4444 sobre su fondo = 4,48:1 |
| H-15 | Baja | 3.3.4 Prevención de errores / 4.1.3 | AA | dish-list.component.ts:34, 38, 51; ingredient-list.component.ts:34, 38 | `confirm()`/`alert()` nativos |
| H-16 | Baja | 1.3.5 Identificar el propósito de la entrada | AA | employee-form.component.html:34; restaurant-form.component.html:24, 34 | Faltan `autocomplete`/`type="tel"` |
| H-17 | Baja | 2.5.8 Tamaño del objetivo (mínimo) (2.2) | AA | dish-list.component.css:28-29; dish-form.component.css:71-78 | Toggle de 22 px de alto; botón quitar chip ~16 px |
| H-18 | Baja | 1.1.1 Contenido no textual | A | shell.component.html:414 | `alt="RestTek"` redundante junto al texto |
| H-19 | Baja | 1.3.1 | A | shell.component.html:479 | Avatar con inicial leída como contenido |
| H-20 | Baja | 2.4.1 / 4.1.2 (robustez) | A | dish-form.component.html:20 | `href="#campo"` con `<base href="/">` |
| H-21 | Baja | 3.3.1 / 1.3.1 | A | dish-form.component.html:97-118 | Error de cantidad asociado al select, no al input de cantidad |
| H-22 | Baja | (2.3.3, AAA; buena práctica) | AAA | styles.css:245-273; shell.component.css:111, 153-162; dashboard.component.css:94-98 | Sin `prefers-reduced-motion` |

## 3. Detalle de hallazgos

### Severidad alta

**H-01 — 2.4.2 Título de página (A).** `index.html:8` define `<title>RestTek</title>` y `app.routes.ts` no declara ninguna propiedad `title` en ninguna ruta, así que todas las vistas (login, dashboard, platos, formularios, 404) tienen el mismo título. Recomendación: añadir `title` a cada ruta (p. ej. "Platos — RestTek", "Nuevo plato — RestTek"); para rutas dinámicas usar un `TitleStrategy` o `resolve` con el nombre del restaurante.

**H-02 — 4.1.2 / 1.1.1 / 2.5.3 Nombre accesible (A).** Elementos cuyo único contenido es un `<lucide-icon>` sin texto ni `aria-label`:
- `shell.component.html:485` botón de cerrar sesión.
- `dish-list.component.html:51-56` editar y eliminar (nombre del plato ausente).
- `ingredient-list.component.html:42-47` editar y eliminar.
- Enlaces "volver": `restaurant-form.component.html:4`, `ingredient-form.component.html:4`, `employee-form.component.html:4` (`dish-form` ya lo resuelve con `aria-label` y `aria-hidden` en el icono, líneas 4-5).
Además ningún `<lucide-icon>` de la app lleva `aria-hidden="true"` (excepto en dish-form); no se ha verificado el valor por defecto de lucide-angular, por lo que conviene forzarlo. Recomendación: `aria-label` descriptivo ("Eliminar plato {{ d.name }}", "Cerrar sesión") y `aria-hidden="true"` en los iconos decorativos, o texto `.sr-only`.

**H-03 — 4.1.2 Interruptor de disponibilidad (A).** `dish-list.component.html:45-47`: `<button class="toggle-btn">` solo contiene un `<span>` visual. No tiene nombre, ni `role="switch"`/`aria-pressed`, ni `aria-checked`; el estado solo se ve por color. Recomendación: `role="switch"`, `[attr.aria-checked]="d.available"`, `[attr.aria-label]="'Disponible: ' + d.name"`, y anunciar el resultado en una región `aria-live`.

**H-04 — 3.3.1 / 3.3.2 / 1.3.1 Formularios (A).** Los formularios de restaurante, ingrediente y empleado:
- Usan `required` sin `novalidate`, de modo que se depende de las burbujas nativas del navegador (inconsistentes, no vinculadas a nuestra UI).
- No indican visualmente qué campos son obligatorios (el asterisco y la nota solo existen en `dish-form`).
- No hay mensajes de error por campo, ni `aria-invalid`, ni `aria-describedby`, ni resumen de errores.
- Los mensajes de error de servidor (`.alert-error`) no tienen `role="alert"` (ver H-08).
Recomendación: replicar el patrón de `dish-form` (validación propia, `novalidate`, resumen de errores con foco, `aria-invalid`, `aria-describedby`); mejor extraer un componente de campo reutilizable.

**H-05 — 1.4.3 Contraste mínimo (AA).** `--text-muted` = #5c6378 (styles.css:27). Ratios calculados: 3,23:1 sobre `--bg-primary` (#0c0e14), 2,99:1 sobre `--bg-secondary` (#141720), 2,78:1 sobre `--bg-card` (#1a1e2b), 2,64:1 sobre `--bg-input` (#1e2231), 2,45:1 sobre `--bg-hover` (#222839). Se usa en:
- Cabeceras de tabla de 12 px (`styles.css:196`).
- Placeholders (`styles.css:156`, 2,64:1).
- Estados vacíos (`styles.css:229`).
- Etiqueta de sección del menú, 10 px (`shell.component.css:80`), "Cargando…"/"Sin restaurantes" (143), "Nuevo restaurante" (148), rol de usuario 11 px (206), botón logout (212).
- Subtítulo y descripciones de tarjetas del dashboard (`dashboard.component.css:75, 109`), descripción de plato (`dish-list.component.css:18`), enlace "volver" (`*-form.component.css`).
- Chevron con `opacity: .5` ≈ 2,4:1 (`shell.component.css:98`).
Recomendación: aclarar `--text-muted` a ≥ #8b92a8 (5,36:1 sobre card, 4,74:1 sobre hover) o definir un token intermedio; comprobar tras el cambio contra cada fondo. `--text-secondary` (#8b92a8) sí cumple: 5,36:1 sobre card, 4,74 sobre hover y 5,77 sobre sidebar.

**H-06 — 1.4.11 Contraste no textual (AA).** `--border-color` = #2a2f42 es el único indicador del límite de los campos: 1,19:1 contra `--bg-input` (#1e2231) y 1,25:1 contra la card (`styles.css:140-147`). El toggle apagado tiene borde 1,11:1 y su punto `--text-muted` 2,45:1 sobre su pista (`dish-list.component.css:27-58`); el punto blanco sobre el verde activo da 2,28:1. Recomendación: borde de inputs/selects/textarea y toggle con ≥ 3:1 (p. ej. #6b7390 o más claro) y punto del toggle ≥ 3:1 en ambos estados. Los bordes de cards son decorativos y no requieren cambio.

**H-07 — 1.4.10 Reflow (AA).** No hay ningún `@media` en toda la app. `.sidebar` mide 260 px con `min-width: 260px` (`shell.component.css:6-8`), `.shell` es `height:100vh` en fila y `.main-content` lleva padding de 32 px; a 320 px de ancho CSS (o 400 % de zoom) queda ~28 px de contenido útil y el resto produce scroll en dos direcciones. Los `form-grid` fijos a 2 columnas (`*-form.component.css`) tampoco colapsan y `.add-ingredient-row` (dish-form.css:85) no hace wrap. Recomendación: a < 768 px apilar el sidebar como menú colapsable (botón con `aria-expanded`), `grid-template-columns: 1fr`, `flex-wrap`, `min-height` en lugar de `height: 100vh`. Las tablas ya están en `.table-container { overflow-x:auto }`, aceptable por excepción de tablas.

### Severidad media

**H-08 — 4.1.3 Mensajes de estado (AA).** Solo `dish-form` usa `role="alert"` y `role="status"`. En el resto: `.alert-error` sin rol en `restaurant-list.html:13`, `dish-list.html:13`, `ingredient-list.html:13`, `employee-list.html:13` y los formularios restaurante/ingrediente/empleado (línea 12); `.spinner` (CSS puro, `styles.css:245`) sin texto ni `role="status"`; "Cargando..." del menú (`shell.component.html:463`) sin región live; "Guardando…" y los resultados del toggle/eliminación no se anuncian. Recomendación: `role="alert"` en errores, `role="status"` + texto oculto "Cargando…" en el spinner, región live para operaciones correctas.

**H-09 — 2.4.3 / 4.1.3 Cambio de ruta (A/AA).** El skip-link funciona (`shell.component.ts:515-518`), pero al navegar entre rutas el foco no se mueve ni se anuncia la nueva página; solo `dish-form` declara `id="page-title" tabindex="-1"` en el `h1` y nadie lo enfoca. Al eliminar una fila (`onDelete`) el botón desaparece y el foco se pierde en `body`. Recomendación: en `NavigationEnd`, enfocar el `h1` o `main` y anunciar el título (se resuelve parcialmente con H-01); tras eliminar, enfocar el encabezado o la siguiente fila.

**H-10 — 1.3.1 Landmarks y encabezados (A).** `shell.component.html:412` usa `<aside>` y `:418` `<nav>` sin `aria-label` (p. ej. "Navegación principal"); no hay `<header>`/banner; `.sub-nav` es un `<div>` y no una lista. `not-found.component.ts:11-15` no tiene landmark `main` ni encabezado de sitio. Dashboard y panel de restaurante pasan de `h1` a `h3` (`dashboard.component.html:8`, `restaurant-dashboard.component.html:8`) sin `h2`. Cumple: existe `main#main-content` y un único `h1` por vista.

**H-11 — 4.1.2 Navegación lateral (A).** `shell.component.html:430`: el botón que expande cada restaurante no expone `aria-expanded` ni `aria-controls`; el chevron es decorativo. `routerLinkActive` solo añade clase CSS: falta `ariaCurrentWhenActive="page"` en los enlaces activos (líneas 420, 437-456), así que la página actual solo se distingue por color/fondo.

**H-12 — 1.3.1 Tablas (A).** Todas las tablas (`dish-list.html:21`, `ingredient-list.html:21`, `restaurant-list.html:21`, `employee-list.html:21`): `<th>` sin `scope="col"`, sin `<caption>` ni `aria-label` en la tabla, y columna de acciones con `<th></th>` vacío (`dish-list.html:28`, `ingredient-list.html:27`, `restaurant-list.html:29`). Recomendación: `scope="col"`, `<caption class="sr-only">` y texto oculto "Acciones" en la cabecera vacía. Cumple: usan `<table>/<thead>/<tbody>` reales.

**H-13 — 1.4.1 Uso del color / 1.4.3 (A/AA).** `ingredient-list.component.html:35` distingue "sin stock" solo por rojo (#ef4444) frente a verde; el rojo sobre `--bg-card` da 4,41:1 (< 4,5). Recomendación: añadir texto/icono ("Sin stock") y un rojo más claro (#f87171 = 6,0:1). Lo mismo con el estado activo del menú y el toggle (ver H-03, H-11).

**H-14 — 1.4.3 Alertas de error (AA).** `styles.css:236-243`: `color: var(--red)` (#ef4444) sobre fondo rojo al 15 % (≈ #2e161b) = 4,48:1, insuficiente. `dish-form.component.css:178` ya lo sobrescribe con #f87171 (6,09:1) solo en esa página. Recomendación: cambiar el estilo global a #f87171 y eliminar el override local. Los `.field-error` y `.required` (#f87171) cumplen: 6,0:1 sobre card.

### Severidad baja

**H-15 — 3.3.4 / 4.1.3.** `confirm()` en `dish-list.component.ts:34` e `ingredient-list.component.ts:34` y `alert()` en `dish-list.component.ts:38, 51` e `ingredient-list.component.ts:38`. Son accesibles por teclado y cumplen 3.3.4 (confirmación de borrado), pero el texto no nombra el elemento y bloquean la UI. Recomendación: diálogo propio (`role="alertdialog"`, foco atrapado y devuelto) y errores en región live.

**H-16 — 1.3.5.** Contraseña del empleado sin `autocomplete="new-password"` (`employee-form.html:34`), teléfono con `type="text"` (`restaurant-form.html:34`) sin `autocomplete`/`type="tel"`. Aplica sobre todo al login (web-shared). Recomendación: atributos `autocomplete` adecuados donde el dato sea del propio usuario.

**H-17 — 2.5.8.** Interruptor 40×22 px (`dish-list.component.css:28-29`) y botón quitar-ingrediente ≈ 16×16 px (icono 12 px + padding 2 px, `dish-form.component.css:71-78`). Probablemente cumplen por la excepción de espaciado (círculo de 24 px sin solapar otros objetivos), pero están al límite. Recomendación: mínimo 24×24 px, idealmente 44. Los demás controles (`.btn-sm` ≈ 42×28 px, logout 28 px, back-link 26 px) cumplen.

**H-18 — 1.1.1.** `shell.component.html:414`: `alt="RestTek"` seguido del texto "RestTek"; se lee dos veces. Usar `alt=""`.

**H-19 — 1.3.1.** `shell.component.html:479`: la inicial del avatar se anuncia como texto suelto; marcar `aria-hidden="true"`. El rol (`admin`) se muestra en crudo.

**H-20 — Robustez.** `dish-form.component.html:20`: `href="#{{ e.field }}"` con `<base href="/">` resuelve a `/#name`; funciona porque `focusField` hace `preventDefault`, pero falla con clic central/copiar enlace. Usar `<a href="javascript:void(0)">` no es recomendable; preferir `<button type="button" class="link">`.

**H-21 — 3.3.1.** `dish-form.component.html:97-99`: `aria-invalid/aria-describedby` solo en el select de ingrediente, pero `ingredientError` también puede referirse a la cantidad (`dish-form.component.ts:131-133`); el input de cantidad (108-109) no los tiene.

**H-22 — Movimiento (AAA/buena práctica).** Animaciones (`spin`, `fadeIn`, `slideDown`, hover con `translateY`) sin `@media (prefers-reduced-motion: reduce)`. No es un fallo AA, pero se recomienda.

## 4. Lo que ya cumple

- Idioma del documento: `<html lang="es">` (`index.html:2`) — 3.1.1 A.
- Viewport sin bloqueo de zoom (`index.html:6`) — 1.4.4.
- Enlace "Saltar al contenido principal" funcional, con destino `main#main-content tabindex="-1"` y foco visible (`shell.component.html:1`, `styles.css:299-319`) — 2.4.1.
- Foco visible global con `:focus-visible` (outline 3 px verde #4ade80, 11,07:1 sobre fondo) en enlaces, botones y campos (`styles.css:280-292`) — 2.4.7 / 2.4.11. Se retira el `outline: none` de `button` pero se restituye con `:focus-visible`.
- Todos los campos tienen `<label for>` asociado y `id` único (en las 4 formas) — 1.3.1 / 3.3.2 (parcial; ver H-04 para obligatoriedad).
- `dish-form`: asterisco `aria-hidden` + `.sr-only`, resumen de errores con `role="alert"` y foco, `aria-invalid`, `aria-describedby`, `fieldset/legend` para ingredientes, lista con `aria-label`, mensaje `aria-live` al añadir/quitar, foco devuelto al quitar un chip, enlace volver con `aria-label` — 3.3.1 / 3.3.2 / 3.3.3 / 4.1.3 / 2.4.3.
- Un `h1` por vista, con nombre descriptivo; títulos de formularios claros.
- Texto de botones primarios #0c0e14 sobre #22c55e: 8,47:1; enlaces verdes sobre fondo: 11,07:1; `--text-primary` y `--text-secondary` pasan sobre todas las superficies; `.btn-danger` blanco sobre `#dc2626` (hover) 4,83:1 y como icono sobre #ef4444 3,76:1 (≥ 3:1 gráfico).
- Imágenes de logo de restaurante con `alt=""` (decorativas, el nombre va al lado) — `restaurant-list.html:38`.
- Tablas semánticas dentro de contenedor con scroll horizontal (excepción de reflow para tablas).
- Los botones deshabilitados usan `disabled` real; `aria-busy` en el submit de dish-form.
- No hay temporizadores ni contenido que parpadee (2.2.x, 2.3.1 sin incidencias).
- Navegación por teclado: todos los controles son `<a>`/`<button>`/inputs nativos (sin `div` clicables) — 2.1.1.

## 5. Lista de comprobación de criterios AA (para dar por cumplido)

Marcar cuando se verifique con lector de pantalla/teclado y herramientas (axe, Lighthouse) en todas las rutas.

- [ ] 1.1.1 Contenido no textual: iconos decorativos `aria-hidden`; logo con `alt=""` (H-02, H-18).
- [ ] 1.3.1 Información y relaciones: landmarks con nombre, tablas con `scope`/caption, encabezados sin saltos, obligatorios y errores asociados (H-04, H-10, H-12, H-19, H-21).
- [ ] 1.3.5 Identificar el propósito de la entrada: `autocomplete`/`type` correctos (H-16).
- [ ] 1.4.1 Uso del color: estados (stock, activo, toggle) con indicador adicional (H-03, H-11, H-13).
- [ ] 1.4.3 Contraste mínimo: todo texto ≥ 4,5:1 (3:1 si ≥ 18,66 px negrita/24 px) — `--text-muted`, alertas, stock (H-05, H-13, H-14).
- [ ] 1.4.4 Cambio de tamaño del texto: usable al 200 % sin pérdida.
- [ ] 1.4.10 Reflow: sin scroll bidireccional a 320 px / 400 % (H-07).
- [ ] 1.4.11 Contraste no textual: bordes de campos, toggle, foco ≥ 3:1 (H-06).
- [ ] 1.4.12 Espaciado del texto: sin pérdida al aplicar el bookmarklet (verificar en navegador).
- [ ] 2.1.1 Teclado y 2.1.2 Sin trampas de teclado: recorrer todas las rutas.
- [ ] 2.4.1 Saltar bloques: se mantiene el skip-link (cumple).
- [ ] 2.4.2 Título de página único por ruta (H-01).
- [ ] 2.4.3 Orden del foco: foco gestionado en cambio de ruta y tras borrar (H-09).
- [ ] 2.4.4 Propósito de los enlaces / 2.4.6 Encabezados y etiquetas descriptivos (H-02).
- [ ] 2.4.7 Foco visible y 2.4.11 Foco no oculto (2.2): cumple; revisar sticky/overlays tras cambios.
- [ ] 2.5.3 Etiqueta en el nombre y 2.5.8 Tamaño del objetivo mínimo (H-02, H-17).
- [ ] 3.1.1 Idioma de la página: cumple.
- [ ] 3.2.x Predecible: sin cambios de contexto inesperados (cumple en revisión estática).
- [ ] 3.3.1 / 3.3.2 / 3.3.3 / 3.3.4: errores, etiquetas, sugerencias y prevención de borrado (H-04, H-15).
- [ ] 4.1.2 Nombre, función, valor: botones solo-icono, toggle, acordeón (H-02, H-03, H-11).
- [ ] 4.1.3 Mensajes de estado: errores, carga y resultados anunciados (H-08).
- [ ] Prueba final: axe/Lighthouse sin violaciones, y recorrido con NVDA/VoiceOver y solo teclado de login, dashboard, CRUD de platos, ingredientes, empleados y restaurantes.

## 6. Orden de corrección sugerido

1. Tokens de color y bordes (H-05, H-06, H-13, H-14): un único cambio en `styles.css`.
2. Nombres accesibles y toggle (H-02, H-03, H-11).
3. Componente de formulario reutilizable basado en `dish-form` (H-04, H-16, H-21).
4. Títulos de ruta y gestión del foco/live regions (H-01, H-08, H-09).
5. Layout responsive del shell (H-07) y landmarks/tablas (H-10, H-12).
6. Resto de hallazgos de severidad baja.
