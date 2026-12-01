---
name: implement-plan
description: Implementa una issue de GitHub (buscada con gh por su número) a partir del plan que plan-feature dejó comentado en ella, siguiendo TDD, y deja preparada la PR para revisión. Si la issue no tiene plan, no implementa y pide planificar primero. Úsala cuando el usuario pida implementar o ejecutar una issue.
argument-hint: "<num_issue>"
---

# implement-plan

Implementa la issue cuyo número se indica en `$ARGUMENTS`, siguiendo el plan comentado en ella, y deja la PR lista para revisar.

## Pasos

1. **Obtén la issue** con `gh issue view <num> --json number,title,body,state,comments`. Si no hay número, pídelo y detente. Si `gh` falla, díselo al usuario y detente.
2. **Busca el plan** en los comentarios: el que empieza por `<!-- plan-feature -->`. Si hay varios, usa el más reciente.
   - **Si no hay plan: NO implementes nada.** Indica al usuario, en una frase, que la issue #<num> no tiene plan y que primero debe planificarla (p. ej. con `/plan-feature <num>`). Termina aquí.
3. **Lee `CLAUDE.md`** y, si toca paginación, `docs/api/api-pagination.md`.
4. **Prepara el worktree principal** (ver «Git worktrees»): **nunca implementes en el directorio de trabajo original.** Crea la rama de integración desde la rama principal actualizada, en su propio worktree: `git worktree add ../<repo>-issue-<num> -b <tipo>/<num>-<breve-descripcion> <rama principal>` (kebab-case, sin tildes). Si hay cambios sin commitear ajenos a la issue, no los mezcles: avisa al usuario.
5. **Ejecuta las tareas del plan en orden**, una a una, con el ciclo TDD: test rojo → código mínimo → verde → refactor. Si una sola persona/agente hace toda la issue, trabaja directamente en el worktree principal. Si varios agentes se reparten tareas, sigue «Varios agentes en la misma issue».
6. **Marca los checkboxes** (`- [x]`) en el comentario del plan al completar cada tarea con sus tests en verde: descarga el cuerpo, edítalo y actualízalo con `gh api -X PATCH repos/{owner}/{repo}/issues/comments/<comment_id> -F body=@<archivo>` (el `comment_id` sale de `gh api repos/{owner}/{repo}/issues/<num>/comments`).
7. **Respeta las convenciones:** routes, controllers, services y repositories; funciones en `snake_case`; sin `;` salvo que sea estrictamente necesario.
8. **Verifica en el worktree principal**, con todo el código ya integrado: ejecuta todos los tests y revisa los criterios de aceptación del plan. Si algo falla, dilo tal cual (y refléjalo en la PR).
9. **Commit y push desde el worktree principal:** commits con Conventional Commits (skill `commit`); `git push -u origin <rama>`.
10. **Deja la PR preparada para revisión**, generada siempre desde la rama del worktree principal, con `gh pr create --base <rama principal> --title "<título conventional commit>" --body-file <archivo temporal>`. El cuerpo incluye:
    - `Closes #<num>`
    - Resumen de los cambios (2-4 líneas).
    - Tareas del plan completadas / pendientes.
    - Tests ejecutados y su resultado.
    - Dudas abiertas o decisiones relevantes para el revisor.
    Si quedaron tareas pendientes o tests fallando, crea la PR como borrador (`--draft`). **No fusiones la PR** ni la apruebes: la revisan otras personas.
11. **Limpia los worktrees** una vez la PR esté creada y no haga falta más trabajo: `git worktree remove <ruta>` para cada worktree de agente y, si procede, el principal (comprueba antes que no queden cambios sin commitear ni sin push). No borres ramas remotas.
12. **Informa al usuario** (español, breve) con la URL de la PR y **avisa por Slack** (ver abajo).

## Git worktrees

Toda implementación se hace en `git worktree`, no en el checkout original, para aislar el trabajo y poder paralelizarlo.

- **Worktree principal (siempre existe):** uno por issue, en `../<repo>-issue-<num>`, sobre la rama de integración `<tipo>/<num>-<breve-descripcion>`. Es donde se juntan los cambios, se resuelven conflictos, se comprueba que todo funciona y desde donde se hace el push y se genera la PR.
- No uses la misma rama en dos worktrees (git lo impide) ni cambies de rama dentro de un worktree ajeno.
- Los worktrees van fuera del repositorio (carpeta hermana) para no ensuciar `git status` ni ser commiteados por error.

### Varios agentes en la misma issue

Si se reparten las tareas del plan entre varios agentes (subagentes):

1. **Un worktree y una rama por agente**, creados desde la rama de integración ya existente: `git worktree add ../<repo>-issue-<num>-<agente> -b <rama-integracion>-<agente> <rama-integracion>`.
2. Asigna a cada agente tareas del plan **independientes** (que toquen ficheros distintos, cuando sea posible) y dile exactamente su worktree y sus tareas. Cada agente trabaja y commitea **solo** en su worktree, con TDD, y no hace push ni crea la PR.
3. Cuando un agente termina, el agente principal **integra su rama en el worktree principal** (`git merge <rama-agente>` desde el worktree principal), resuelve los conflictos y **ejecuta los tests tras cada integración**.
4. Solo cuando todas las ramas están integradas y los tests y criterios de aceptación pasan en el worktree principal, se continúa con los pasos 8-10 (verificar, push y PR).
5. Los checkboxes del plan los marca únicamente el agente principal, tras comprobar las tareas en el worktree principal.

## Aviso por Slack

Al terminar de implementar, publica un mensaje en el canal `curso-claude`:

1. Carga las herramientas con ToolSearch (`select:mcp__slack__slack_list_channels,mcp__slack__slack_post_message`).
2. Obtén el ID del canal con `mcp__slack__slack_list_channels` (busca el nombre `curso-claude`).
3. Publica con `mcp__slack__slack_post_message` un mensaje breve en español:
   - `✅ Issue #<num> implementada, PR lista para revisar: <URL de la PR>` (o `⚠️ Issue #<num> implementada parcialmente` si quedaron tareas o tests fallando).
   - Resumen de 2-3 líneas de lo hecho (archivos principales tocados, tests añadidos y su resultado).
   - Tareas pendientes o problemas, si los hay.
4. No incluyas datos personales (email, nombre del usuario) ni secretos.
5. Si el canal no existe o Slack falla, no reintentes en bucle: indícalo al usuario en la respuesta final.
