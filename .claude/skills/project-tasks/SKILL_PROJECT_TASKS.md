---
name: project-tasks
description: Creates and maintains a phased, executable TASKS.md for any software project. Use this skill whenever the user wants to plan an implementation, create a task breakdown, start coding a new project, resume development with a task file, or organize multi-phase work. Trigger on phrases like "create task plan", "make TASKS.md", "plan the implementation", "organize the work", "break this into phases", "how should we implement", or when an ARCHITECTURE.md or spec document exists and the user wants to start building.
---

# Project Tasks Skill

## What this skill does

Creates a structured `TASKS.md` file — a phased, executable plan where every task has a unique ID, verifiable acceptance criterion, explicit dependencies, and a checkpoint that blocks advancement to the next phase without authorization.

The file is both a plan and a living record. It is updated as work progresses, not replaced.

---

## Before writing anything

1. Check if `TASKS.md` already exists. If yes: read it, find the last `[CONCLUÍDA]` task, and ask whether to continue, update, or rebuild.
2. Look for `ARCHITECTURE.md`, `SPEC.md`, `README.md`, or any equivalent. Read it in full.
3. Identify: technology stack, functional areas, deployment target.
4. If context is too thin, ask for the two most important missing pieces before continuing.

**Do not write tasks for work that is already done.** Read the codebase if one exists.

---

## Rules (read before writing a single task)

**R1 — Every task needs a verifiable acceptance criterion.**
"Code is written" is not a criterion. "`npm test` returns 0 failures" is. Prefer a command with expected output.

**R2 — Checkpoints block phase advancement.**
End each phase with a checkpoint table that lists all acceptance criteria. Include `> PARE. Aguarde autorização explícita.` after the table. Do not proceed to the next phase without explicit user approval.

**R3 — Statuses are updated immediately.**
Mark `[CONCLUÍDA]` only after running the acceptance criterion. Never batch updates.

**R4 — Decisions are recorded in the task.**
Label non-obvious architectural decisions with **Decisão arquitetural:**. Label irreversible-damage risks with **ALERTA CRÍTICO:** placed before the actions list.

**R5 — IDs are immutable.**
Format: `T-{phase}.{section}.{sequence}` (e.g., `T-2.3.1`). Never renumber. If a task splits, use `T-2.3.1a` and `T-2.3.1b`.

**R6 — The dependency matrix must match the tasks.**
The matrix at the end of the file is the authoritative source for parallelism. Keep it in sync.

---

## Standard phase structure

Adjust phases to the actual project. For small projects (MVPs, demos), phases 1–3 may be sufficient.

| Phase | Name | Focus |
|---|---|---|
| 1 | Foundation | Project init, environment, config, base server running |
| 2 | Data layer | Models/schema, migrations, seed data |
| 3 | API / Core logic | Business rules, endpoints, auth, background jobs, tests |
| 4 | Integrations | External services, file storage, queues |
| 5 | Quality & Security | Validation, rate limiting, hardening, error handling |
| 6 | Deployment | Production config, server setup, CI/CD |

Never create empty phases.

---

## Task format

```markdown
#### T-N.S.N — [Task title] [STATUS]
- **Objetivo:** [One sentence]
- **Dependência:** [Predecessor task IDs or "Nenhuma"]
- **Arquivos:** [Files to create or modify]
- **Decisão arquitetural:** [Only if non-obvious. Omit otherwise.]
- **ALERTA CRÍTICO:** [Only if irreversible risk. Omit otherwise.]
- **Ações:** [Numbered steps or commands]
- **Critério de conclusão:** [command → expected output, or specific observable result]
```

---

## Full TASKS.md structure

For the complete file template including header, phase sections, checkpoint tables, and dependency matrix, read `references/template.md`.

---

## Updating an existing TASKS.md

1. Read the entire file.
2. Find the last `[CONCLUÍDA]` task.
3. Announce: "Retomando a partir de T-X.X.X — [title]" before starting.
4. Add an execution log entry at the bottom of the file after each phase completes.

---

## Execution log format

Append to the end of TASKS.md after completing a phase checkpoint:

```markdown
## REGISTRO DE EXECUÇÃO

### FASE N — [date]
[One paragraph: what was implemented, what tools or commands confirmed success, what was deferred and why.]
```

---

## Anti-patterns to avoid

- Writing tasks without verifiable criteria.
- Advancing to the next phase without running the checkpoint.
- Creating tasks for work that is already done.
- Lumping unrelated concerns into one task.
- Writing a dependency matrix that contradicts the tasks above it.
- Marking a task `[CONCLUÍDA]` without running its acceptance criterion.
