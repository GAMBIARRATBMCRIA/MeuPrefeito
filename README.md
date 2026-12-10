# MeuPrefeito — API Backend e Frontend

API REST para a plataforma **ResolveAI / MeuPrefeito**, que permite cidadãos registrarem ocorrências urbanas (buracos, iluminação, lixo etc.), acompanharem o andamento e validarem as resoluções registradas pela prefeitura.

O repositório tem duas partes:

- **Backend:** a API, na raiz.
- **Frontend:** em [`frontend/`](frontend/README.md), uma SPA em Preact + Vite com o app do cidadão e o painel administrativo.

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
| Frontend | Preact 11 + Vite 8 + TypeScript |
| Estilo | Tailwind CSS v4 |
| Roteamento e estado (frontend) | wouter-preact (rotas por hash) e @preact/signals |
| Mapas | Leaflet (OpenStreetMap) |
| Testes E2E | playwright-core, no Google Chrome instalado |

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

### Frontend

Com a API rodando, abra outro terminal:

```bash
cd frontend
npm install
npm run dev
```

O app abre em `http://localhost:5173`. O Vite encaminha `/api` e `/uploads` para a API em `http://localhost:3000`, então não é preciso configurar CORS.

Se a API estiver em outra porta, crie `frontend/.env.local` com o novo endereço:

```
VITE_PROXY_TARGET=http://localhost:3010
```

Para subir a API em outra porta: `PORT=3010 npm run dev`.

### Acessar pelo celular (mesma rede Wi-Fi)

```bash
cd frontend
npx vite --host
```

Abra no celular o endereço que aparece na linha `Network`, por exemplo `http://192.168.0.10:5173`.

- **Se não abrir,** libere a porta no Firewall do Windows. Rode no PowerShell como Administrador:

  ```powershell
  New-NetFirewallRule -DisplayName "MeuPrefeito Vite" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow -Profile Private
  ```

- **GPS:** o botão "Usar GPS atual" só funciona em HTTPS ou `localhost`. Pelo IP, marque o local no mapa.

### Contas do seed

| Perfil | E-mail | Senha |
|---|---|---|
| Admin | `admin@resolveai.dev` | `Admin@123` |
| Cidadão | `maria@`, `joao@`, `ana@`, `pedro@resolveai.dev` | `Citizen@123` |

O painel administrativo fica em `http://localhost:5173/#/admin`.

### Build de produção do frontend

Crie `frontend/.env.production.local` (não versionado):

```
VITE_API_URL=http://localhost:3000/api/v1
VITE_ASSET_BASE=http://localhost:3000
```

Depois gere e sirva o build:

```bash
cd frontend
npm run build
npm run preview   # serve dist/ em http://localhost:4173
```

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

Scripts do frontend (rodar dentro de `frontend/`):

| Comando | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento em `:5173` (`-- --host` para acessar pela rede) |
| `npm run build` | Checa os tipos e gera `frontend/dist/` |
| `npm run preview` | Serve o build em `:4173` |
| `npm test` | Testes unitários (Vitest + jsdom) |
| `npm run typecheck` | Checagem de tipos (`tsc -b`) |
| `npm run e2e -- <url>` | Roteiro E2E no Chrome. Use **somente** com um banco descartável (veja Testes) |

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
| GET | `/categories` | — | Lista todas as categorias |

---

### Ocorrências — `/occurrences`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/occurrences` | — | Lista ocorrências com paginação e filtros |
| POST | `/occurrences` | Bearer | Cria nova ocorrência |
| GET | `/occurrences/map` | — | Lista ocorrências para exibição no mapa (`id`, `title`, `status`, `latitude`, `longitude`, `neighborhood`, `category.slug`) |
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
  "imageUrl": "/uploads/<uuid>.jpg"
}
```

`imageUrl` aceita o caminho relativo devolvido por `POST /uploads` (`/uploads/<arquivo>`) ou uma URL absoluta. O mesmo vale para `evidenceImageUrl` na resolução.

Campos calculados nas respostas:
- `confirmationCount` (number): presente em `GET /occurrences`, `GET /occurrences/:id`, `GET /admin/occurrences` e `GET /users/me/*`.
- `contestation` em `GET /occurrences/:id`: `{ justification, createdAt, user: { id, name } } | null`, vindo do voto `AINDA_EXISTE` mais recente da resolução mais recente.

---

### Confirmações — `/occurrences/:occurrenceId/confirmations`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/occurrences/:id/confirmations` | Opcional | Lista confirmações da ocorrência |
| POST | `/occurrences/:id/confirmations` | Bearer (CITIZEN) | Confirma que o problema existe |
| DELETE | `/occurrences/:id/confirmations/me` | Bearer (CITIZEN) | Remove confirmação do usuário |

Com um Bearer válido, `confirmedByMe` indica se o usuário já confirmou. Sem token (ou com token inválido), a rota responde normalmente com `confirmedByMe: false`.

---

### Validações — `/occurrences/:occurrenceId/validations`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/occurrences/:id/validations` | Opcional | Resumo dos votos de validação |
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

Com um Bearer válido, o resumo (`GET`) traz `votedByMe` e `myDecision` do usuário. Sem token, `votedByMe` é `false`.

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
  "evidenceImageUrl": "/uploads/<uuid>.jpg"
}
```

---

### Upload — `/uploads`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| POST | `/uploads` | Bearer | Faz upload de imagem (JPEG, PNG ou WebP) |

Envio via `multipart/form-data`, campo `image`. Retorna a URL pública do arquivo salvo em `/uploads/<uuid>.<ext>`.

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
├── middlewares/     # authenticate, optionalAuthenticate, authorize, errorHandler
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

frontend/
├── e2e/             # run.mjs (roteiro E2E) e shots.mjs (screenshots)
├── public/          # logo.svg, placeholder.svg
└── src/
    ├── api/         # Cliente HTTP, endpoints e tipos
    ├── store/       # Sessão, categorias e pendências de validação (signals)
    ├── lib/         # Status, formatação, GPS, redimensionamento de imagem, toast
    ├── components/  # Shells, cards, modais, mapa, timeline
    ├── pages/
    │   ├── citizen/ # Início, Explorar, Detalhe, Registrar, Entrar, Minhas, Perfil
    │   └── admin/   # Painel e modal Gerenciar
    ├── app.tsx      # Rotas e guardas
    └── styles.css   # Tema Tailwind
```

---

## Testes

```bash
npm test
```

- **5 arquivos de teste**, **32 testes** no total
- Banco de testes isolado (`test.db`), criado e destruído automaticamente
- Cobertura: autenticação, categorias públicas, ocorrências (incluindo `imageUrl` relativo e `confirmationCount`), fluxo completo de validação e contestação, `confirmedByMe`/`votedByMe` com token opcional, transições de status admin

### Testes do frontend

```bash
cd frontend
npm test            # 22 testes unitários (cliente HTTP, sessão, status, formatação)
npm run typecheck
```

### Roteiro E2E (Chrome)

O roteiro cria e altera dados. Rode-o contra um banco descartável, **nunca contra o `dev.db`**.

```bash
# Raiz: API na porta 3020 com o banco e2e.db (apague e2e.db antes para começar do zero)
export DATABASE_URL="file:./e2e.db"
npx prisma migrate deploy && npx prisma db seed
PORT=3020 npm run dev

# Outro terminal, em frontend/
VITE_PROXY_TARGET=http://localhost:3020 npx vite --port 5180
npm run e2e -- http://localhost:5180
```

O roteiro faz 90 checagens: login e cadastro, explorar (lista e mapa), registro com foto grande e GPS, confirmações, painel admin, solução com evidência, votação, contestação, expiração de sessão e acesso a rotas protegidas.

---

## Alterações no backend para o frontend

| Mudança | Detalhe |
|---|---|
| Categorias públicas | `GET /categories` não exige mais autenticação |
| `imageUrl` relativo | `imageUrl` e `evidenceImageUrl` aceitam `/uploads/arquivo.jpg`, além de URL completa |
| `confirmationCount` | Incluído na listagem de ocorrências e nos históricos do usuário |
| Token opcional | Novo middleware `optionalAuthenticate`. A leitura de confirmações e validações devolve `confirmedByMe` e `votedByMe` quando há token |
| Contestação no detalhe | `GET /occurrences/:id` devolve `resolution` e `contestation`, com o último voto "Ainda existe" e sua justificativa |
| Bairro no mapa | `GET /occurrences/map` inclui `neighborhood` |
| Testes | Novo `tests/integration/categories.test.ts` e novos casos em `occurrences` e `validations` (total: 32 testes) |
