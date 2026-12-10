# MeuPrefeito — API Backend

API REST para a plataforma **ResolveAI / MeuPrefeito**, que permite cidadãos registrarem ocorrências urbanas (buracos, iluminação, lixo etc.), acompanharem o andamento e validarem as resoluções registradas pela prefeitura.

---

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Runtime | Node.js 20 |
| Linguagem | TypeScript 7 |
| Framework | Express 5 |
| ORM | Prisma 7 (driver libsql) |
| Banco de dados | SQLite (via libSQL) |
| Autenticação | JWT (jsonwebtoken) |
| Validação | Zod 4 |
| Upload | Multer |
| Testes | Vitest 5 + Supertest |

---

## Pré-requisitos

- Node.js 20+
- npm 10+

---

## Instalação e execução

```bash
# 1. Clone o repositório
git clone <url-do-repositorio>
cd MeuPrefeito

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# Edite .env com seus valores (veja seção Variáveis de Ambiente)

# 4. Aplique as migrations ao banco
npx prisma migrate deploy

# 5. (Opcional) Popule o banco com dados iniciais
npm run db:seed

# 6. Inicie o servidor em desenvolvimento
npm run dev
```

O servidor sobe em `http://localhost:3000` (ou na porta definida em `PORT`).

---

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Servidor com hot-reload via tsx |
| `npm run build` | Compila TypeScript para `dist/` |
| `npm start` | Executa o build compilado |
| `npm test` | Roda todos os testes (Vitest) |
| `npm run test:watch` | Testes em modo watch |
| `npm run db:seed` | Executa o seed do banco |
| `npm run db:reset` | Recria o banco e executa o seed |

---

## Variáveis de ambiente

Copie `.env.example` para `.env` e ajuste os valores:

```env
PORT=3000
NODE_ENV=development

# Caminho do banco SQLite
DATABASE_URL="file:./dev.db"

# Segredo para assinar os JWTs — troque em produção
JWT_SECRET=resolveai_secret_key_mude_em_producao
JWT_EXPIRES_IN=7d

# Número mínimo de votos "RESOLVIDO" independentes para validar uma ocorrência
VALIDATION_THRESHOLD=2

# Tamanho máximo de upload em MB
UPLOAD_MAX_SIZE_MB=5
```

---

## Papéis de usuário

| Role | Descrição |
|---|---|
| `CITIZEN` | Papel padrão ao registrar. Pode criar e confirmar ocorrências e votar em validações. |
| `ADMIN` | Acesso ao painel administrativo. Atualiza status, registra resoluções e consulta o dashboard. |

---

## Fluxo de status de uma ocorrência

```
RECEBIDA → EM_ANALISE → EM_EXECUCAO → AGUARDANDO_VALIDACAO
                                              │
                              ┌───────────────┴───────────────┐
                         VALIDADA                        CONTESTADA
                                                              │
                                              ┌───────────────┘
                                        EM_ANALISE / EM_EXECUCAO
```

- **Admin** avança o status manualmente até `EM_EXECUCAO`.
- Ao registrar uma **resolução**, o status vai automaticamente para `AGUARDANDO_VALIDACAO`.
- **Cidadãos** votam `RESOLVIDO` ou `AINDA_EXISTE`. O autor da ocorrência e o admin que registrou a resolução não podem votar.
- Ao atingir `VALIDATION_THRESHOLD` votos `RESOLVIDO` independentes → `VALIDADA`.
- Qualquer voto `AINDA_EXISTE` → `CONTESTADA` imediatamente.

---

## Endpoints da API

Base URL: `/api/v1`

### Saúde

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/health` | — | Verifica se a API está no ar |

---

### Autenticação — `/auth`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| POST | `/auth/register` | — | Registra novo usuário (role `CITIZEN`) |
| POST | `/auth/login` | — | Autentica e retorna JWT |
| GET | `/auth/me` | Bearer | Retorna dados do usuário autenticado |

**POST /auth/register**
```json
{
  "name": "João Silva",
  "email": "joao@email.com",
  "password": "Senha@123"
}
```

**POST /auth/login**
```json
{
  "email": "joao@email.com",
  "password": "Senha@123"
}
```

---

### Categorias — `/categories`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/categories` | Bearer | Lista todas as categorias |

---

### Ocorrências — `/occurrences`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/occurrences` | — | Lista ocorrências com paginação e filtros |
| POST | `/occurrences` | Bearer | Cria nova ocorrência |
| GET | `/occurrences/map` | — | Lista ocorrências para exibição no mapa |
| GET | `/occurrences/:id` | — | Busca ocorrência por ID |
| GET | `/occurrences/:id/history` | — | Histórico de status da ocorrência |

**Query params em GET /occurrences:**

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `category` | string | Slug da categoria |
| `status` | string | Status da ocorrência |
| `neighborhood` | string | Bairro (busca parcial) |
| `search` | string | Busca em título, descrição e bairro |
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20, máx: 100) |

**POST /occurrences:**
```json
{
  "title": "Buraco na Rua das Flores",
  "description": "Buraco de aproximadamente 1 metro na faixa de pedestre.",
  "categoryId": "<id-da-categoria>",
  "neighborhood": "Centro",
  "address": "Rua das Flores, 450",
  "latitude": -23.5505,
  "longitude": -46.6333,
  "imageUrl": "https://..."
}
```

---

### Confirmações — `/occurrences/:occurrenceId/confirmations`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/occurrences/:id/confirmations` | — | Lista confirmações da ocorrência |
| POST | `/occurrences/:id/confirmations` | Bearer (CITIZEN) | Confirma que o problema existe |
| DELETE | `/occurrences/:id/confirmations/me` | Bearer (CITIZEN) | Remove confirmação do usuário |

---

### Validações — `/occurrences/:occurrenceId/validations`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/occurrences/:id/validations` | — | Resumo dos votos de validação |
| POST | `/occurrences/:id/validations` | Bearer (CITIZEN) | Vota na validação da resolução |

**POST /occurrences/:id/validations:**
```json
{
  "decision": "RESOLVIDO"
}
```
```json
{
  "decision": "AINDA_EXISTE",
  "justification": "O buraco ainda está lá, verifiquei pessoalmente hoje."
}
```

> `justification` é **obrigatório** quando `decision` é `AINDA_EXISTE`.

---

### Administração — `/admin` *(requer role ADMIN)*

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/admin/dashboard` | Bearer (ADMIN) | Contagens e métricas gerais |
| GET | `/admin/occurrences` | Bearer (ADMIN) | Lista todas as ocorrências |
| GET | `/admin/occurrences/contested` | Bearer (ADMIN) | Lista ocorrências contestadas |
| PATCH | `/admin/occurrences/:id/status` | Bearer (ADMIN) | Atualiza status da ocorrência |
| POST | `/admin/occurrences/:id/resolution` | Bearer (ADMIN) | Registra resolução (move para `AGUARDANDO_VALIDACAO`) |

**PATCH /admin/occurrences/:id/status:**
```json
{
  "status": "EM_ANALISE",
  "description": "Ocorrência em análise pela equipe técnica."
}
```

Transições permitidas:
- `RECEBIDA` → `EM_ANALISE`
- `EM_ANALISE` → `EM_EXECUCAO`
- `CONTESTADA` → `EM_ANALISE` ou `EM_EXECUCAO`

**POST /admin/occurrences/:id/resolution:**
```json
{
  "description": "Buraco reparado pela equipe de pavimentação.",
  "evidenceImageUrl": "https://..."
}
```

---

### Upload — `/uploads`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| POST | `/uploads` | Bearer | Faz upload de imagem (JPEG, PNG ou WebP) |

Envio via `multipart/form-data`, campo `file`. Retorna a URL pública do arquivo salvo em `/uploads/<uuid>.<ext>`.

Tamanho máximo configurável via `UPLOAD_MAX_SIZE_MB` (padrão: 5 MB).

---

### Usuário — `/users`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/users/me/occurrences` | Bearer | Lista ocorrências registradas pelo usuário autenticado |
| GET | `/users/me/confirmations` | Bearer | Lista confirmações feitas pelo usuário autenticado |

---

## Estrutura de pastas

```
src/
├── config/          # Variáveis de ambiente (env.ts)
├── lib/             # Singleton do Prisma
├── middlewares/     # authenticate, authorize, errorHandler
├── modules/
│   ├── auth/        # Login, registro, /me
│   ├── categories/  # Listagem de categorias
│   ├── occurrences/ # CRUD de ocorrências e mapa
│   ├── confirmations/ # Confirmações por cidadãos
│   ├── validations/ # Votação de resolução
│   ├── admin/       # Painel admin
│   ├── uploads/     # Upload de imagens
│   └── users/       # Histórico do usuário
├── shared/errors/   # AppError
└── app.ts           # Registra rotas e middlewares

prisma/
├── schema.prisma    # Modelos e enums
├── migrations/      # Histórico de migrations
└── seed.ts          # Dados iniciais

tests/
├── globalSetup.ts   # Aplica migrations no banco de teste
├── setup.ts         # Injeta variáveis de ambiente de teste
├── unit/            # Testes unitários (serviços com mocks)
└── integration/     # Testes de integração (HTTP via Supertest)
```

---

## Testes

```bash
npm test
```

- **4 arquivos de teste**, **26 testes** no total
- Banco de testes isolado (`test.db`), criado e destruído automaticamente
- Cobertura: autenticação, ocorrências, fluxo completo de validação, transições de status admin
