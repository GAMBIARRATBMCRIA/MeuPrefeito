# ARQUITETURA E PLANEJAMENTO TÉCNICO — RESOLVEAI BACKEND

**Versão:** 1.1  
**Data:** 2026-12-09  
**Status:** Aguardando aprovação antes da implementação  
**Changelog v1.1:** Adicionado campo `neighborhood` ao modelo `Occurrence`; adicionado endpoint `GET /categories`; clarificado fluxo de autenticação e cadastro; `justification` obrigatório para voto `AINDA_EXISTE`.

---

## PARTE A — Diagnóstico e Decisões Técnicas

### A.1 Resumo do problema

O ResolveAI é uma API REST para gestão de ocorrências urbanas com ciclo completo:

**Registro → Confirmação comunitária → Atualização administrativa → Resolução → Validação comunitária → Contestação (se houver)**

O diferencial central é a **validação comunitária independente**: uma ocorrência só é marcada como resolvida após confirmação de cidadãos que não são o autor nem o administrador responsável. Isso precisa estar refletido na modelagem, nas regras de negócio e nos endpoints.

Contexto: demonstração acadêmica local. Sem deploy público, sem usuários reais, sem integração com sistemas externos.

---

### A.2 Stack recomendada

| Componente | Escolha | Versão |
|---|---|---|
| Runtime | Node.js | 20 LTS |
| Linguagem | TypeScript | 5.x |
| Framework | Express | 4.x |
| ORM + Migrations + Seed | Prisma | 5.x |
| Banco de dados | SQLite | (via Prisma) |
| Autenticação | JWT (`jsonwebtoken`) | 9.x |
| Validação de entrada | Zod | 3.x |
| Hash de senhas | bcryptjs | 2.x |
| Upload de arquivos | Multer | 1.x |
| Testes | Vitest + Supertest | latest |
| Documentação da API | swagger-jsdoc + swagger-ui-express | latest |

---

### A.3 Justificativa das escolhas

**Node.js + TypeScript**
Ecossistema JavaScript alinhado ao frontend (webapp). TypeScript captura erros em tempo de desenvolvimento, tornando as regras de negócio mais explícitas e legíveis para apresentação acadêmica.

**Express**
Framework mais conhecido do ecossistema Node.js. Curva de aprendizado mínima, documentação abundante. Para uma demo, clareza supera performance.

**Prisma**
ORM schema-first com geração automática de tipos TypeScript. Sistema de migrations versionadas. Seed integrado via `prisma/seed.ts`. Migração de SQLite para PostgreSQL requer apenas uma linha no `schema.prisma` — sem reescrita de código.

**SQLite**
Zero instalação. O banco é um arquivo. Elimina a necessidade de um servidor PostgreSQL rodando localmente para a demo. Prisma abstrai a diferença.

**JWT com expiração de 7 dias**
Stateless, amplamente conhecido. 7 dias de expiração evita que a sessão expire durante a apresentação.

**Zod**
Um schema Zod define o contrato de entrada e infere automaticamente o tipo TypeScript — sem duplicação. Erros de validação são detalhados e fáceis de formatar para retornar ao frontend.

---

### A.4 Premissas adotadas

1. O frontend envia o token no header `Authorization: Bearer <token>` em todas as rotas protegidas.
2. Imagens são armazenadas no diretório `uploads/` do backend e servidas via rota estática do Express (`/uploads/:filename`).
3. O threshold de validação comunitária é configurável via variável de ambiente `VALIDATION_THRESHOLD` (padrão: `2`).
4. Categorias são criadas pelo seed e não possuem CRUD administrativo no MVP.
5. Um usuário não pode confirmar a própria ocorrência.
6. Cada ciclo de resolução cria uma nova entidade `Resolution`. Se uma ocorrência é contestada e o admin re-apresenta a solução, uma nova `Resolution` é criada. As `ResolutionValidation` antigas ficam associadas à resolução anterior — o histórico está preservado.
7. `previous_status` em `OccurrenceHistory` é `null` apenas no registro de criação da ocorrência.

---

### A.5 Limitações técnicas previstas

| Limitação | Decisão |
|---|---|
| SQLite sem full-text search nativo | Busca por texto com `LIKE` — suficiente para demo |
| Sem refresh token | Token com expiração de 7 dias |
| Imagens em disco local | Adequado para demo; em produção usaria S3 |
| Sem notificações push | Fora do escopo |
| Paginação por offset/limit | Mais simples que cursor-based; adequado para o volume da demo |

---

## PARTE B — Arquitetura

### B.1 Visão geral dos componentes

```
┌────────────────────────────────────────────────────────┐
│                    Frontend (Webapp)                   │
│              React / Vue / HTML+JS                     │
└────────────────────┬───────────────────────────────────┘
                     │  HTTP/JSON
                     ▼
┌────────────────────────────────────────────────────────┐
│               Express API  (:3000)                     │
│                                                        │
│  Middlewares                                           │
│  ├── CORS                                              │
│  ├── JSON parser                                       │
│  ├── Auth (JWT verification)                           │
│  └── Error handler                                     │
│                                                        │
│  Routes / Controllers                                  │
│  ├── /api/v1/auth                                      │
│  ├── /api/v1/occurrences                               │
│  ├── /api/v1/admin                                     │
│  ├── /api/v1/users                                     │
│  └── /api/v1/uploads                                   │
│                                                        │
│  Services (regras de negócio)                          │
│  ├── AuthService                                       │
│  ├── OccurrenceService                                 │
│  ├── ConfirmationService                               │
│  ├── ResolutionService                                 │
│  ├── ValidationService                                 │
│  └── DashboardService                                  │
│                                                        │
│  Prisma Client (ORM)                                   │
└──────────────┬─────────────────┬──────────────────────┘
               │                 │
               ▼                 ▼
        ┌──────────┐      ┌───────────┐
        │  SQLite  │      │  uploads/ │
        │  .db     │      │  (disco)  │
        └──────────┘      └───────────┘
```

### B.2 Fluxo de comunicação frontend/backend

**Requisição autenticada:**
1. Frontend envia `Authorization: Bearer <jwt>` no header.
2. Middleware `authenticate` verifica o token e injeta `req.user` com `{ id, role }`.
3. Middleware `authorize('ADMIN')` rejeita a requisição com 403 se o role não for adequado.
4. Controller valida o body com Zod, chama o Service.
5. Service executa a regra de negócio via Prisma.
6. Controller retorna JSON padronizado.

**Upload de imagem:**
1. Frontend envia `multipart/form-data` para `POST /api/v1/uploads`.
2. Multer salva o arquivo em `uploads/` com nome UUID.
3. Backend retorna `{ url: "/uploads/<uuid>.jpg" }`.
4. Frontend usa a URL ao criar/atualizar ocorrências e evidências.

### B.3 Organização das responsabilidades

| Camada | Responsabilidade |
|---|---|
| **Routes** | Registrar endpoints, aplicar middlewares de rota |
| **Controllers** | Validar entrada (Zod), chamar Service, formatar resposta |
| **Services** | Regras de negócio, orquestração, transições de status |
| **Prisma** | Acesso ao banco, queries, transações |
| **Middlewares** | Autenticação, autorização, tratamento de erros |
| **Schemas (Zod)** | Contratos de entrada — tipos inferidos e usados nos controllers |

---

## PARTE C — Modelagem de Dados

### C.1 Entidades, campos e tipos

#### User
Representa os usuários do sistema.

| Campo | Tipo | Restrições |
|---|---|---|
| id | String (cuid) | PK |
| name | String | NOT NULL |
| email | String | UNIQUE, NOT NULL |
| passwordHash | String | NOT NULL |
| role | Enum(CITIZEN, ADMIN) | NOT NULL, DEFAULT CITIZEN |
| createdAt | DateTime | DEFAULT now() |
| updatedAt | DateTime | auto-update |

#### Category
Categorias de ocorrências. Criadas via seed, sem CRUD no MVP.

| Campo | Tipo | Restrições |
|---|---|---|
| id | String (cuid) | PK |
| name | String | UNIQUE, NOT NULL |
| slug | String | UNIQUE, NOT NULL |
| description | String | nullable |

#### Occurrence
Problema urbano registrado por um cidadão.

| Campo | Tipo | Restrições |
|---|---|---|
| id | String (cuid) | PK |
| title | String | NOT NULL |
| description | String | NOT NULL |
| categoryId | String | FK → Category |
| imageUrl | String | nullable |
| latitude | Float | nullable |
| longitude | Float | nullable |
| address | String | nullable |
| neighborhood | String | nullable |
| status | Enum(OccurrenceStatus) | NOT NULL, DEFAULT RECEBIDA |
| reporterId | String | FK → User |
| createdAt | DateTime | DEFAULT now() |
| updatedAt | DateTime | auto-update |

**Enum OccurrenceStatus:** `RECEBIDA | EM_ANALISE | EM_EXECUCAO | AGUARDANDO_VALIDACAO | VALIDADA | CONTESTADA`

#### OccurrenceConfirmation
Registro de "também encontrei esse problema" por outro cidadão.

| Campo | Tipo | Restrições |
|---|---|---|
| id | String (cuid) | PK |
| occurrenceId | String | FK → Occurrence |
| userId | String | FK → User |
| createdAt | DateTime | DEFAULT now() |

**Restrição de unicidade:** `@@unique([occurrenceId, userId])` — impede confirmações duplicadas.

#### OccurrenceHistory
Histórico imutável de mudanças de status e anotações administrativas.

| Campo | Tipo | Restrições |
|---|---|---|
| id | String (cuid) | PK |
| occurrenceId | String | FK → Occurrence |
| previousStatus | Enum(OccurrenceStatus) | nullable |
| newStatus | Enum(OccurrenceStatus) | NOT NULL |
| description | String | nullable |
| changedById | String | FK → User |
| createdAt | DateTime | DEFAULT now() |

**Regra:** Registros de histórico nunca são atualizados. Apenas INSERT.

#### Resolution
Solução apresentada pelo administrador. Múltiplos por ocorrência (um por ciclo).

| Campo | Tipo | Restrições |
|---|---|---|
| id | String (cuid) | PK |
| occurrenceId | String | FK → Occurrence |
| description | String | NOT NULL |
| evidenceImageUrl | String | nullable |
| adminId | String | FK → User |
| createdAt | DateTime | DEFAULT now() |

**Sem unicidade em occurrenceId**: múltiplos ciclos de resolução são permitidos. A resolução ativa é sempre a mais recente.

#### ResolutionValidation
Voto de um cidadão sobre uma resolução apresentada.

| Campo | Tipo | Restrições |
|---|---|---|
| id | String (cuid) | PK |
| resolutionId | String | FK → Resolution |
| userId | String | FK → User |
| decision | Enum(RESOLVIDO, AINDA_EXISTE) | NOT NULL |
| justification | String | nullable — obrigatório quando decision = AINDA_EXISTE |
| evidenceImageUrl | String | nullable |
| createdAt | DateTime | DEFAULT now() |

**Restrição de unicidade:** `@@unique([resolutionId, userId])` — um usuário vota uma vez por ciclo de resolução.

**Nota:** O campo `justification` serve como motivo da contestação quando `decision = AINDA_EXISTE`. O admin consulta este campo no painel de ocorrências contestadas.

---

### C.2 Diagrama ER

```mermaid
erDiagram
    User {
        string id PK
        string name
        string email
        string passwordHash
        string role
        datetime createdAt
        datetime updatedAt
    }
    Category {
        string id PK
        string name
        string slug
        string description
    }
    Occurrence {
        string id PK
        string title
        string description
        string categoryId FK
        string imageUrl
        float latitude
        float longitude
        string address
        string neighborhood
        string status
        string reporterId FK
        datetime createdAt
        datetime updatedAt
    }
    OccurrenceConfirmation {
        string id PK
        string occurrenceId FK
        string userId FK
        datetime createdAt
    }
    OccurrenceHistory {
        string id PK
        string occurrenceId FK
        string previousStatus
        string newStatus
        string description
        string changedById FK
        datetime createdAt
    }
    Resolution {
        string id PK
        string occurrenceId FK
        string description
        string evidenceImageUrl
        string adminId FK
        datetime createdAt
    }
    ResolutionValidation {
        string id PK
        string resolutionId FK
        string userId FK
        string decision
        string justification
        string evidenceImageUrl
        datetime createdAt
    }

    User ||--o{ Occurrence : "registra"
    User ||--o{ OccurrenceConfirmation : "confirma"
    User ||--o{ OccurrenceHistory : "gera"
    User ||--o{ Resolution : "registra"
    User ||--o{ ResolutionValidation : "valida"
    Category ||--o{ Occurrence : "classifica"
    Occurrence ||--o{ OccurrenceConfirmation : "recebe"
    Occurrence ||--o{ OccurrenceHistory : "possui"
    Occurrence ||--o{ Resolution : "possui"
    Resolution ||--o{ ResolutionValidation : "recebe"
```

---

### C.3 Relacionamentos e integridade referencial

| Relação | Tipo | Cascade |
|---|---|---|
| Occurrence → User (reporter) | N:1 | RESTRICT (não deletar user com ocorrências) |
| Occurrence → Category | N:1 | RESTRICT |
| OccurrenceConfirmation → Occurrence | N:1 | CASCADE DELETE |
| OccurrenceConfirmation → User | N:1 | RESTRICT |
| OccurrenceHistory → Occurrence | N:1 | CASCADE DELETE |
| OccurrenceHistory → User | N:1 | RESTRICT |
| Resolution → Occurrence | N:1 | RESTRICT |
| Resolution → User (admin) | N:1 | RESTRICT |
| ResolutionValidation → Resolution | N:1 | CASCADE DELETE |
| ResolutionValidation → User | N:1 | RESTRICT |

---

## PARTE D — Regras de Negócio

### D.1 Criação de ocorrências

- Apenas usuários com role `CITIZEN` ou `ADMIN` autenticados podem criar ocorrências.
- Status inicial sempre `RECEBIDA`.
- Ao criar, registrar entrada em `OccurrenceHistory` com `previousStatus: null`, `newStatus: RECEBIDA`.
- `latitude` e `longitude` são opcionais (nem todo dispositivo disponibiliza GPS).
- `imageUrl` é opcional; se fornecida, deve apontar para um arquivo já armazenado via endpoint de upload.

### D.2 Confirmação comunitária

- Apenas cidadãos autenticados podem confirmar.
- O autor da ocorrência (`reporterId`) não pode confirmar a própria ocorrência — retornar erro 400.
- Um mesmo usuário não pode confirmar a mesma ocorrência duas vezes — a restrição `@@unique([occurrenceId, userId])` garante isso no banco; o service deve retornar erro 409 antes de tentar o INSERT.
- A confirmação não altera o status da ocorrência.
- O cidadão pode remover sua própria confirmação (`DELETE /occurrences/:id/confirmations/me`).

### D.3 Transições de status

Apenas o admin pode alterar status. As transições válidas são:

```
RECEBIDA       → EM_ANALISE
EM_ANALISE     → EM_EXECUCAO
EM_EXECUCAO    → AGUARDANDO_VALIDACAO  (via endpoint de registro de solução)
AGUARDANDO_VALIDACAO → CONTESTADA      (automaticamente, via validação com AINDA_EXISTE)
AGUARDANDO_VALIDACAO → VALIDADA        (automaticamente, ao atingir VALIDATION_THRESHOLD votos RESOLVIDO independentes)
CONTESTADA     → EM_ANALISE
CONTESTADA     → EM_EXECUCAO
```

Qualquer tentativa de transição inválida retorna erro 422 com mensagem descritiva.

Toda transição gera um registro em `OccurrenceHistory`.

### D.4 Registro de solução (admin)

- Apenas admin pode registrar solução.
- A ocorrência deve estar em `EM_EXECUCAO` para registrar uma solução.
- Ao registrar: criar nova entidade `Resolution`, alterar status para `AGUARDANDO_VALIDACAO`, registrar histórico.
- Não alterar status para `VALIDADA` diretamente.
- Se a ocorrência estava `CONTESTADA` e o admin re-apresenta solução, o fluxo correto é: admin muda para `EM_EXECUCAO` → depois registra nova solução (cria nova `Resolution`).

### D.5 Validação da resolução

A validação comunitária distingue dois votos possíveis:

- `RESOLVIDO`: cidadão confirma que o problema foi resolvido.
- `AINDA_EXISTE`: cidadão contesta, afirmando que o problema persiste.

**Regras de quem pode votar:**
- A ocorrência deve estar em `AGUARDANDO_VALIDACAO`.
- O usuário deve estar autenticado como `CITIZEN`.
- O autor da ocorrência (`reporterId`) não conta para o threshold.
- O admin que registrou a resolução (`adminId` em `Resolution`) não conta para o threshold.
- Um usuário só pode votar uma vez por ciclo de resolução (restrição `@@unique([resolutionId, userId])`).

**Regras de transição automática:**
- Se o voto for `AINDA_EXISTE`: ocorrência vai para `CONTESTADA` imediatamente.
- Se o voto for `RESOLVIDO`: contar votos `RESOLVIDO` na resolução ativa, excluindo votos de `reporterId` e `adminId`. Se `count >= VALIDATION_THRESHOLD` (default: 2), alterar status para `VALIDADA`.

**Regra centralizada:** A lógica de contagem e transição automática fica exclusivamente no `ValidationService`, chamado pelo controller de validações. Nenhum outro endpoint replica essa lógica.

### D.6 Contestação

- Uma contestação move a ocorrência para `CONTESTADA`.
- Uma ocorrência `CONTESTADA` só sai desse estado por ação do admin (mover para `EM_ANALISE` ou `EM_EXECUCAO`).
- Votos `AINDA_EXISTE` registrados em `ResolutionValidation` ficam preservados no banco para histórico, mas não bloqueiam a ação administrativa.

### D.7 Permissões resumidas

| Ação | CITIZEN | ADMIN |
|---|---|---|
| Criar ocorrência | ✓ | ✓ |
| Confirmar ocorrência | ✓ (não a própria) | ✗ |
| Listar ocorrências | ✓ | ✓ |
| Filtrar e buscar | ✓ | ✓ (filtros extras) |
| Atualizar status | ✗ | ✓ |
| Registrar solução | ✗ | ✓ |
| Validar/contestar resolução | ✓ | ✗ |
| Ver dashboard | ✗ | ✓ |
| Listar usuários | ✗ | ✓ |

---

## PARTE E — Contrato da API

**Base URL:** `http://localhost:3000/api/v1`

**Autenticação:** `Authorization: Bearer <jwt_token>`

**Formato de erro padrão:**
```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Usuário já confirmou esta ocorrência."
  }
}
```

**Formato de erro de validação (Zod):**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos.",
    "details": [
      { "field": "title", "message": "Título é obrigatório." }
    ]
  }
}
```

---

### E.1 Autenticação

#### POST /auth/register

| Item | Detalhe |
|---|---|
| Método | POST |
| Rota | `/api/v1/auth/register` |
| Permissão | Público |
| Finalidade | Registrar novo cidadão |

**Body:**
```json
{
  "name": "Maria Silva",
  "email": "maria@email.com",
  "password": "MinhaS3nha!"
}
```

**Regras de validação:**
- `name`: 2–100 caracteres
- `email`: formato válido
- `password`: mínimo 8 caracteres, pelo menos 1 letra e 1 número

**Resposta 201:**
```json
{
  "user": { "id": "clx...", "name": "Maria Silva", "email": "maria@email.com", "role": "CITIZEN" },
  "token": "eyJ..."
}
```

**Comportamento:** O registro já retorna o token — o usuário fica autenticado imediatamente sem precisar de login separado. O `role` retornado (`CITIZEN` ou `ADMIN`) deve ser usado pelo frontend para decidir qual interface exibir.

**Erros:** 409 (email já cadastrado), 422 (dados inválidos)

---

#### POST /auth/login

| Item | Detalhe |
|---|---|
| Método | POST |
| Rota | `/api/v1/auth/login` |
| Permissão | Público |
| Finalidade | Autenticar e obter token JWT |

**Body:**
```json
{
  "email": "admin@resolveai.dev",
  "password": "Admin@123"
}
```

**Resposta 200:**
```json
{
  "user": { "id": "clx...", "name": "Admin ResolveAI", "email": "admin@resolveai.dev", "role": "ADMIN" },
  "token": "eyJ..."
}
```

**Comportamento:** O frontend deve verificar `user.role`:
- `CITIZEN` → exibir interface do cidadão
- `ADMIN` → exibir painel administrativo

**Erros:** 401 (credenciais inválidas)

---

#### GET /auth/me

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/auth/me` |
| Permissão | Autenticado |
| Finalidade | Retornar dados do usuário autenticado |

**Resposta 200:**
```json
{
  "id": "clx...",
  "name": "Maria Silva",
  "email": "maria@email.com",
  "role": "CITIZEN",
  "createdAt": "2026-01-15T10:00:00Z"
}
```

---

### E.2 Categorias

#### GET /categories

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/categories` |
| Permissão | Público |
| Finalidade | Listar todas as categorias disponíveis |

**Resposta 200:**
```json
{
  "data": [
    { "id": "clx...", "name": "Buracos e vias", "slug": "buracos-e-vias", "description": "Problemas em vias públicas e pavimentação" },
    { "id": "clx...", "name": "Iluminação pública", "slug": "iluminacao-publica", "description": null },
    { "id": "clx...", "name": "Limpeza urbana", "slug": "limpeza-urbana", "description": null },
    { "id": "clx...", "name": "Calçadas e acessibilidade", "slug": "calcadas-e-acessibilidade", "description": null },
    { "id": "clx...", "name": "Drenagem urbana", "slug": "drenagem-urbana", "description": null },
    { "id": "clx...", "name": "Espaços públicos", "slug": "espacos-publicos", "description": null }
  ]
}
```

**Uso no frontend:** Carregar no boot da aplicação. Usar `slug` para filtros de URL e exibição; usar `id` (cuid) como valor de `categoryId` no body de `POST /occurrences`.

---

### E.3 Ocorrências

#### GET /occurrences

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/occurrences` |
| Permissão | Público |
| Finalidade | Listar ocorrências com filtros e paginação |

**Query params:**

| Param | Tipo | Exemplo |
|---|---|---|
| category | string (slug) | `buracos-e-vias` |
| status | string | `RECEBIDA` |
| neighborhood | string | `Centro` |
| search | string | `buraco rua` |
| page | number | `1` |
| limit | number | `10` (max 50) |

**Resposta 200:**
```json
{
  "data": [
    {
      "id": "clx...",
      "title": "Buraco na Rua das Flores",
      "category": { "id": "...", "name": "Buracos e vias", "slug": "buracos-e-vias" },
      "status": "EM_ANALISE",
      "imageUrl": "/uploads/abc123.jpg",
      "latitude": -23.5505,
      "longitude": -46.6333,
      "address": "Rua das Flores, 100",
      "neighborhood": "Centro",
      "confirmationCount": 5,
      "reporter": { "id": "...", "name": "Maria Silva" },
      "createdAt": "2026-01-15T10:00:00Z"
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```

---

#### POST /occurrences

| Item | Detalhe |
|---|---|
| Método | POST |
| Rota | `/api/v1/occurrences` |
| Permissão | Autenticado (CITIZEN ou ADMIN) |
| Finalidade | Criar nova ocorrência |

**Body:**
```json
{
  "title": "Buraco na Rua das Flores",
  "description": "Buraco de aproximadamente 50cm na faixa de pedestres.",
  "categoryId": "clx...",
  "imageUrl": "/uploads/abc123.jpg",
  "latitude": -23.5505,
  "longitude": -46.6333,
  "address": "Rua das Flores, 100 — próximo ao semáforo",
  "neighborhood": "Centro"
}
```

**Resposta 201:**
```json
{
  "id": "clx...",
  "title": "Buraco na Rua das Flores",
  "status": "RECEBIDA",
  "createdAt": "2026-01-15T10:00:00Z"
}
```

**Erros:** 422 (dados inválidos), 404 (categoryId inexistente)

---

#### GET /occurrences/:id

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/occurrences/:id` |
| Permissão | Público |
| Finalidade | Detalhes completos de uma ocorrência |

**Resposta 200:**
```json
{
  "id": "clx...",
  "title": "Buraco na Rua das Flores",
  "description": "Buraco de aproximadamente 50cm...",
  "category": { "id": "...", "name": "Buracos e vias", "slug": "buracos-e-vias" },
  "status": "AGUARDANDO_VALIDACAO",
  "imageUrl": "/uploads/abc123.jpg",
  "latitude": -23.5505,
  "longitude": -46.6333,
  "address": "Rua das Flores, 100",
  "neighborhood": "Centro",
  "confirmationCount": 7,
  "reporter": { "id": "...", "name": "Maria Silva" },
  "resolution": {
    "id": "clx...",
    "description": "Buraco corrigido com asfalto frio.",
    "evidenceImageUrl": "/uploads/evidence456.jpg",
    "admin": { "id": "...", "name": "Admin ResolveAI" },
    "createdAt": "2026-02-01T14:00:00Z"
  },
  "createdAt": "2026-01-15T10:00:00Z",
  "updatedAt": "2026-02-01T14:05:00Z"
}
```

**Erros:** 404 (ocorrência não encontrada)

---

#### GET /occurrences/map

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/occurrences/map` |
| Permissão | Público |
| Finalidade | Dados mínimos para pins no mapa |

**Query params:** `category`, `status`

**Resposta 200:**
```json
{
  "data": [
    {
      "id": "clx...",
      "title": "Buraco na Rua das Flores",
      "status": "EM_ANALISE",
      "latitude": -23.5505,
      "longitude": -46.6333,
      "category": { "slug": "buracos-e-vias" }
    }
  ]
}
```

---

#### GET /occurrences/:id/history

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/occurrences/:id/history` |
| Permissão | Público |
| Finalidade | Histórico de mudanças de status da ocorrência |

**Resposta 200:**
```json
{
  "data": [
    {
      "previousStatus": null,
      "newStatus": "RECEBIDA",
      "description": "Ocorrência registrada.",
      "changedBy": { "id": "...", "name": "Maria Silva", "role": "CITIZEN" },
      "createdAt": "2026-01-15T10:00:00Z"
    },
    {
      "previousStatus": "RECEBIDA",
      "newStatus": "EM_ANALISE",
      "description": "Registro verificado. Encaminhado para equipe de vias.",
      "changedBy": { "id": "...", "name": "Admin ResolveAI", "role": "ADMIN" },
      "createdAt": "2026-01-16T09:00:00Z"
    }
  ]
}
```

---

### E.3 Confirmações

#### POST /occurrences/:id/confirmations

| Item | Detalhe |
|---|---|
| Método | POST |
| Rota | `/api/v1/occurrences/:id/confirmations` |
| Permissão | CITIZEN autenticado |
| Finalidade | "Também encontrei esse problema" |

**Body:** (vazio)

**Resposta 201:**
```json
{ "message": "Confirmação registrada.", "confirmationCount": 6 }
```

**Erros:** 400 (autor não pode confirmar a própria), 404 (ocorrência), 409 (já confirmou)

---

#### DELETE /occurrences/:id/confirmations/me

| Item | Detalhe |
|---|---|
| Método | DELETE |
| Rota | `/api/v1/occurrences/:id/confirmations/me` |
| Permissão | CITIZEN autenticado |
| Finalidade | Remover própria confirmação |

**Resposta 200:**
```json
{ "message": "Confirmação removida.", "confirmationCount": 5 }
```

---

#### GET /occurrences/:id/confirmations

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/occurrences/:id/confirmations` |
| Permissão | Público |
| Finalidade | Contagem e lista de confirmações |

**Resposta 200:**
```json
{
  "count": 5,
  "confirmedByMe": true,
  "users": [
    { "id": "...", "name": "João Costa" }
  ]
}
```

Nota: `confirmedByMe` retorna `false` se o usuário não estiver autenticado.

---

### E.4 Validações

#### POST /occurrences/:id/validations

| Item | Detalhe |
|---|---|
| Método | POST |
| Rota | `/api/v1/occurrences/:id/validations` |
| Permissão | CITIZEN autenticado |
| Finalidade | Validar ou contestar resolução |

**Body:**
```json
{
  "decision": "RESOLVIDO",
  "justification": "Passei no local hoje e está resolvido.",
  "evidenceImageUrl": "/uploads/proof789.jpg"
}
```

Ou:
```json
{
  "decision": "AINDA_EXISTE",
  "justification": "O buraco foi tampado mas já abriu novamente."
}
```

**Regras de validação:**
- `justification` é **obrigatório** quando `decision = AINDA_EXISTE` (motivo da contestação; exibido ao admin no painel de ocorrências contestadas).
- `justification` é opcional quando `decision = RESOLVIDO`.
- `evidenceImageUrl` é opcional em ambos os casos.

**Resposta 201:**
```json
{
  "message": "Validação registrada.",
  "occurrenceStatus": "VALIDADA"
}
```

**Erros:**
- 400: ocorrência não está em AGUARDANDO_VALIDACAO
- 400: autor da ocorrência tentando validar
- 400: `justification` ausente para voto AINDA_EXISTE
- 409: usuário já votou neste ciclo de resolução

---

#### GET /occurrences/:id/validations

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/occurrences/:id/validations` |
| Permissão | Público |
| Finalidade | Resultado da votação sobre a resolução ativa |

**Resposta 200:**
```json
{
  "resolutionId": "clx...",
  "totalVotes": 3,
  "resolvidoCount": 2,
  "aindaExisteCount": 1,
  "threshold": 2,
  "votedByMe": false,
  "myDecision": null
}
```

---

### E.5 Administração

#### GET /admin/occurrences

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/admin/occurrences` |
| Permissão | ADMIN |
| Finalidade | Listar todas as ocorrências com filtros avançados |

**Query params:** `status`, `category`, `search`, `reporterId`, `page`, `limit`

Resposta idêntica ao `GET /occurrences` porém sem restrições de visibilidade.

---

#### PATCH /admin/occurrences/:id/status

| Item | Detalhe |
|---|---|
| Método | PATCH |
| Rota | `/api/v1/admin/occurrences/:id/status` |
| Permissão | ADMIN |
| Finalidade | Atualizar situação da ocorrência |

**Body:**
```json
{
  "status": "EM_ANALISE",
  "description": "Registrado e encaminhado para equipe de vias públicas."
}
```

**Resposta 200:**
```json
{
  "id": "clx...",
  "status": "EM_ANALISE",
  "updatedAt": "2026-01-16T09:00:00Z"
}
```

**Erros:** 422 (transição inválida), 404

---

#### POST /admin/occurrences/:id/resolution

| Item | Detalhe |
|---|---|
| Método | POST |
| Rota | `/api/v1/admin/occurrences/:id/resolution` |
| Permissão | ADMIN |
| Finalidade | Registrar solução e mover para AGUARDANDO_VALIDACAO |

**Body:**
```json
{
  "description": "Buraco corrigido com asfalto frio. Equipe concluiu o serviço.",
  "evidenceImageUrl": "/uploads/evidence456.jpg"
}
```

**Resposta 201:**
```json
{
  "resolutionId": "clx...",
  "occurrenceStatus": "AGUARDANDO_VALIDACAO"
}
```

**Erros:** 400 (ocorrência não está em EM_EXECUCAO)

---

#### GET /admin/dashboard

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/admin/dashboard` |
| Permissão | ADMIN |
| Finalidade | Indicadores gerais |

**Resposta 200:**
```json
{
  "total": 24,
  "byStatus": {
    "RECEBIDA": 5,
    "EM_ANALISE": 4,
    "EM_EXECUCAO": 6,
    "AGUARDANDO_VALIDACAO": 3,
    "VALIDADA": 4,
    "CONTESTADA": 2
  },
  "byCategory": [
    { "name": "Buracos e vias", "slug": "buracos-e-vias", "count": 8 },
    { "name": "Iluminação pública", "slug": "iluminacao-publica", "count": 5 }
  ]
}
```

---

#### GET /admin/occurrences/contested

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/admin/occurrences/contested` |
| Permissão | ADMIN |
| Finalidade | Listar ocorrências contestadas aguardando análise |

Resposta: lista paginada de ocorrências com status `CONTESTADA`, incluindo o último voto `AINDA_EXISTE` com seu campo `justification` (motivo da contestação) e dados do autor do voto. O admin usa este campo para formular o parecer técnico antes de retomar a ocorrência.

---

### E.6 Usuários

#### GET /users/me/occurrences

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/users/me/occurrences` |
| Permissão | Autenticado |
| Finalidade | Ocorrências do usuário autenticado |

---

#### GET /users/me/confirmations

| Item | Detalhe |
|---|---|
| Método | GET |
| Rota | `/api/v1/users/me/confirmations` |
| Permissão | Autenticado |
| Finalidade | Ocorrências que o usuário confirmou |

---

### E.7 Upload de imagens

#### POST /uploads

| Item | Detalhe |
|---|---|
| Método | POST |
| Rota | `/api/v1/uploads` |
| Permissão | Autenticado |
| Finalidade | Enviar imagem e obter URL |

**Body:** `multipart/form-data` com campo `image`

**Restrições:** Apenas `image/jpeg`, `image/png`, `image/webp`. Máximo 5 MB.

**Resposta 201:**
```json
{ "url": "/uploads/550e8400-e29b-41d4-a716-446655440000.jpg" }
```

**Acesso à imagem:** `GET /uploads/:filename` — servido como arquivo estático pelo Express.

---

## PARTE F — Estrutura de Diretórios

```
backend/
├── prisma/
│   ├── schema.prisma          # Definição do banco, enums, relações
│   ├── migrations/            # Migrations geradas pelo Prisma
│   └── seed.ts                # Script de dados fictícios para demo
│
├── src/
│   ├── config/
│   │   └── env.ts             # Leitura e validação das variáveis de ambiente
│   │
│   ├── lib/
│   │   └── prisma.ts          # Singleton do PrismaClient
│   │
│   ├── middlewares/
│   │   ├── authenticate.ts    # Verifica JWT, injeta req.user
│   │   ├── authorize.ts       # Verifica role (ADMIN/CITIZEN)
│   │   └── errorHandler.ts    # Captura erros e formata respostas de erro
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.schema.ts     # Schemas Zod de entrada
│   │   │   └── auth.routes.ts
│   │   │
│   │   ├── occurrences/
│   │   │   ├── occurrence.controller.ts
│   │   │   ├── occurrence.service.ts
│   │   │   ├── occurrence.schema.ts
│   │   │   └── occurrence.routes.ts
│   │   │
│   │   ├── confirmations/
│   │   │   ├── confirmation.controller.ts
│   │   │   ├── confirmation.service.ts
│   │   │   └── confirmation.routes.ts
│   │   │
│   │   ├── resolutions/
│   │   │   ├── resolution.controller.ts
│   │   │   ├── resolution.service.ts
│   │   │   ├── resolution.schema.ts
│   │   │   └── resolution.routes.ts
│   │   │
│   │   ├── validations/
│   │   │   ├── validation.controller.ts
│   │   │   ├── validation.service.ts   # Contém a regra do threshold
│   │   │   ├── validation.schema.ts
│   │   │   └── validation.routes.ts
│   │   │
│   │   ├── admin/
│   │   │   ├── admin.controller.ts
│   │   │   ├── admin.service.ts
│   │   │   ├── admin.schema.ts
│   │   │   └── admin.routes.ts
│   │   │
│   │   ├── users/
│   │   │   ├── user.controller.ts
│   │   │   ├── user.service.ts
│   │   │   └── user.routes.ts
│   │   │
│   │   └── uploads/
│   │       ├── upload.controller.ts
│   │       └── upload.routes.ts
│   │
│   ├── shared/
│   │   └── errors/
│   │       └── AppError.ts     # Classe base de erro com code e statusCode
│   │
│   ├── app.ts                 # Configuração do Express (middlewares, rotas)
│   └── server.ts              # Ponto de entrada — listen na porta
│
├── uploads/                   # Imagens armazenadas localmente
│   └── .gitkeep
│
├── tests/
│   ├── unit/
│   │   ├── validation.service.test.ts   # Teste da regra de threshold
│   │   └── occurrence.service.test.ts   # Teste das transições de status
│   └── integration/
│       ├── auth.test.ts
│       ├── occurrences.test.ts
│       └── validations.test.ts
│
├── .env                       # Variáveis de ambiente (não versionar)
├── .env.example               # Template das variáveis de ambiente
├── .gitignore
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

**Responsabilidade de cada módulo:**

| Pasta/Arquivo | Responsabilidade |
|---|---|
| `prisma/schema.prisma` | Fonte da verdade do banco de dados |
| `prisma/seed.ts` | Dados fictícios reproduzíveis |
| `src/config/env.ts` | Leitura de `.env` via Zod, falha explicitamente se faltam variáveis obrigatórias |
| `src/lib/prisma.ts` | Instância única do PrismaClient |
| `src/middlewares/authenticate.ts` | JWT → `req.user` |
| `src/middlewares/errorHandler.ts` | Captura `AppError` e erros inesperados, formata JSON de erro |
| `src/modules/*/routes.ts` | Define as rotas e aplica middlewares de autenticação |
| `src/modules/*/controller.ts` | Extrai dados da requisição, chama service, retorna resposta |
| `src/modules/*/service.ts` | Regras de negócio, chama Prisma |
| `src/modules/*/schema.ts` | Schemas Zod para validação de entrada |
| `src/shared/errors/AppError.ts` | `throw new AppError('Mensagem', 409, 'CONFLICT')` |

---

## PARTE G — Estratégia de Execução

### G.1 Variáveis de ambiente (.env.example)

```
PORT=3000
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET=resolveai_secret_key_mude_em_producao
JWT_EXPIRES_IN=7d
VALIDATION_THRESHOLD=2
UPLOAD_MAX_SIZE_MB=5
```

### G.2 Instalação e execução local

```bash
# 1. Instalar dependências
npm install

# 2. Copiar variáveis de ambiente
cp .env.example .env

# 3. Criar banco e rodar migrations
npx prisma migrate dev --name init

# 4. Popular com dados de demonstração
npx prisma db seed

# 5. Iniciar servidor em desenvolvimento
npm run dev
```

### G.3 Scripts do package.json

```json
{
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "db:reset": "npx prisma migrate reset --force && npx prisma db seed",
    "db:seed": "npx prisma db seed",
    "docs": "ts-node src/generateDocs.ts"
  }
}
```

### G.4 Dados de demonstração (seed)

O seed criará:

**Usuários:**
| Nome | Email | Senha | Role |
|---|---|---|---|
| Admin ResolveAI | admin@resolveai.dev | Admin@123 | ADMIN |
| Maria Silva | maria@resolveai.dev | Citizen@123 | CITIZEN |
| João Costa | joao@resolveai.dev | Citizen@123 | CITIZEN |
| Ana Ferreira | ana@resolveai.dev | Citizen@123 | CITIZEN |
| Pedro Souza | pedro@resolveai.dev | Citizen@123 | CITIZEN |

**Categorias:**
- Buracos e vias (`buracos-e-vias`)
- Iluminação pública (`iluminacao-publica`)
- Limpeza urbana (`limpeza-urbana`)
- Calçadas e acessibilidade (`calcadas-e-acessibilidade`)
- Drenagem urbana (`drenagem-urbana`)
- Espaços públicos (`espacos-publicos`)

**Ocorrências (exemplos):**
1. `RECEBIDA` — Buraco na Rua das Flores (Maria) — bairro: Centro
2. `EM_ANALISE` — Lâmpada apagada na Av. Central (João) — bairro: Vila Nova — 3 confirmações
3. `EM_EXECUCAO` — Lixo acumulado no Parque Municipal (Ana) — bairro: Jardim Europa — 2 confirmações
4. `AGUARDANDO_VALIDACAO` — Calçada quebrada na Rua do Comércio (Pedro) — bairro: Centro — com resolução registrada
5. `CONTESTADA` — Buraco tampado mas abriu novamente (Maria) — bairro: Centro — com contestação (`justification` preenchido)
6. `VALIDADA` — Poste sem luz corrigido (João) — bairro: Vila Nova — 2 votos RESOLVIDO

### G.5 Testes

**Testes unitários** (sem banco de dados):
- `validation.service.test.ts`: verifica a regra de threshold (2 votos independentes → VALIDADA; 1 contestação → CONTESTADA; autor/admin excluídos da contagem)
- `occurrence.service.test.ts`: verifica que transições inválidas lançam `AppError`

**Testes de integração** (com banco SQLite em memória via Prisma):
- `auth.test.ts`: register, login, /me
- `occurrences.test.ts`: criar, listar, filtrar, confirmar
- `validations.test.ts`: ciclo completo de resolução e validação

### G.6 Documentação da API

Swagger UI disponível em `http://localhost:3000/api/docs` em `NODE_ENV=development`.
Configurado via `swagger-jsdoc` com comentários JSDoc nas routes ou via schema manual em `src/docs/swagger.ts`.

---

## PARTE H — Plano de Implementação

### Etapa 1 — Setup do projeto

**Objetivo:** Projeto Node.js + TypeScript com Express rodando.

**Arquivos:**
- `package.json`, `tsconfig.json`, `vitest.config.ts`
- `src/app.ts`, `src/server.ts`
- `src/config/env.ts`
- `src/middlewares/errorHandler.ts`
- `src/shared/errors/AppError.ts`
- `.env.example`, `.gitignore`

**Dependências:**
- express, typescript, ts-node-dev, @types/express, @types/node
- zod, dotenv

**Critério de aceitação:**
```bash
npm run dev
# → "Server running on port 3000"
curl http://localhost:3000/api/v1/health
# → { "status": "ok" }
```

---

### Etapa 2 — Banco de dados

**Objetivo:** Schema Prisma completo com migration executando sem erros.

**Arquivos:**
- `prisma/schema.prisma`
- `src/lib/prisma.ts`

**Dependências:** Etapa 1

**Critério de aceitação:**
```bash
npx prisma migrate dev --name init
npx prisma studio
# → Todas as tabelas visíveis e vazias
```

---

### Etapa 3 — Autenticação

**Objetivo:** Register, login e /me funcionando com JWT.

**Arquivos:**
- `src/modules/auth/auth.schema.ts`
- `src/modules/auth/auth.service.ts`
- `src/modules/auth/auth.controller.ts`
- `src/modules/auth/auth.routes.ts`
- `src/middlewares/authenticate.ts`
- `src/middlewares/authorize.ts`

**Dependências:** Etapa 2, bcryptjs, jsonwebtoken

**Critério de aceitação:**
```bash
# Register → 201 com token
# Login com senha errada → 401
# GET /auth/me sem token → 401
# GET /auth/me com token → dados do usuário
```

---

### Etapa 4 — Ocorrências (CRUD básico)

**Objetivo:** Criar, listar, buscar e filtrar ocorrências.

**Arquivos:**
- `src/modules/occurrences/`

**Dependências:** Etapa 3

**Critério de aceitação:**
```bash
# POST /occurrences → 201
# GET /occurrences → lista paginada
# GET /occurrences?category=buracos-e-vias → filtrado
# GET /occurrences?search=buraco → resultado por texto
# GET /occurrences/:id → detalhes
# GET /occurrences/map → lista com lat/lng
```

---

### Etapa 5 — Confirmações comunitárias

**Objetivo:** Confirmar, remover e listar confirmações de ocorrências.

**Arquivos:**
- `src/modules/confirmations/`

**Dependências:** Etapa 4

**Critério de aceitação:**
```bash
# POST confirmar → 201
# POST confirmar de novo → 409
# POST autor confirmar própria → 400
# DELETE remover → 200
# GET confirmações → count + lista
```

---

### Etapa 6 — Administração e histórico

**Objetivo:** Admin atualiza status com histórico preservado.

**Arquivos:**
- `src/modules/admin/`

**Dependências:** Etapa 4

**Critério de aceitação:**
```bash
# PATCH /admin/occurrences/:id/status → 200
# Transição inválida → 422
# GET /occurrences/:id/history → histórico com todos os registros
# CITIZEN tentando → 403
```

---

### Etapa 7 — Resolução e validação

**Objetivo:** Ciclo completo de resolução → validação → VALIDADA/CONTESTADA.

**Arquivos:**
- `src/modules/resolutions/`
- `src/modules/validations/`

**Dependências:** Etapa 6

**Critério de aceitação:**
```bash
# POST /admin/occurrences/:id/resolution → 201, status = AGUARDANDO_VALIDACAO
# POST /occurrences/:id/validations (RESOLVIDO por 2 cidadãos independentes) → status = VALIDADA
# POST /occurrences/:id/validations (AINDA_EXISTE) → status = CONTESTADA
# Autor tentando validar → 400
# Admin tentando validar → 403
# Voto duplicado → 409
```

---

### Etapa 8 — Upload, dashboard e seed

**Objetivo:** Upload de imagens funcionando, dashboard com dados reais, seed completo.

**Arquivos:**
- `src/modules/uploads/`
- Dashboard em `src/modules/admin/admin.service.ts`
- `prisma/seed.ts`

**Dependências:** Todas anteriores, multer

**Critério de aceitação:**
```bash
# POST /uploads → 201 com URL
# GET /uploads/arquivo.jpg → imagem servida
# GET /admin/dashboard → stats reais do banco
# npx prisma db seed → dados de demonstração criados sem erros
```

---

## PARTE I — Integração com o Frontend

### I.1 Endereço base

```
http://localhost:3000/api/v1
```

Configurar no frontend como variável de ambiente: `VITE_API_URL=http://localhost:3000/api/v1`

### I.2 Autenticação e cadastro

**Fluxo de cadastro (novo usuário):**
1. Usuário preenche formulário com `name`, `email`, `password`.
2. POST `/auth/register` → recebe `{ user, token }`.
3. Salvar `token` (localStorage) e `user` (state da aplicação).
4. Usar `user.role` para decidir qual interface renderizar.

**Fluxo de login (usuário existente):**
1. Usuário preenche `email` e `password`.
2. POST `/auth/login` → recebe `{ user, token }`.
3. Salvar `token` e `user` como acima.
4. Se `user.role === 'ADMIN'` → renderizar painel administrativo.
5. Se `user.role === 'CITIZEN'` → renderizar interface do cidadão.

**Em todas as requisições protegidas:**
```
Authorization: Bearer eyJ...
```

**Tratamento de token expirado:**
- Se a API retornar 401, limpar localStorage e redirecionar para login.
- O token expira em 7 dias (configurado por `JWT_EXPIRES_IN=7d`).

**Senhas de demo (seed):**

| Email | Senha | Role |
|---|---|---|
| admin@resolveai.dev | Admin@123 | ADMIN |
| maria@resolveai.dev | Citizen@123 | CITIZEN |
| joao@resolveai.dev | Citizen@123 | CITIZEN |
| ana@resolveai.dev | Citizen@123 | CITIZEN |
| pedro@resolveai.dev | Citizen@123 | CITIZEN |

### I.3 Formato das respostas

**Sucesso:** O objeto retornado diretamente (sem wrapper extra) ou `{ data: [...], pagination: {...} }` para listas.

**Erro:**
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Ocorrência não encontrada."
  }
}
```

**Erro de validação:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos.",
    "details": [{ "field": "title", "message": "Título é obrigatório." }]
  }
}
```

**Códigos HTTP usados:**

| Código | Significado |
|---|---|
| 200 | Sucesso em GET/PATCH/DELETE |
| 201 | Criado com sucesso |
| 400 | Regra de negócio violada |
| 401 | Não autenticado |
| 403 | Sem permissão |
| 404 | Recurso não encontrado |
| 409 | Conflito (duplicidade) |
| 422 | Dados inválidos (Zod) ou transição inválida |
| 500 | Erro interno (não esperado) |

### I.4 Upload de imagens

**Fluxo no frontend:**

1. Usuário seleciona arquivo `<input type="file" accept="image/*">`.
2. Frontend envia `multipart/form-data` para `POST /api/v1/uploads` com campo `image`.
3. Backend retorna `{ url: "/uploads/uuid.jpg" }`.
4. Frontend usa a URL no body da criação de ocorrência ou resolução.
5. Para exibir a imagem: `<img src="http://localhost:3000/uploads/uuid.jpg" />` (concatenar base URL sem `/api/v1`).

**Atenção:** A URL das imagens começa com `/uploads/`, não com `/api/v1/uploads/`. O Express serve estáticos diretamente em `/uploads/:filename`.

### I.5 Paginação

```
GET /occurrences?page=1&limit=10
```

Resposta:
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "totalPages": 5
  }
}
```

### I.6 Fluxo do mapa

1. `GET /occurrences/map` → array com `{ id, title, status, latitude, longitude, category.slug }`.
2. Frontend filtra os que têm `latitude` e `longitude` não nulos.
3. Usar a biblioteca de mapa de preferência (Leaflet, Mapbox GL) com as coordenadas fornecidas.

### I.7 Exemplo de consumo — Criar ocorrência

```javascript
// 1. Upload da imagem
const formData = new FormData()
formData.append('image', file)
const uploadRes = await fetch(`${API_URL}/uploads`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },
  body: formData
})
const { url } = await uploadRes.json()

// 2. Criar ocorrência com a URL retornada
const res = await fetch(`${API_URL}/occurrences`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  },
  body: JSON.stringify({
    title: 'Buraco na Rua das Flores',
    description: 'Buraco de aproximadamente 50cm...',
    categoryId: 'clx...',   // id cuid retornado por GET /categories
    imageUrl: url,
    latitude: -23.5505,
    longitude: -46.6333,
    address: 'Rua das Flores, 100',
    neighborhood: 'Centro'
  })
})
```

### I.8 Resumo de rotas disponíveis

| Rota | Método | Permissão |
|---|---|---|
| `/auth/register` | POST | Público |
| `/auth/login` | POST | Público |
| `/auth/me` | GET | Autenticado |
| `/categories` | GET | Público |
| `/occurrences` | GET | Público |
| `/occurrences` | POST | Autenticado |
| `/occurrences/map` | GET | Público |
| `/occurrences/:id` | GET | Público |
| `/occurrences/:id/history` | GET | Público |
| `/occurrences/:id/confirmations` | GET | Público |
| `/occurrences/:id/confirmations` | POST | CITIZEN |
| `/occurrences/:id/confirmations/me` | DELETE | CITIZEN |
| `/occurrences/:id/validations` | GET | Público |
| `/occurrences/:id/validations` | POST | CITIZEN |
| `/users/me/occurrences` | GET | Autenticado |
| `/users/me/confirmations` | GET | Autenticado |
| `/uploads` | POST | Autenticado |
| `/admin/occurrences` | GET | ADMIN |
| `/admin/occurrences/:id/status` | PATCH | ADMIN |
| `/admin/occurrences/:id/resolution` | POST | ADMIN |
| `/admin/occurrences/contested` | GET | ADMIN |
| `/admin/dashboard` | GET | ADMIN |

---

## Checklist de aprovação

Antes de iniciar a implementação, confirmar:

- [ ] Stack aprovada (Node.js + TypeScript + Express + Prisma + SQLite)
- [ ] Modelagem de dados aprovada (7 entidades + campo `neighborhood` em Occurrence)
- [ ] Regra de threshold aprovada (`VALIDATION_THRESHOLD=2`)
- [ ] Estratégia de múltiplas resoluções por ocorrência aprovada
- [ ] Armazenamento local de imagens aprovado
- [ ] Credenciais de demonstração aprovadas
- [ ] Endpoint `GET /categories` aprovado
- [ ] `justification` obrigatório para voto `AINDA_EXISTE` aprovado
- [ ] Ordem do plano de implementação aprovada (8 etapas)
