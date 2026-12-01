---
name: plan-feature
description: Busca una issue de GitHub con gh por su número, genera un plan de desarrollo (TDD, tareas de 5-10 min con checkboxes) y lo deja como comentario en la propia issue. Úsala cuando el usuario pida planificar, diseñar o preparar una issue, feature o fix antes de implementarlo.
argument-hint: "<num_issue> <contexto adicional opcional>"
---

# plan-feature

Busca la issue indicada con `gh`, genera un plan de implementación y lo deja **como comentario en la propia issue**. **No implementes nada**: solo planifica. No se crea ningún archivo en `plans/`.

## Pasos

1. **Obtén la issue.** Toma el número de issue de `$ARGUMENTS` (el resto es contexto extra opcional). Si no hay número, pídelo al usuario y detente.
   - `gh issue view <num> --json number,title,body,labels,state,comments`
   - Si `gh` falla (issue inexistente, sin autenticar), díselo al usuario y detente.
   - Si la issue está cerrada, avísalo y pregunta si continuar.
   - Si ya existe un comentario de plan (empieza por `<!-- plan-feature -->`), no crees otro: actualízalo con `gh issue comment <num> --edit-last` solo si el usuario lo pide; si no, avísale de que ya hay plan.
2. **Entiende la petición** a partir del título, cuerpo y comentarios de la issue. No interrumpas al usuario con preguntas: lo que no sepas va a «Dudas abiertas».
3. **Explora el código** antes de planificar: lee `CLAUDE.md` y los archivos afectados (routes, controllers, services, repositories, tests). Si la tarea toca paginación, lee `docs/api/api-pagination.md`. Cita rutas de archivo reales en el plan.
4. **Lee `assets/template.md`** (junto a este SKILL.md) y rellénala respetando todas las secciones y su orden. Guarda el borrador en el directorio temporal de la sesión (scratchpad), nunca en el repositorio. La primera línea del plan debe ser el marcador `<!-- plan-feature -->` (así `implement-plan` reconoce que la issue tiene plan).
5. **Publica el plan como comentario en la issue:** `gh issue comment <num> --body-file <archivo temporal>`. Anota la URL del comentario que devuelve.
6. **Informa al usuario** con la URL del comentario, un resumen de 2-3 líneas y la lista de dudas abiertas. Responde en español, breve.
7. **Avisa por Slack** al canal `curso-claude` (ver «Aviso por Slack»).

## Aviso por Slack

Al terminar de planificar, publica un mensaje en el canal `curso-claude`:

1. Carga las herramientas con ToolSearch (`select:mcp__slack__slack_list_channels,mcp__slack__slack_post_message`).
2. Obtén el ID del canal con `mcp__slack__slack_list_channels` (busca el nombre `curso-claude`).
3. Publica con `mcp__slack__slack_post_message` un mensaje breve en español:
   - `📋 Plan creado en la issue #<num>: <URL del comentario>`
   - Resumen de 2-3 líneas de lo planificado (objetivo, nº de tareas, alcance).
   - Dudas abiertas, si las hay (solo los títulos).
4. No incluyas datos personales (email, nombre del usuario) ni secretos.
5. Si el canal no existe o Slack falla, no reintentes en bucle: indícalo al usuario en la respuesta final y continúa. El plan ya está guardado.

## Reglas del plan

- **Tareas pequeñas:** cada una debe poder hacerse en 5-10 minutos. Si una es mayor, divídela.
- **TDD obligatorio:** cada tarea sigue el ciclo rojo → verde → refactor e incluye:
  1. el test que se escribe primero (qué comprueba y dónde va),
  2. el código mínimo para hacerlo pasar (archivo y función),
  3. el comando para ejecutar los tests.
  En un bug, la primera tarea es siempre un test que reproduce el fallo.
- **Checkboxes:** todas las tareas y todos los criterios de aceptación usan `- [ ]`.
- **Convenciones del proyecto:** el código nuevo se separa en routes, controllers, services y repositories; funciones en `snake_case`; sin `;` salvo que sea estrictamente necesario. Las tareas deben respetarlo.
- **Decisiones vs. dudas:** en «Decisiones tomadas» anota cada elección que hiciste tú por tu cuenta (con el motivo y la alternativa descartada). En «Dudas abiertas» anota lo que solo el usuario puede resolver, con tu propuesta por defecto, para que pueda responder rápido.
- **Alcance:** distingue claramente lo que entra y lo que queda fuera.
- No inventes archivos, endpoints ni tablas: verifícalos en el código.
- Escribe en español.
