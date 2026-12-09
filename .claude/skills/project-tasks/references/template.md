# TASKS.md — Template Completo

Use this template as the base for any new TASKS.md. Replace all `[...]` placeholders.

---

```markdown
# TASKS — [Project Name]
## [Technology Stack: e.g., "Node.js 20 + TypeScript + Express + Prisma + SQLite"]

> LEIA ANTES DE QUALQUER AÇÃO:
> 1. Leia [architecture file, e.g., ARCHITECTURE.md] integralmente
> 2. Leia o arquivo de fase correspondente antes de iniciar
> 3. Declare qual tarefa está iniciando
> 4. Atualize o status ao concluir cada tarefa
> 5. Ao concluir cada FASE, execute o checkpoint e aguarde autorização

**Legenda:** [PENDENTE] | [EM PROGRESSO] | [CONCLUÍDA] | [BLOQUEADA]

---

## FASE 1 — [Phase name, e.g., "Fundação e Configuração Base"]

### Objetivo
Ao final desta fase devem existir:
- [Verifiable outcome 1]
- [Verifiable outcome 2]
- [Verifiable outcome 3]

### Pré-requisitos
- [Tool installed or condition met, e.g., "Node.js 20 LTS instalado"]
- [Previous phase complete, if applicable]

---

### 1.1 [Section name, e.g., "Configuração do Projeto"]

#### T-1.1.1 — [Task title] [PENDENTE]
- **Objetivo:** [One sentence: what this task achieves]
- **Dependência:** Nenhuma
- **Arquivos:** [e.g., `package.json`, `tsconfig.json`, `src/app.ts`]
- **Decisão arquitetural:** [Only if non-obvious. Example: "Express chosen over Fastify for wider documentation coverage."]
- **Ações:**
  1. [Step or command]
  2. [Step or command]
- **Critério de conclusão:** [e.g., "`npm run dev` → 'Server running on port 3000'"]

#### T-1.1.2 — [Task title] [PENDENTE]
- **Objetivo:** [One sentence]
- **Dependência:** T-1.1.1
- **Arquivos:** [Files]
- **Ações:**
  1. [Step]
- **Critério de conclusão:** [Verifiable check]

---

### 1.2 [Section name]

#### T-1.2.1 — [Task title] [PENDENTE]
- **Objetivo:** [One sentence]
- **Dependência:** T-1.1.2
- **Arquivos:** [Files]
- **ALERTA CRÍTICO:** [Only if irreversible risk. Example: "AUTH_USER_MODEL MUST be set before the first migration. If omitted, the project must be recreated from scratch."]
- **Ações:**
  1. [Step]
- **Critério de conclusão:** [Verifiable check]

---

### CHECKPOINT — FASE 1

| # | Verificação | Comando/Método | Esperado |
|---|------------|----------------|---------|
| 1 | [check description] | `[command]` | [expected output] |
| 2 | [check description] | `[command]` | [expected output] |
| 3 | [check description] | Browser `[url]` | [expected page] |

> **PARE.**
> Não avance para a Fase 2.
> Verifique cada item acima e aguarde autorização explícita.

---

## FASE 2 — [Phase name, e.g., "Banco de Dados e Modelos"]

### Objetivo
Ao final desta fase devem existir:
- [Verifiable outcome]

### Pré-requisitos
- Fase 1 concluída e checkpoint aprovado

---

### 2.1 [Section name]

#### T-2.1.1 — [Task title] [PENDENTE]
- **Objetivo:** [One sentence]
- **Dependência:** T-1.X.X
- **Arquivos:** [Files]
- **Ações:**
  1. [Step]
- **Critério de conclusão:** [Verifiable check]

---

### CHECKPOINT — FASE 2

| # | Verificação | Comando/Método | Esperado |
|---|------------|----------------|---------|
| 1 | [check] | `[command]` | [output] |

> **PARE.**
> Não avance para a Fase 3.
> Verifique cada item acima e aguarde autorização explícita.

---

## FASE 3 — [Phase name, e.g., "API e Lógica de Negócio"]

### Objetivo
[...]

### Pré-requisitos
- Fase 2 concluída e checkpoint aprovado

---

[Continue with sections and tasks...]

---

### CHECKPOINT — FASE 3

| # | Verificação | Método | Esperado |
|---|------------|--------|---------|
| 1 | [check] | [method] | [output] |

> **PARE.**
> Não avance para a Fase 4.
> Verifique cada item acima e aguarde autorização explícita.

---

## MATRIZ DE DEPENDÊNCIAS COMPLETA

| ID | Título Resumido | Predecessoras | Fase | Paralelo? | Bloqueio |
|----|----------------|---------------|------|-----------|---------|
| T-1.1.1 | [title] | — | 1 | Não | Nenhum |
| T-1.1.2 | [title] | T-1.1.1 | 1 | Não | Nenhum |
| T-1.2.1 | [title] | T-1.1.2 | 1 | Não | CRÍTICO: antes de migrate |
| T-2.1.1 | [title] | T-1.X.X | 2 | Sim (c/ T-2.1.2) | Nenhum |

---

*TASKS.md v1.0 | [Project] | [Date]*
```

---

## Notes on filling in the template

**Phase objectives** should be written as observable facts, not intentions. "The server starts and responds to requests" is better than "complete the setup."

**Parallelism column** in the dependency matrix: write `Sim (c/ T-X.X.X)` to name the specific tasks that can run simultaneously. Write `Não` if the task must run alone.

**Bloqueio column** (blocking reason): name the external dependency if one exists (e.g., "Docker Hub", "API credentials", "Cloudinary account"). Write `Nenhum` if unblocked. Write `CRÍTICO: [reason]` for irreversible-setup tasks.

**Status at creation:** All tasks start as `[PENDENTE]`. Never pre-populate a status unless continuing an in-progress project.
