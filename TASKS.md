# TASKS — MeuPrefeito (ResolveAI Backend)
## Node.js 20 + TypeScript 5 + Express 4 + Prisma 5 + SQLite + JWT + Zod + Multer + Vitest

> LEIA ANTES DE QUALQUER AÇÃO:
> 1. Leia `ARCHITECTURE.md` integralmente antes de iniciar qualquer fase
> 2. Declare qual tarefa está iniciando (ex: "Iniciando T-2.1.1")
> 3. Atualize o status ao concluir cada tarefa — nunca em lote
> 4. Ao concluir cada FASE, execute todos os itens do CHECKPOINT e aguarde autorização explícita antes de avançar
> 5. Nunca renumere IDs — se uma tarefa se dividir, use sufixos `a`/`b`

**Legenda:** [PENDENTE] | [EM PROGRESSO] | [CONCLUÍDA] | [BLOQUEADA]

---

## FASE 1 — Fundação e Configuração Base

### Objetivo
Ao final desta fase devem existir:
- Repositório com `package.json`, `tsconfig.json` e dependências instaladas
- Servidor Express rodando em `:3000` com rota de health check respondendo
- Leitura de variáveis de ambiente com falha explícita se faltarem campos obrigatórios
- Middleware de tratamento de erros registrado e respondendo JSON padronizado

### Pré-requisitos
- Node.js 20 LTS instalado (`node --version` → `v20.x.x`)
- npm disponível

---

### 1.1 Inicialização do projeto

#### T-1.1.1 — Criar package.json e instalar dependências [PENDENTE]
- **Objetivo:** Projeto Node.js com todas as dependências de runtime e dev instaladas.
- **Dependência:** Nenhuma
- **Arquivos:** `package.json`
- **Decisão arquitetural:** `ts-node-dev` para desenvolvimento (--respawn --transpile-only); não usar `nodemon` + `ts-node` separados.
- **Ações:**
  1. `npm init -y`
  2. `npm install express prisma @prisma/client zod dotenv bcryptjs jsonwebtoken multer`
  3. `npm install -D typescript ts-node-dev @types/express @types/node @types/bcryptjs @types/jsonwebtoken @types/multer vitest supertest @types/supertest`
- **Critério de conclusão:** `ls node_modules | grep express` → diretório `express` presente; `cat package.json` → dependências listadas sem erros de peer.

#### T-1.1.2 — Configurar TypeScript [PENDENTE]
- **Objetivo:** `tsconfig.json` com `strict: true`, target ES2022, módulo CommonJS, path `src/`.
- **Dependência:** T-1.1.1
- **Arquivos:** `tsconfig.json`
- **Ações:**
  1. Criar `tsconfig.json` com: `"target": "ES2022"`, `"module": "commonjs"`, `"rootDir": "src"`, `"outDir": "dist"`, `"strict": true`, `"esModuleInterop": true`, `"skipLibCheck": true`
- **Critério de conclusão:** `npx tsc --noEmit` → saída vazia (sem erros).

#### T-1.1.3 — Configurar scripts do package.json [PENDENTE]
- **Objetivo:** Scripts `dev`, `build`, `start`, `test`, `db:reset`, `db:seed` disponíveis.
- **Dependência:** T-1.1.2
- **Arquivos:** `package.json`
- **Ações:**
  1. Adicionar ao `package.json`:
     ```json
     "scripts": {
       "dev": "ts-node-dev --respawn --transpile-only src/server.ts",
       "build": "tsc",
       "start": "node dist/server.js",
       "test": "vitest run",
       "test:watch": "vitest",
       "db:reset": "npx prisma migrate reset --force && npx prisma db seed",
       "db:seed": "npx prisma db seed"
     }
     ```
  2. Adicionar ao `package.json` (fora de scripts): `"prisma": { "seed": "ts-node-dev --transpile-only prisma/seed.ts" }`
- **Critério de conclusão:** `npm run` → lista os scripts sem erros.

---

### 1.2 Configuração de ambiente e servidor base

#### T-1.2.1 — Criar .env.example e .gitignore [PENDENTE]
- **Objetivo:** Template de variáveis de ambiente documentado; arquivos sensíveis fora do git.
- **Dependência:** T-1.1.1
- **Arquivos:** `.env.example`, `.env`, `.gitignore`
- **Ações:**
  1. Criar `.env.example`:
     ```
     PORT=3000
     NODE_ENV=development
     DATABASE_URL="file:./dev.db"
     JWT_SECRET=resolveai_secret_key_mude_em_producao
     JWT_EXPIRES_IN=7d
     VALIDATION_THRESHOLD=2
     UPLOAD_MAX_SIZE_MB=5
     ```
  2. Copiar para `.env` (valores idênticos para dev)
  3. Criar `.gitignore` incluindo: `.env`, `node_modules/`, `dist/`, `uploads/*.jpg`, `uploads/*.png`, `uploads/*.webp`, `*.db`, `*.db-journal`
- **Critério de conclusão:** `cat .env.example` → 7 variáveis listadas; `.env` não aparece em `git status` (se repo inicializado).

#### T-1.2.2 — Criar src/config/env.ts [PENDENTE]
- **Objetivo:** Leitura e validação das variáveis de ambiente via Zod — falha explícita na inicialização se faltarem variáveis obrigatórias.
- **Dependência:** T-1.2.1
- **Arquivos:** `src/config/env.ts`
- **Ações:**
  1. Criar `src/config/env.ts` que:
     - Importa e chama `dotenv.config()`
     - Define schema Zod com todos os campos de `.env.example`
     - Faz parse de `process.env` e exporta o objeto validado
     - Lança erro descritivo se a validação falhar
- **Critério de conclusão:** Renomear temporariamente `JWT_SECRET` no `.env` → `npm run dev` → erro descritivo na inicialização; restaurar → servidor sobe sem erro.

#### T-1.2.3 — Criar AppError e errorHandler [PENDENTE]
- **Objetivo:** Classe base de erro com `statusCode` e `code`; middleware que captura todos os erros e retorna JSON padronizado.
- **Dependência:** T-1.2.2
- **Arquivos:** `src/shared/errors/AppError.ts`, `src/middlewares/errorHandler.ts`
- **Ações:**
  1. Criar `AppError.ts`: `class AppError extends Error { constructor(message, statusCode, code) }`
  2. Criar `errorHandler.ts`: captura `AppError` → retorna `{ error: { code, message } }`; captura `ZodError` → retorna `{ error: { code: "VALIDATION_ERROR", details: [...] } }`; outros erros → 500 com `{ error: { code: "INTERNAL_ERROR" } }`
- **Critério de conclusão:** Revisar código: o handler deve cobrir os três casos (AppError, ZodError, genérico).

#### T-1.2.4 — Criar src/app.ts e src/server.ts [PENDENTE]
- **Objetivo:** Express configurado com middlewares globais e rota de health check; servidor escutando na porta do `.env`.
- **Dependência:** T-1.2.3
- **Arquivos:** `src/app.ts`, `src/server.ts`
- **Ações:**
  1. `src/app.ts`: criar Express app, registrar `express.json()`, `cors()` (instalar `cors` + `@types/cors`), `express.static('uploads')` em `/uploads`, rota `GET /api/v1/health → { status: "ok" }`, e por último o `errorHandler`
  2. `src/server.ts`: importar `app` e `env`, chamar `app.listen(env.PORT)`
  3. Criar diretório `uploads/` com `.gitkeep`
- **Critério de conclusão:** `npm run dev` → `Server running on port 3000`; `curl http://localhost:3000/api/v1/health` → `{"status":"ok"}`.

---

### CHECKPOINT — FASE 1

| # | Verificação | Comando | Esperado |
|---|---|---|---|
| 1 | TypeScript compila sem erros | `npx tsc --noEmit` | Saída vazia |
| 2 | Servidor sobe | `npm run dev` | `Server running on port 3000` |
| 3 | Health check responde | `curl http://localhost:3000/api/v1/health` | `{"status":"ok"}` |
| 4 | Falha explícita sem env | Remover `JWT_SECRET` do `.env` → `npm run dev` | Erro descritivo, não `undefined` |
| 5 | Erros retornam JSON | `curl http://localhost:3000/api/v1/rota-inexistente` | `{"error":{"code":"NOT_FOUND",...}}` |

> **PARE.**
> Não avance para a Fase 2.
> Execute cada verificação acima e aguarde autorização explícita.

---

## FASE 2 — Banco de Dados e Modelos

### Objetivo
Ao final desta fase devem existir:
- `prisma/schema.prisma` com todos os 7 modelos, enums e constraints definidos
- Migration aplicada (`dev.db` criado com todas as tabelas)
- `prisma/seed.ts` executando sem erros e criando todos os dados de demo
- Prisma Studio abrindo e mostrando dados nas tabelas

### Pré-requisitos
- Fase 1 concluída e checkpoint aprovado

---

### 2.1 Schema Prisma

#### T-2.1.1 — Inicializar Prisma e criar schema.prisma [PENDENTE]
- **Objetivo:** Schema completo com todos os 7 modelos, enums, constraints de unicidade e relações conforme ARCHITECTURE.md Parte C.
- **Dependência:** T-1.1.1
- **Arquivos:** `prisma/schema.prisma`, `src/lib/prisma.ts`
- **ALERTA CRÍTICO:** O campo `neighborhood` em `Occurrence` e a constraint `@@unique` em `OccurrenceConfirmation` e `ResolutionValidation` são obrigatórios. Omitir qualquer um deles exigirá uma nova migration e reset do banco.
- **Ações:**
  1. `npx prisma init --datasource-provider sqlite`
  2. Definir em `schema.prisma`:
     - Enum `Role`: `CITIZEN`, `ADMIN`
     - Enum `OccurrenceStatus`: `RECEBIDA`, `EM_ANALISE`, `EM_EXECUCAO`, `AGUARDANDO_VALIDACAO`, `VALIDADA`, `CONTESTADA`
     - Enum `ValidationDecision`: `RESOLVIDO`, `AINDA_EXISTE`
     - Modelos: `User`, `Category`, `Occurrence` (com `neighborhood String?`), `OccurrenceConfirmation` (com `@@unique([occurrenceId, userId])`), `OccurrenceHistory`, `Resolution`, `ResolutionValidation` (com `justification String?` e `@@unique([resolutionId, userId])`)
  3. Criar `src/lib/prisma.ts` com singleton do `PrismaClient`
- **Critério de conclusão:** `npx prisma validate` → `The schema at prisma/schema.prisma is valid`.

#### T-2.1.2 — Executar migration inicial [PENDENTE]
- **Objetivo:** Banco SQLite criado com todas as tabelas, sem erros de migration.
- **Dependência:** T-2.1.1
- **Arquivos:** `prisma/migrations/`
- **Ações:**
  1. `npx prisma migrate dev --name init`
- **Critério de conclusão:** `npx prisma migrate status` → `All migrations have been applied`; arquivo `dev.db` existe em `prisma/`.

---

### 2.2 Seed de demonstração

#### T-2.2.1 — Criar prisma/seed.ts [PENDENTE]
- **Objetivo:** Script que cria 1 admin + 4 cidadãos + 6 categorias + 6 ocorrências em todos os status do fluxo, incluindo confirmações, resolution e validations conforme ARCHITECTURE.md G.4.
- **Dependência:** T-2.1.2
- **Arquivos:** `prisma/seed.ts`
- **Decisão arquitetural:** Usar `upsert` com `where: { email }` para tornar o seed idempotente — pode ser executado múltiplas vezes sem duplicar dados.
- **Ações:**
  1. Criar `prisma/seed.ts` com `upsert` para cada entidade na ordem: Categorias → Usuários → Ocorrências → Histórico → Confirmações → Resolution → ResolutionValidation
  2. Senhas com `bcryptjs.hashSync('Citizen@123', 10)` e `bcryptjs.hashSync('Admin@123', 10)`
  3. Incluir `neighborhood` em todas as ocorrências de seed
  4. Ocorrência 5 (`CONTESTADA`): criar `ResolutionValidation` com `decision: AINDA_EXISTE` e `justification` preenchido
  5. Ocorrência 6 (`VALIDADA`): criar 2 `ResolutionValidation` com `decision: RESOLVIDO` de usuários distintos (não o autor nem o admin)
- **Critério de conclusão:** `npx prisma db seed` → `Seed concluído.` sem erros; `npx prisma db seed` executado novamente → mesmo resultado sem erros de unicidade.

---

### CHECKPOINT — FASE 2

| # | Verificação | Comando | Esperado |
|---|---|---|---|
| 1 | Schema válido | `npx prisma validate` | `The schema at ... is valid` |
| 2 | Migration aplicada | `npx prisma migrate status` | `All migrations have been applied` |
| 3 | Seed executa | `npx prisma db seed` | `Seed concluído.` sem erros |
| 4 | Seed é idempotente | `npx prisma db seed` (segunda vez) | Sem erros de unicidade |
| 5 | Dados visíveis | `npx prisma studio` | 7 tabelas com dados; `Occurrence` com campo `neighborhood` |
| 6 | 7 modelos existem | Prisma Studio | User, Category, Occurrence, OccurrenceConfirmation, OccurrenceHistory, Resolution, ResolutionValidation |

> **PARE.**
> Não avance para a Fase 3.
> Execute cada verificação acima e aguarde autorização explícita.

---

## FASE 3 — Autenticação e Middleware

### Objetivo
Ao final desta fase devem existir:
- `POST /auth/register` → 201 com `{ user, token }`, senha hasheada, role `CITIZEN`
- `POST /auth/login` → 200 com `{ user, token }`, ou 401 com mensagem
- `GET /auth/me` → 200 com dados do usuário, ou 401 sem token
- Middlewares `authenticate` e `authorize` funcionando em qualquer rota

### Pré-requisitos
- Fase 2 concluída e checkpoint aprovado

---

### 3.1 Middlewares de autenticação

#### T-3.1.1 — Criar middleware authenticate [PENDENTE]
- **Objetivo:** Verificar JWT no header `Authorization: Bearer <token>`, injetar `req.user = { id, role }` ou retornar 401.
- **Dependência:** T-2.1.2
- **Arquivos:** `src/middlewares/authenticate.ts`
- **Ações:**
  1. Extrair token do header; retornar 401 se ausente
  2. `jwt.verify(token, env.JWT_SECRET)` em bloco try/catch; retornar 401 se inválido ou expirado
  3. Injetar `req.user` com `{ id: string, role: Role }`
  4. Adicionar tipagem: `declare global { namespace Express { interface Request { user?: { id: string; role: Role } } } }`
- **Critério de conclusão:** Revisar código: cobrir ausência de header, token malformado e token expirado.

#### T-3.1.2 — Criar middleware authorize [PENDENTE]
- **Objetivo:** Factory `authorize('ADMIN')` que retorna 403 se `req.user.role` não corresponder.
- **Dependência:** T-3.1.1
- **Arquivos:** `src/middlewares/authorize.ts`
- **Ações:**
  1. Criar `authorize(...roles: Role[])` retornando middleware que verifica `req.user?.role`
- **Critério de conclusão:** Revisar código: deve retornar 403 se role não incluído no array; 401 se `req.user` ausente.

---

### 3.2 Módulo de autenticação

#### T-3.2.1 — Criar auth.schema.ts (Zod) [PENDENTE]
- **Objetivo:** Schemas Zod para register e login com inferência de tipos TypeScript.
- **Dependência:** T-3.1.1
- **Arquivos:** `src/modules/auth/auth.schema.ts`
- **Ações:**
  1. `RegisterSchema`: `name` (2–100 chars), `email` (email válido), `password` (mín. 8 chars, 1 letra + 1 número via regex)
  2. `LoginSchema`: `email`, `password` (string não vazia)
- **Critério de conclusão:** Revisar código: regex de senha deve rejeitar `"12345678"` e aceitar `"Senha123"`.

#### T-3.2.2 — Criar auth.service.ts [PENDENTE]
- **Objetivo:** Lógica de registro (hash de senha, criar User) e login (verificar hash, gerar JWT).
- **Dependência:** T-3.2.1
- **Arquivos:** `src/modules/auth/auth.service.ts`
- **Ações:**
  1. `register({ name, email, password })`: checar email duplicado → 409; `bcryptjs.hash(password, 10)`; `prisma.user.create`; `jwt.sign({ id, role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN })`; retornar `{ user (sem passwordHash), token }`
  2. `login({ email, password })`: buscar user; `bcryptjs.compare`; retornar 401 se falhar; gerar token; retornar `{ user, token }`
  3. `me(userId)`: `prisma.user.findUnique`; retornar sem `passwordHash`
- **Critério de conclusão:** Revisar código: `passwordHash` nunca deve aparecer nos objetos retornados.

#### T-3.2.3 — Criar auth.controller.ts e auth.routes.ts [PENDENTE]
- **Objetivo:** Endpoints `/auth/register`, `/auth/login`, `/auth/me` registrados e respondendo.
- **Dependência:** T-3.2.2
- **Arquivos:** `src/modules/auth/auth.controller.ts`, `src/modules/auth/auth.routes.ts`
- **Ações:**
  1. Controller: validar body com Zod, chamar service, retornar status correto
  2. Routes: `POST /register` (público), `POST /login` (público), `GET /me` (requer `authenticate`)
  3. Registrar router em `src/app.ts` sob `/api/v1/auth`
- **Critério de conclusão:**
  ```
  curl -X POST http://localhost:3000/api/v1/auth/register \
    -H "Content-Type: application/json" \
    -d '{"name":"Teste","email":"teste@test.com","password":"Senha123"}' \
    → 201 com token
  curl -X POST http://localhost:3000/api/v1/auth/login \
    -d '{"email":"admin@resolveai.dev","password":"Admin@123"}' \
    → 200 com role: "ADMIN"
  curl http://localhost:3000/api/v1/auth/me \
    → 401
  ```

---

### CHECKPOINT — FASE 3

| # | Verificação | Comando/Método | Esperado |
|---|---|---|---|
| 1 | Register novo usuário | `POST /auth/register` com dados válidos | 201 + `{ user, token }` |
| 2 | Email duplicado | `POST /auth/register` mesmo email | 409 |
| 3 | Senha fraca rejeitada | `POST /auth/register` com `"password":"12345678"` | 422 |
| 4 | Login correto | `POST /auth/login` com seed credentials | 200 + `role: "ADMIN"` para admin |
| 5 | Login errado | `POST /auth/login` com senha errada | 401 |
| 6 | /me sem token | `GET /auth/me` sem header | 401 |
| 7 | /me com token | `GET /auth/me` com token válido | 200 com dados do usuário, sem `passwordHash` |
| 8 | Rota admin bloqueada | `GET /api/v1/admin/dashboard` com token CITIZEN | 403 |

> **PARE.**
> Não avance para a Fase 4.
> Execute cada verificação acima e aguarde autorização explícita.

---

## FASE 4 — Categorias e Ocorrências

### Objetivo
Ao final desta fase devem existir:
- `GET /categories` retornando as 6 categorias do seed
- CRUD de ocorrências funcionando com filtros por `category`, `status`, `neighborhood`, `search`
- Campo `neighborhood` presente em todos os endpoints de ocorrências
- `GET /occurrences/:id` retornando `confirmationCount` e `resolution` (se existir)

### Pré-requisitos
- Fase 3 concluída e checkpoint aprovado

---

### 4.1 Categorias

#### T-4.1.1 — Criar módulo de categorias [PENDENTE]
- **Objetivo:** `GET /categories` retornando todas as categorias.
- **Dependência:** T-2.1.2
- **Arquivos:** `src/modules/categories/category.controller.ts`, `src/modules/categories/category.routes.ts`
- **Ações:**
  1. Controller: `prisma.category.findMany({ orderBy: { name: 'asc' } })`; retornar `{ data: [...] }`
  2. Route: `GET /` (público), registrar em `src/app.ts` sob `/api/v1/categories`
- **Critério de conclusão:** `curl http://localhost:3000/api/v1/categories` → `{ "data": [...] }` com 6 categorias, cada uma com `id`, `name`, `slug`.

---

### 4.2 Módulo de ocorrências

#### T-4.2.1 — Criar occurrence.schema.ts [PENDENTE]
- **Objetivo:** Schema Zod para criação de ocorrência com `neighborhood`.
- **Dependência:** T-3.2.1
- **Arquivos:** `src/modules/occurrences/occurrence.schema.ts`
- **Ações:**
  1. `CreateOccurrenceSchema`: `title` (3–200), `description` (10–2000), `categoryId` (cuid), `imageUrl?`, `latitude?` (float), `longitude?` (float), `address?`, `neighborhood?`
- **Critério de conclusão:** Revisar código: `title` com 2 chars deve falhar; `categoryId` vazio deve falhar.

#### T-4.2.2 — Criar occurrence.service.ts [PENDENTE]
- **Objetivo:** Lógica de criação, listagem (com filtros), detalhe e rota de mapa.
- **Dependência:** T-4.2.1
- **Arquivos:** `src/modules/occurrences/occurrence.service.ts`
- **Ações:**
  1. `create(data, reporterId)`: verificar `categoryId` existe → 404; `prisma.occurrence.create`; criar `OccurrenceHistory` com `previousStatus: null, newStatus: RECEBIDA, description: "Ocorrência registrada."`; retornar ocorrência criada
  2. `list({ category, status, neighborhood, search, page, limit })`: query Prisma com filtros opcionais:
     - `category`: join em Category por `slug`
     - `status`: enum direto
     - `neighborhood`: `contains` case-insensitive
     - `search`: `contains` em `title` OR `description` OR `neighborhood`
     - Paginação com `skip`/`take`; retornar `{ data, pagination }`
  3. `findById(id)`: incluir `category`, `reporter` (sem passwordHash), `confirmationCount` (_count), `resolution` mais recente
  4. `findForMap({ category, status })`: retornar apenas `id`, `title`, `status`, `latitude`, `longitude`, `category.slug`
- **Critério de conclusão:** Revisar código: `list` deve cobrir todos os 4 filtros; `findById` deve incluir `_count` para confirmações.

#### T-4.2.3 — Criar occurrence.controller.ts e occurrence.routes.ts [PENDENTE]
- **Objetivo:** Endpoints `GET /occurrences`, `POST /occurrences`, `GET /occurrences/:id`, `GET /occurrences/map` registrados.
- **Dependência:** T-4.2.2
- **Arquivos:** `src/modules/occurrences/occurrence.controller.ts`, `src/modules/occurrences/occurrence.routes.ts`
- **Ações:**
  1. Controller: validar com Zod, chamar service, formatar resposta
  2. Routes: `GET /` e `GET /map` (públicos), `POST /` (requer `authenticate`)
  3. **Atenção:** registrar `/occurrences/map` ANTES de `/occurrences/:id` para evitar que `:id` capture `"map"`
  4. Registrar router em `src/app.ts` sob `/api/v1/occurrences`
- **Critério de conclusão:**
  ```
  curl "http://localhost:3000/api/v1/occurrences?neighborhood=Centro" → lista filtrada
  curl "http://localhost:3000/api/v1/occurrences?search=buraco" → resultado por texto
  curl "http://localhost:3000/api/v1/occurrences/map" → array sem paginação
  POST /occurrences sem token → 401
  POST /occurrences com token + categoryId inválido → 404
  ```

#### T-4.2.4 — Criar GET /occurrences/:id/history [PENDENTE]
- **Objetivo:** Histórico completo de mudanças de status de uma ocorrência.
- **Dependência:** T-4.2.3
- **Arquivos:** `src/modules/occurrences/occurrence.controller.ts` (adicionar action), `src/modules/occurrences/occurrence.routes.ts`
- **Ações:**
  1. `prisma.occurrenceHistory.findMany({ where: { occurrenceId }, include: { changedBy: ... }, orderBy: { createdAt: 'asc' } })`
  2. Registrar `GET /:id/history` (público)
- **Critério de conclusão:** `curl http://localhost:3000/api/v1/occurrences/:id/history` → array com pelo menos 1 entrada para qualquer ocorrência do seed.

---

### CHECKPOINT — FASE 4

| # | Verificação | Comando | Esperado |
|---|---|---|---|
| 1 | Listar categorias | `GET /categories` | 6 categorias com `id`, `name`, `slug` |
| 2 | Listar ocorrências | `GET /occurrences` | Array paginado com `neighborhood` em cada item |
| 3 | Filtro por bairro | `GET /occurrences?neighborhood=Centro` | Apenas ocorrências do Centro |
| 4 | Filtro por categoria | `GET /occurrences?category=buracos-e-vias` | Apenas ocorrências dessa categoria |
| 5 | Busca por texto | `GET /occurrences?search=lâmpada` | Resultado relevante |
| 6 | Detalhe com resolution | `GET /occurrences/:id` (ocorrência 4 do seed — AGUARDANDO) | Campo `resolution` preenchido |
| 7 | Rota de mapa | `GET /occurrences/map` | Array plano com `latitude`, `longitude` |
| 8 | Histórico | `GET /occurrences/:id/history` | Array com entrada `RECEBIDA` |
| 9 | Criar ocorrência | `POST /occurrences` com token + body válido | 201 |
| 10 | Category inválida | `POST /occurrences` com `categoryId` inexistente | 404 |

> **PARE.**
> Não avance para a Fase 5.
> Execute cada verificação acima e aguarde autorização explícita.

---

## FASE 5 — Confirmações, Validações e Administração

### Objetivo
Ao final desta fase devem existir:
- Fluxo de confirmação comunitária completo (confirmar, remover, listar, bloqueio de auto-confirmação)
- Fluxo de validação/contestação completo com transição automática de status
- Endpoints administrativos (mudar status, registrar resolução, dashboard)
- Regra de threshold (`VALIDATION_THRESHOLD`) funcionando corretamente

### Pré-requisitos
- Fase 4 concluída e checkpoint aprovado

---

### 5.1 Confirmações

#### T-5.1.1 — Criar módulo de confirmações [PENDENTE]
- **Objetivo:** `POST /occurrences/:id/confirmations`, `DELETE /occurrences/:id/confirmations/me`, `GET /occurrences/:id/confirmations` com todas as regras de negócio.
- **Dependência:** T-4.2.3
- **Arquivos:** `src/modules/confirmations/confirmation.service.ts`, `src/modules/confirmations/confirmation.controller.ts`, `src/modules/confirmations/confirmation.routes.ts`
- **Ações:**
  1. Service `confirm(occurrenceId, userId)`: buscar ocorrência → 404 se não existir; verificar `reporterId === userId` → 400; `prisma.occurrenceConfirmation.create` → capturar erro de unicidade do banco e retornar 409; retornar `{ message, confirmationCount }`
  2. Service `remove(occurrenceId, userId)`: `prisma.occurrenceConfirmation.deleteMany`; retornar count atualizado
  3. Service `list(occurrenceId, currentUserId?)`: count + array de usuários + `confirmedByMe` (false se `currentUserId` nulo)
  4. Routes: `POST /` e `DELETE /me` (requerem `authenticate` + `authorize('CITIZEN')`), `GET /` (público)
  5. Registrar sub-rotas em `occurrence.routes.ts` ou arquivo separado
- **Critério de conclusão:**
  ```
  POST confirmar com token CITIZEN → 201 com confirmationCount
  POST confirmar de novo → 409
  POST autor confirmar própria ocorrência → 400
  DELETE remover confirmação → 200
  GET lista → { count, confirmedByMe, users }
  POST confirmar com token ADMIN → 403
  ```

---

### 5.2 Administração

#### T-5.2.1 — Criar admin.schema.ts e lógica de transições [PENDENTE]
- **Objetivo:** Schema Zod para mudança de status; mapa de transições válidas implementado no service.
- **Dependência:** T-4.2.3
- **Arquivos:** `src/modules/admin/admin.schema.ts`, `src/modules/admin/admin.service.ts`
- **Ações:**
  1. Schema: `UpdateStatusSchema` com `status` (enum `OccurrenceStatus`) e `description` (string)
  2. Service `updateStatus(occurrenceId, newStatus, description, adminId)`: buscar ocorrência; validar transição contra mapa:
     ```
     RECEBIDA → [EM_ANALISE]
     EM_ANALISE → [EM_EXECUCAO]
     CONTESTADA → [EM_ANALISE, EM_EXECUCAO]
     ```
     Retornar 422 se inválida; criar `OccurrenceHistory`; `prisma.occurrence.update`
  3. **Decisão arquitetural:** A transição `EM_EXECUCAO → AGUARDANDO_VALIDACAO` é feita exclusivamente pelo endpoint de registro de resolução (POST /admin/occurrences/:id/resolution), não por este endpoint. Isso evita que o admin pule a etapa de evidência fotográfica.
- **Critério de conclusão:** Revisar código: todas as transições inválidas devem lançar `AppError` com 422.

#### T-5.2.2 — Criar endpoint de registro de resolução [PENDENTE]
- **Objetivo:** `POST /admin/occurrences/:id/resolution` cria nova `Resolution` e move ocorrência para `AGUARDANDO_VALIDACAO`.
- **Dependência:** T-5.2.1
- **Arquivos:** `src/modules/admin/admin.service.ts` (adicionar), `src/modules/admin/admin.schema.ts`
- **Ações:**
  1. Schema: `CreateResolutionSchema` com `description` (string) e `evidenceImageUrl?` (string)
  2. Service `registerResolution(occurrenceId, data, adminId)`: verificar status === `EM_EXECUCAO` → 400 se não; `prisma.resolution.create`; `prisma.occurrence.update({ status: AGUARDANDO_VALIDACAO })`; criar `OccurrenceHistory`; retornar `{ resolutionId, occurrenceStatus }`
- **Critério de conclusão:**
  ```
  POST /admin/occurrences/:id/resolution com ocorrência em EM_EXECUCAO → 201
  Mesma requisição com ocorrência em RECEBIDA → 400
  GET /occurrences/:id após → status = AGUARDANDO_VALIDACAO, resolution preenchido
  ```

#### T-5.2.3 — Criar admin.controller.ts, admin.routes.ts e dashboard [PENDENTE]
- **Objetivo:** Todos os endpoints admin registrados; dashboard retornando KPIs reais do banco.
- **Dependência:** T-5.2.2
- **Arquivos:** `src/modules/admin/admin.controller.ts`, `src/modules/admin/admin.routes.ts`
- **Ações:**
  1. Routes (todas com `authenticate` + `authorize('ADMIN')`):
     - `GET /occurrences` — listar com filtros (reusar `OccurrenceService.list`)
     - `PATCH /occurrences/:id/status`
     - `POST /occurrences/:id/resolution`
     - `GET /occurrences/contested` — listar `CONTESTADA` incluindo último voto `AINDA_EXISTE` com `justification`
     - `GET /dashboard` — `{ total, byStatus, byCategory }`
  2. Dashboard: `prisma.occurrence.groupBy({ by: ['status'], _count: true })`
  3. Registrar em `src/app.ts` sob `/api/v1/admin`
- **Critério de conclusão:**
  ```
  GET /admin/dashboard com token ADMIN → { total, byStatus, byCategory }
  GET /admin/occurrences?search=Centro → ocorrências do bairro Centro
  PATCH /admin/occurrences/:id/status com transição inválida → 422
  GET /admin/occurrences/contested → lista com campo justification
  ```

---

### 5.3 Validações

#### T-5.3.1 — Criar validation.service.ts com regra de threshold [PENDENTE]
- **Objetivo:** Lógica central de validação — contar votos independentes, aplicar threshold, disparar transição automática de status.
- **Dependência:** T-5.2.2
- **Arquivos:** `src/modules/validations/validation.service.ts`, `src/modules/validations/validation.schema.ts`
- **Decisão arquitetural:** A regra de threshold é centralizada exclusivamente aqui. Nenhum outro módulo replica esta lógica. Votos de `reporterId` e `adminId` (da Resolution ativa) são excluídos da contagem independente.
- **Ações:**
  1. Schema: `CreateValidationSchema` com `decision` (enum), `justification?` — validar que `justification` é obrigatório quando `decision === AINDA_EXISTE`
  2. Service `vote(occurrenceId, userId, data)`:
     - Buscar ocorrência → 404 se não existir; verificar `status === AGUARDANDO_VALIDACAO` → 400
     - Buscar resolução ativa (mais recente por `createdAt`)
     - Verificar `userId !== occurrence.reporterId` → 400 ("autor não pode validar")
     - `prisma.resolutionValidation.create` → capturar unicidade → 409
     - **Se `decision === AINDA_EXISTE`**: `prisma.occurrence.update({ status: CONTESTADA })`; criar histórico; retornar imediatamente
     - **Se `decision === RESOLVIDO`**: contar votos `RESOLVIDO` onde `userId NOT IN [reporterId, resolution.adminId]`; se `count >= VALIDATION_THRESHOLD` → `prisma.occurrence.update({ status: VALIDADA })`; criar histórico
     - Retornar `{ message, occurrenceStatus }`
  3. Service `getVoteSummary(occurrenceId, currentUserId?)`: buscar resolução ativa; contar por decision; retornar `{ resolutionId, totalVotes, resolvidoCount, aindaExisteCount, threshold, votedByMe, myDecision }`
- **Critério de conclusão:** Testes unitários (ver T-5.3.2).

#### T-5.3.2 — Escrever testes unitários do ValidationService [PENDENTE]
- **Objetivo:** Cobrir os casos críticos da regra de threshold sem banco de dados.
- **Dependência:** T-5.3.1
- **Arquivos:** `tests/unit/validation.service.test.ts`
- **Ações:**
  1. Mockar `prisma` com `vi.mock`
  2. Cenários obrigatórios:
     - 1 voto RESOLVIDO (threshold=2) → status permanece AGUARDANDO_VALIDACAO
     - 2 votos RESOLVIDO de cidadãos independentes → status vira VALIDADA
     - 1 voto AINDA_EXISTE → status vira CONTESTADA imediatamente
     - Autor tentando votar → lança AppError 400
     - Voto duplicado (unicidade) → lança AppError 409
     - Voto de `adminId` não conta para threshold → 2 votos (admin + cidadão) não triggeram VALIDADA
- **Critério de conclusão:** `npm test` → `6 passed` (ou mais).

#### T-5.3.3 — Criar validation.controller.ts e validation.routes.ts [PENDENTE]
- **Objetivo:** Endpoints `POST /occurrences/:id/validations` e `GET /occurrences/:id/validations` registrados.
- **Dependência:** T-5.3.1
- **Arquivos:** `src/modules/validations/validation.controller.ts`, `src/modules/validations/validation.routes.ts`
- **Ações:**
  1. `POST /` requer `authenticate` + `authorize('CITIZEN')`
  2. `GET /` público — retorna summary com `votedByMe` e `myDecision`
  3. Registrar sub-rotas em `occurrence.routes.ts`
- **Critério de conclusão:**
  ```
  POST com decision: AINDA_EXISTE sem justification → 400
  POST com token CITIZEN (não autor) → 201
  POST segundo voto do mesmo usuário → 409
  POST com token ADMIN → 403
  Dois votos RESOLVIDO independentes → GET /occurrences/:id retorna status VALIDADA
  Um voto AINDA_EXISTE → GET /occurrences/:id retorna status CONTESTADA
  GET /occurrences/:id/validations → { resolvidoCount, aindaExisteCount, votedByMe }
  ```

---

### CHECKPOINT — FASE 5

| # | Verificação | Método | Esperado |
|---|---|---|---|
| 1 | Confirmar ocorrência | `POST /occurrences/:id/confirmations` (CITIZEN) | 201 com confirmationCount |
| 2 | Auto-confirmação bloqueada | `POST` pelo autor | 400 |
| 3 | Confirmação duplicada | `POST` mesmo usuário | 409 |
| 4 | Remover confirmação | `DELETE /occurrences/:id/confirmations/me` | 200 |
| 5 | Admin muda status | `PATCH /admin/occurrences/:id/status` RECEBIDA→EM_ANALISE | 200 |
| 6 | Transição inválida | `PATCH` EM_ANALISE→VALIDADA | 422 |
| 7 | Registrar resolução | `POST /admin/occurrences/:id/resolution` (EM_EXECUCAO) | 201; status=AGUARDANDO_VALIDACAO |
| 8 | Contestação | `POST /occurrences/:id/validations` AINDA_EXISTE | 201; status=CONTESTADA |
| 9 | Validação threshold | 2 votos RESOLVIDO independentes | status=VALIDADA |
| 10 | Testes unitários | `npm test` | 6+ passed, 0 failed |
| 11 | Dashboard | `GET /admin/dashboard` | byStatus com todos os 6 status |
| 12 | Ocorrências contestadas | `GET /admin/occurrences/contested` | Inclui justification |

> **PARE.**
> Não avance para a Fase 6.
> Execute cada verificação acima e aguarde autorização explícita.

---

## FASE 6 — Upload, Usuários e Integração Final

### Objetivo
Ao final desta fase devem existir:
- Upload de imagens funcionando com validação de tipo e tamanho
- Imagens servidas como estáticos em `/uploads/:filename`
- `GET /users/me/occurrences` e `GET /users/me/confirmations` respondendo
- Suite de testes de integração cobrindo auth, ocorrências e validações
- `npx prisma db seed` recriando o estado completo da demo

### Pré-requisitos
- Fase 5 concluída e checkpoint aprovado

---

### 6.1 Upload de imagens

#### T-6.1.1 — Criar módulo de upload com Multer [PENDENTE]
- **Objetivo:** `POST /uploads` aceita imagem, salva em `uploads/` com nome UUID, retorna URL.
- **Dependência:** T-3.2.3
- **Arquivos:** `src/modules/uploads/upload.controller.ts`, `src/modules/uploads/upload.routes.ts`
- **Ações:**
  1. Configurar Multer: `diskStorage` com `destination: 'uploads/'`, `filename: uuid + extensão original`; `fileFilter` para `image/jpeg`, `image/png`, `image/webp`; `limits.fileSize: env.UPLOAD_MAX_SIZE_MB * 1024 * 1024`
  2. Controller: retornar `{ url: "/uploads/<filename>" }`; tratar `MulterError` (413 para tamanho, 422 para tipo)
  3. Route: `POST /` com `authenticate`; registrar em `src/app.ts` sob `/api/v1/uploads`
- **Critério de conclusão:**
  ```
  POST /uploads com imagem JPEG válida → 201 com url
  GET http://localhost:3000/uploads/<filename> → imagem servida (200)
  POST /uploads com arquivo .pdf → 422
  POST /uploads com imagem > 5MB → 413
  ```

---

### 6.2 Módulo de usuário

#### T-6.2.1 — Criar módulo de usuário [PENDENTE]
- **Objetivo:** `GET /users/me/occurrences` e `GET /users/me/confirmations` para o cidadão ver seu histórico.
- **Dependência:** T-4.2.3
- **Arquivos:** `src/modules/users/user.controller.ts`, `src/modules/users/user.routes.ts`
- **Ações:**
  1. `myOccurrences(userId)`: `prisma.occurrence.findMany({ where: { reporterId: userId }, include: { category } })`
  2. `myConfirmations(userId)`: `prisma.occurrenceConfirmation.findMany({ where: { userId }, include: { occurrence: { include: { category } } } })`
  3. Routes: ambas com `authenticate`; registrar sob `/api/v1/users`
- **Critério de conclusão:** `GET /users/me/occurrences` com token → lista as ocorrências do usuário autenticado.

---

### 6.3 Testes de integração

#### T-6.3.1 — Configurar Vitest e escrever testes de integração [PENDENTE]
- **Objetivo:** Suite de integração cobrindo os fluxos críticos com banco SQLite em memória.
- **Dependência:** T-5.3.3
- **Arquivos:** `vitest.config.ts`, `tests/integration/auth.test.ts`, `tests/integration/occurrences.test.ts`, `tests/integration/validations.test.ts`
- **Decisão arquitetural:** Usar `DATABASE_URL="file::memory:?cache=shared"` para testes de integração — banco isolado por suite, sem dependência do `dev.db`.
- **Ações:**
  1. Criar `vitest.config.ts` com `environment: 'node'`
  2. `auth.test.ts`: register → 201; email duplicado → 409; login errado → 401; /me com token → 200
  3. `occurrences.test.ts`: criar → 201; listar com filtro → retorna filtrado; categoryId inválido → 404
  4. `validations.test.ts`: ciclo completo — criar ocorrência → confirmar → admin muda status → registra resolução → 2 votos RESOLVIDO → status VALIDADA
- **Critério de conclusão:** `npm test` → todos os testes passam; `0 failed`.

---

### CHECKPOINT — FASE 6 (Final)

| # | Verificação | Método | Esperado |
|---|---|---|---|
| 1 | Upload de imagem | `POST /uploads` com JPEG | 201 + url |
| 2 | Acesso à imagem | `GET /uploads/<arquivo>` | Imagem retornada (200) |
| 3 | Tipo inválido | `POST /uploads` com .pdf | 422 |
| 4 | Histórico do usuário | `GET /users/me/occurrences` | Ocorrências do usuário autenticado |
| 5 | Confirmações do usuário | `GET /users/me/confirmations` | Lista de ocorrências confirmadas |
| 6 | Todos os testes | `npm test` | 0 failed |
| 7 | Seed completo | `npx prisma db seed` após `db:reset` | Todos os 6 status representados; neighborhood presente |
| 8 | Fluxo completo | Percorrer com curl: register → criar ocorrência → confirmar → admin muda status 3x → registrar resolução → 2 votos → VALIDADA | Status final = VALIDADA |
| 9 | Fluxo de contestação | 1 voto AINDA_EXISTE → admin retoma → nova resolução → 2 votos RESOLVIDO | Status final = VALIDADA |

> **PARE.**
> Esta é a última fase.
> Execute cada verificação acima e confirme o sistema completo antes de considerar o projeto concluído.

---

## MATRIZ DE DEPENDÊNCIAS COMPLETA

| ID | Título Resumido | Predecessoras | Fase | Paralelo? | Bloqueio |
|----|---|---|---|---|---|
| T-1.1.1 | Criar package.json e instalar deps | — | 1 | Não | Nenhum |
| T-1.1.2 | Configurar TypeScript | T-1.1.1 | 1 | Não | Nenhum |
| T-1.1.3 | Scripts package.json | T-1.1.2 | 1 | Não | Nenhum |
| T-1.2.1 | .env.example e .gitignore | T-1.1.1 | 1 | Sim (c/ T-1.1.2) | Nenhum |
| T-1.2.2 | src/config/env.ts | T-1.2.1 | 1 | Não | Nenhum |
| T-1.2.3 | AppError e errorHandler | T-1.2.2 | 1 | Não | Nenhum |
| T-1.2.4 | src/app.ts e server.ts | T-1.2.3 | 1 | Não | Nenhum |
| T-2.1.1 | Schema Prisma completo | T-1.1.1 | 2 | Não | CRÍTICO: neighborhood + @@unique antes de migrate |
| T-2.1.2 | Migration inicial | T-2.1.1 | 2 | Não | Nenhum |
| T-2.2.1 | Seed de demonstração | T-2.1.2 | 2 | Não | Nenhum |
| T-3.1.1 | Middleware authenticate | T-2.1.2 | 3 | Não | Nenhum |
| T-3.1.2 | Middleware authorize | T-3.1.1 | 3 | Não | Nenhum |
| T-3.2.1 | auth.schema.ts | T-3.1.1 | 3 | Sim (c/ T-3.1.2) | Nenhum |
| T-3.2.2 | auth.service.ts | T-3.2.1 | 3 | Não | Nenhum |
| T-3.2.3 | auth.controller + routes | T-3.2.2, T-3.1.2 | 3 | Não | Nenhum |
| T-4.1.1 | Módulo de categorias | T-2.1.2 | 4 | Sim (c/ T-4.2.1) | Nenhum |
| T-4.2.1 | occurrence.schema.ts | T-3.2.1 | 4 | Sim (c/ T-4.1.1) | Nenhum |
| T-4.2.2 | occurrence.service.ts | T-4.2.1 | 4 | Não | Nenhum |
| T-4.2.3 | occurrence.controller + routes | T-4.2.2 | 4 | Não | Nenhum |
| T-4.2.4 | GET history | T-4.2.3 | 4 | Não | Nenhum |
| T-5.1.1 | Módulo de confirmações | T-4.2.3 | 5 | Sim (c/ T-5.2.1) | Nenhum |
| T-5.2.1 | admin.schema + transições | T-4.2.3 | 5 | Sim (c/ T-5.1.1) | Nenhum |
| T-5.2.2 | Endpoint de resolução | T-5.2.1 | 5 | Não | Nenhum |
| T-5.2.3 | admin.controller + dashboard | T-5.2.2 | 5 | Não | Nenhum |
| T-5.3.1 | validation.service + threshold | T-5.2.2 | 5 | Sim (c/ T-5.2.3) | Nenhum |
| T-5.3.2 | Testes unitários threshold | T-5.3.1 | 5 | Não | Nenhum |
| T-5.3.3 | validation.controller + routes | T-5.3.1 | 5 | Não | Nenhum |
| T-6.1.1 | Módulo de upload Multer | T-3.2.3 | 6 | Sim (c/ T-6.2.1) | Nenhum |
| T-6.2.1 | Módulo de usuário | T-4.2.3 | 6 | Sim (c/ T-6.1.1) | Nenhum |
| T-6.3.1 | Testes de integração | T-5.3.3 | 6 | Não | Nenhum |

---

*TASKS.md v1.0 | MeuPrefeito (ResolveAI Backend) | 2026-12-09*
