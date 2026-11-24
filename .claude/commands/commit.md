---
description: Crea un commit siguiendo la especificación Conventional Commits
argument-hint: [contexto opcional sobre el cambio]
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git add:*), Bash(git commit:*)
---

Crea un commit de los cambios actuales siguiendo la especificación [Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/).

## Contexto

- Estado: !`git status --short`
- Cambios en staging: !`git diff --cached`
- Cambios sin stagear: !`git diff`
- Últimos commits (para seguir el estilo): !`git log --oneline -5`

Contexto adicional del usuario: $ARGUMENTS

## Formato

```
<tipo>[ámbito opcional][!]: <descripción>

[cuerpo opcional]

[pie(s) opcional(es)]
```

### Tipos permitidos

- `feat`: nueva funcionalidad
- `fix`: corrección de un bug
- `docs`: solo documentación
- `style`: formato que no afecta al código (espacios, comas...)
- `refactor`: cambio de código que no corrige bug ni añade funcionalidad
- `perf`: mejora de rendimiento
- `test`: añadir o corregir tests
- `build`: sistema de build o dependencias
- `ci`: configuración de CI
- `chore`: tareas de mantenimiento que no tocan src ni tests
- `revert`: revierte un commit anterior

### Reglas

1. Descripción en minúsculas, en imperativo, sin punto final y de 72 caracteres como máximo.
2. Ámbito opcional entre paréntesis, con el módulo afectado (por ejemplo `routes`, `controllers`, `services`, `repositories`).
3. Cuerpo opcional, separado por una línea en blanco. Explica el *qué* y el *porqué*, no el *cómo*.
4. Cambios incompatibles: añade `!` tras el tipo/ámbito y un pie `BREAKING CHANGE: <explicación>`.
5. Referencias a issues en el pie (`Refs: #123`, `Closes: #123`).
6. Escribe el mensaje en español, salvo que el historial use inglés.
7. Si los cambios mezclan varios propósitos, propón dividirlos en varios commits.

## Pasos

1. Analiza los cambios y decide el tipo y el ámbito que mejor los describen.
2. Si no hay nada en staging, haz `git add` solo de los archivos relevantes. Nunca añadas archivos con secretos (`.env`, credenciales).
3. Usa la tool `AskUserQuestion` para preguntarle al usuario si el mensaje le parece correcto. Si no, entonces redacta otro y le vuelves a preguntar. Cuando te de el ok, sigue con los siguientes pasos.
4. Muestra el mensaje propuesto y crea el commit con `git commit`, usando un heredoc para respetar el formato multilínea.
5. Termina el mensaje con este pie:

   ```
   Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
   ```

6. No hagas `git push` ni uses `--amend` ni `--no-verify` salvo que se pida expresamente.
7. Confirma con `git status` y responde de forma breve con el mensaje del commit creado.
