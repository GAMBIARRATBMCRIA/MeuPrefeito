# TASKS — MeuPrefeito (Frontend Web + ajustes de contrato da API)
## Vite + Preact + TypeScript + Tailwind CSS v4 + wouter-preact + @preact/signals + Leaflet + Vitest

> LEIA ANTES DE QUALQUER AÇÃO:
> 1. Leia `PLANO_FRONTEND.md` integralmente (stack, telas, mapeamento de endpoints e regras)
> 2. Use `mackup_com_login.html` como fonte da verdade visual: a marcação de cada tela parte do HTML do mockup
> 3. Consulte o código em `src/modules/*` (não só o README) para o contrato real da API
> 4. Declare qual tarefa está iniciando (ex.: "Iniciando T-2.1.1")
> 5. Atualize o status ao concluir cada tarefa, nunca em lote, e só depois de rodar o critério de conclusão
> 6. Ao concluir cada FASE, execute o CHECKPOINT e aguarde autorização explícita
> 7. Nunca renumere IDs. Se uma tarefa se dividir, use sufixos `a`/`b`

**Legenda:** [PENDENTE] | [EM PROGRESSO] | [CONCLUÍDA] | [BLOQUEADA]

**Fora de escopo deste arquivo:** geração do APK (Capacitor). A arquitetura já é compatível (build estático, hash routing, URLs de imagem relativas), mas o APK só entra depois da aprovação do checkpoint da Fase 6.

**Contas do seed** (`prisma/seed.ts`): `admin@resolveai.dev / Admin@123` (ADMIN); `maria`, `joao`, `ana`, `pedro` `@resolveai.dev / Citizen@123` (CITIZEN).

---

## FASE 1 — Backend: validação e ajustes de contrato

### Objetivo
Ao final desta fase devem existir:
- Backend instalado, migrado, com seed, testes passando e servidor respondendo em `:3000`
- Categorias acessíveis sem login
- Criação de ocorrência e resolução aceitando o caminho relativo retornado pelo upload
- `confirmationCount` em todas as listagens de ocorrências
- `confirmedByMe` / `votedByMe` corretos quando há token
- Motivo da contestação disponível em `GET /occurrences/:id`
- Testes de integração novos cobrindo cada ajuste

### Pré-requisitos
- Node.js 20+ e npm 10+ instalados

---

### 1.1 Validação do backend existente

#### T-1.1.1 — Instalar dependências e gerar o Prisma Client [CONCLUÍDA]
- **Objetivo:** Deixar o backend executável localmente.
- **Dependência:** Nenhuma
- **Arquivos:** `.env` (criado a partir de `.env.example`), `src/generated/prisma/` (gerado)
- **Ações:**
  1. `cp .env.example .env`, se `.env` não existir
  2. `npm install`
  3. `npx prisma generate`
- **Critério de conclusão:** `npx tsc --noEmit` termina sem erros, e `src/generated/prisma/` existe.

#### T-1.1.2 — Aplicar migrations e popular o banco [CONCLUÍDA]
- **Objetivo:** Ter `dev.db` com as 6 categorias, 5 usuários e 6 ocorrências do seed.
- **Dependência:** T-1.1.1
- **Arquivos:** `dev.db` (gerado)
- **ALERTA CRÍTICO:** Não usar `npm run db:reset` se `dev.db` já tiver dados que importam: ele apaga o banco inteiro. Use `migrate deploy` + `db:seed`, que são idempotentes (o seed usa `upsert`).
- **Ações:**
  1. `npx prisma migrate deploy`
  2. `npm run db:seed`
- **Critério de conclusão:** `npx prisma migrate status` → "Database schema is up to date", e o seed termina sem erro.

#### T-1.1.3 — Rodar a suíte de testes e o servidor (linha de base) [CONCLUÍDA]
- **Objetivo:** Confirmar que o backend funciona antes de alterar qualquer coisa.
- **Dependência:** T-1.1.2
- **Arquivos:** —
- **Ações:**
  1. `npm test` e anotar o total de testes que passaram (o README fala em 26)
  2. `npm run dev`
  3. `curl http://localhost:3000/api/v1/health`
- **Critério de conclusão:** `npm test` termina com 0 falhas, e o `curl` retorna `{"status":"ok"}`. Se houver falhas, registrar aqui e PARAR antes da seção 1.2.

---

### 1.2 Ajustes de contrato exigidos pelo frontend

#### T-1.2.1 — Tornar `GET /categories` público (B1) [CONCLUÍDA]
- **Objetivo:** Permitir que o visitante veja os filtros de categoria em Explorar.
- **Dependência:** T-1.1.3
- **Arquivos:** `src/modules/categories/categories.routes.ts`, `tests/integration/categories.test.ts` (novo)
- **Ações:**
  1. Remover `authenticate` da rota `GET /`
  2. Remover o import que ficar sem uso
  3. Teste: `GET /api/v1/categories` sem header de autorização → 200 e array com 6 itens
- **Critério de conclusão:** `npm test` → 0 falhas, com o novo teste incluído.

#### T-1.2.2 — Aceitar caminho relativo `/uploads/...` em `imageUrl` e `evidenceImageUrl` (B2) [CONCLUÍDA]
- **Objetivo:** Permitir usar a URL devolvida por `POST /uploads` sem gravar o host no banco.
- **Dependência:** T-1.1.3
- **Arquivos:** `src/modules/occurrences/occurrence.schema.ts`, `src/modules/admin/admin.schema.ts`, `tests/integration/occurrences.test.ts`
- **Decisão arquitetural:** O banco guarda o caminho relativo, e o frontend monta a URL final com `assetUrl()`. Assim o mesmo registro funciona no navegador (proxy do Vite) e no APK (IP ou host diferente).
- **Ações:**
  1. Trocar `z.string().url()` por `z.string().regex(/^\/uploads\/[\w.-]+$/).or(z.string().url())` nos dois schemas
  2. Teste: criar ocorrência com `imageUrl: "/uploads/abc.jpg"` → 201
  3. Teste: criar ocorrência com `imageUrl: "abc"` → 422
- **Critério de conclusão:** `npm test` → 0 falhas, com os 2 novos casos.

#### T-1.2.3 — Incluir `confirmationCount` nas listagens (B3) [CONCLUÍDA]
- **Objetivo:** Alimentar os contadores dos cards ("N confirmações") e a coluna "Apoios" do admin.
- **Dependência:** T-1.1.3
- **Arquivos:** `src/modules/occurrences/occurrence.service.ts` (`list`), `src/modules/users/user.service.ts`, `tests/integration/occurrences.test.ts`
- **Decisão arquitetural:** Usar o mesmo nome e formato de `findById` (`confirmationCount: number`, achatado a partir de `_count`) para manter o contrato consistente. `/admin/occurrences` reaproveita `list`, então é coberto automaticamente.
- **Ações:**
  1. Em `list()`, adicionar `_count: { select: { confirmations: true } }` ao `include` e mapear para `confirmationCount`
  2. Em `myOccurrences()` e `myConfirmations()` (na ocorrência aninhada), aplicar o mesmo
  3. Teste: `GET /occurrences` → cada item tem `confirmationCount` numérico
- **Critério de conclusão:** `npm test` → 0 falhas, e `curl -s localhost:3000/api/v1/occurrences` mostra `confirmationCount` em todos os itens.

#### T-1.2.4 — Middleware `optionalAuthenticate` em confirmações e validações (B4) [CONCLUÍDA]
- **Objetivo:** Fazer `confirmedByMe` e `votedByMe` refletirem o usuário logado.
- **Dependência:** T-1.1.3
- **Arquivos:** `src/middlewares/optionalAuthenticate.ts` (novo), `src/modules/confirmations/confirmation.routes.ts`, `src/modules/validations/validation.routes.ts`, `tests/integration/validations.test.ts`
- **Decisão arquitetural:** Token ausente ou inválido segue como anônimo (sem 401), porque as rotas são públicas. Só o token válido preenche `req.user`.
- **Ações:**
  1. Criar o middleware: se houver `Bearer` válido, preenche `req.user`; senão, segue
  2. Aplicar nos `GET /` das duas rotas
  3. Teste: depois de um voto de João, `GET /:id/validations` com o token de João → `votedByMe: true`; sem token → `false`
  4. Teste: depois de uma confirmação, `GET /:id/confirmations` com o token do usuário → `confirmedByMe: true`
- **Critério de conclusão:** `npm test` → 0 falhas, com os novos casos.

#### T-1.2.5 — Expor a contestação em `GET /occurrences/:id` (B5) [CONCLUÍDA]
- **Objetivo:** Mostrar no detalhe do cidadão e no modal do admin quem contestou e por quê.
- **Dependência:** T-1.1.3
- **Arquivos:** `src/modules/occurrences/occurrence.service.ts` (`findById`), `tests/integration/validations.test.ts`
- **Decisão arquitetural:** Novo campo `contestation: { justification, createdAt, user: { id, name } } | null`, vindo da validação `AINDA_EXISTE` mais recente da resolução mais recente, com a mesma lógica de `listContested()`. A resolução continua em `resolution`.
- **Ações:**
  1. Incluir em `resolutions` as `validations` com `decision: 'AINDA_EXISTE'`, `orderBy createdAt desc`, `take 1`, `include user { id, name }`
  2. Montar `contestation` no retorno, sem expor o array cru
  3. Teste: depois de um voto `AINDA_EXISTE`, `GET /occurrences/:id` → `contestation.justification` igual ao texto enviado
- **Critério de conclusão:** `npm test` → 0 falhas, com o novo caso.

#### T-1.2.6 — Corrigir e atualizar o README da API (B7) [CONCLUÍDA]
- **Objetivo:** Alinhar a documentação ao contrato real.
- **Dependência:** T-1.2.1, T-1.2.2, T-1.2.3, T-1.2.4, T-1.2.5
- **Arquivos:** `README.md`
- **Ações:**
  1. Upload: campo `image` (não `file`)
  2. `/categories`: Auth "—"
  3. Documentar `confirmationCount`, `contestation`, o formato aceito para `imageUrl` e o comportamento de `confirmedByMe`/`votedByMe` com token
  4. Atualizar a contagem de testes
- **Critério de conclusão:** `grep -n "campo \`file\`" README.md` → nenhuma ocorrência, e a contagem de testes do README bate com a saída de `npm test`.

---

### CHECKPOINT — FASE 1

| # | Verificação | Comando/Método | Esperado |
|---|------------|----------------|---------|
| 1 | Suíte completa | `npm test` | 0 falhas, total maior que a linha de base da T-1.1.3 |
| 2 | Categorias públicas | `curl -s localhost:3000/api/v1/categories` | Array com 6 categorias, sem 401 |
| 3 | Contagem nas listas | `curl -s localhost:3000/api/v1/occurrences` | Todo item com `confirmationCount` |
| 4 | Detalhe com contestação | `curl -s localhost:3000/api/v1/occurrences/seed-occ-5` | `contestation.justification` = texto da Ana ("Passei no local hoje...") |
| 5 | Type-check | `npx tsc --noEmit` | Sem erros |

> **PARE.**
> Não avance para a Fase 2.
> Verifique cada item acima e aguarde autorização explícita.

---

## FASE 2 — Fundação do frontend

### Objetivo
Ao final desta fase devem existir:
- Projeto `frontend/` rodando em `http://localhost:5173`, com proxy para a API
- Tokens visuais do mockup (cores, fontes, sombras) disponíveis como classes Tailwind
- Cliente HTTP, tipos, endpoints, sessão e utilitários com testes unitários
- Shells do cidadão (moldura de celular + bottom nav) e do admin, com rotas e guardas
- Login e cadastro reais funcionando contra a API

### Pré-requisitos
- Fase 1 concluída e checkpoint aprovado
- Backend rodando (`npm run dev` na raiz) durante as verificações

---

### 2.1 Configuração do projeto

#### T-2.1.1 — Criar o projeto Vite + Preact + TypeScript [CONCLUÍDA]
- **Objetivo:** Ter a base do frontend compilando.
- **Dependência:** Nenhuma (pode rodar em paralelo com a Fase 1; só é verificado depois dela)
- **Arquivos:** `frontend/package.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `frontend/index.html`, `frontend/src/main.tsx`
- **Decisão arquitetural:** `frontend/` fica neste repositório (decisão D4 do plano): um só repo, um proxy simples, e o `.gitignore` da raiz é reaproveitado. Preact em vez de React pelo tamanho do bundle no WebView do APK.
- **Ações:**
  1. `npm create vite@latest frontend -- --template preact-ts`
  2. `cd frontend && npm install`
  3. `npm i wouter-preact @preact/signals`
  4. Remover o conteúdo de exemplo do template (contador, logos, CSS)
  5. `lang="pt-BR"`, `<title>Meu Prefeito</title>`, viewport igual ao do mockup
- **Critério de conclusão:** `npm run build` (em `frontend/`) termina com código 0, e `npm run dev` serve uma página em branco em `:5173` sem erros no console.

#### T-2.1.2 — Tailwind v4 com os tokens do mockup [CONCLUÍDA]
- **Objetivo:** Reproduzir o sistema visual do mockup com CSS compilado (sem CDN).
- **Dependência:** T-2.1.1
- **Arquivos:** `frontend/src/styles.css`, `frontend/vite.config.ts`, `frontend/index.html`
- **Ações:**
  1. `npm i -D tailwindcss @tailwindcss/vite` e registrar o plugin
  2. Em `@theme`: as cores `resolve-*` (primary, action, actionHover, mint, bg, surface, text, muted, border), `font-display` (Manrope) e `font-sans` (Inter), e as sombras `card`, `phone` e `nav` (valores das linhas 19–40 do mockup)
  3. Copiar o CSS global das linhas 46–93 do mockup: body `#E4EDE7`, `h1–h3` em Manrope, `.custom-scroll`, `.fade-in`, `.urban-map-grid`
  4. Fontes Google (Inter 400–700, Manrope 600–800) no `index.html`
- **Critério de conclusão:** Um elemento com `bg-resolve-primary shadow-card font-display` mostra no DevTools (Computed) `background-color: rgb(18, 63, 58)` e `font-family` começando por Manrope.

#### T-2.1.3 — Proxy de desenvolvimento e variáveis de ambiente [CONCLUÍDA]
- **Objetivo:** Consumir a API sem CORS e com URLs relativas em dev.
- **Dependência:** T-2.1.1, T-1.1.3
- **Arquivos:** `frontend/vite.config.ts`, `frontend/.env.example`, `frontend/src/vite-env.d.ts`
- **Ações:**
  1. `server.proxy`: `/api` e `/uploads` → `http://localhost:3000`
  2. `.env.example`: `VITE_API_URL=` (vazio = usa `/api/v1` pelo proxy) e `VITE_ASSET_BASE=` (vazio = mesma origem)
  3. Tipar as variáveis em `vite-env.d.ts`
- **Critério de conclusão:** Com o backend rodando, abrir `http://localhost:5173/api/v1/health` → `{"status":"ok"}`.

#### T-2.1.4 — Configurar o Vitest no frontend [CONCLUÍDA]
- **Objetivo:** Permitir testes unitários das funções puras desde o início.
- **Dependência:** T-2.1.1
- **Arquivos:** `frontend/vite.config.ts` (bloco `test`), `frontend/package.json` (script `test`)
- **Ações:**
  1. `npm i -D vitest jsdom`
  2. `test: { environment: 'jsdom' }`
  3. Script `"test": "vitest run"`
  4. Um teste de fumaça `src/lib/smoke.test.ts`, a remover na T-2.2.4
- **Critério de conclusão:** `npm test` (em `frontend/`) → 1 teste passando.

---

### 2.2 Camada de dados

#### T-2.2.1 — Tipos da API e cliente HTTP [CONCLUÍDA]
- **Objetivo:** Centralizar requisições, token, erros e URLs de imagem.
- **Dependência:** T-2.1.3, T-2.1.4
- **Arquivos:** `frontend/src/api/types.ts`, `frontend/src/api/client.ts`, `frontend/src/api/client.test.ts`
- **Decisão arquitetural:** `fetch` puro, sem axios nem React Query. Os tipos são escritos à mão a partir dos `select`/`include` dos services (não importar os tipos gerados pelo Prisma no front).
- **Ações:**
  1. `types.ts`: `User`, `Category`, `OccurrenceStatus`, `Occurrence` (lista e detalhe), `Resolution`, `Contestation`, `HistoryEntry`, `ConfirmationSummary`, `ValidationSummary`, `Paginated<T>`, `Dashboard`
  2. `client.ts`: `request<T>(method, path, { body, auth, form })` que injeta `Authorization: Bearer`, faz o parse de JSON e, em erro, lança `ApiError { status, code, message, details }`
  3. Em 401 numa requisição autenticada, chamar o callback `onUnauthorized`
  4. `assetUrl(path)`: `null` se o path for vazio; URL absoluta inalterada; caminho relativo prefixado com `VITE_ASSET_BASE`
  5. Testes (fetch mockado): erro 422 com `details` vira `ApiError` com `details`; 401 autenticado chama `onUnauthorized`; `assetUrl` nos 3 casos
- **Critério de conclusão:** `npm test` → testes de `client.test.ts` passando, e `npx tsc --noEmit` sem erros.

#### T-2.2.2 — Funções de endpoint [CONCLUÍDA]
- **Objetivo:** Uma função tipada por endpoint usado pelo frontend.
- **Dependência:** T-2.2.1
- **Arquivos:** `frontend/src/api/endpoints.ts`
- **Ações:**
  1. **auth:** `login`, `register`, `me`
  2. **categories:** `listCategories`
  3. **occurrences:** `listOccurrences(params)`, `getMap(params)`, `getOccurrence`, `getHistory`, `createOccurrence`
  4. **confirmations:** `getConfirmations`, `confirm`
  5. **validations:** `getValidations`, `vote`
  6. **users:** `myOccurrences`, `myConfirmations`
  7. **uploads:** `uploadImage(file)` (FormData, campo `image`)
  8. **admin:** `getDashboard`, `adminListOccurrences`, `updateStatus`, `registerResolution`
- **Critério de conclusão:** `npx tsc --noEmit` sem erros, e cada uma das 20 rotas da tabela "Endpoints" do README (exceto `/health` e `DELETE /confirmations/me`, que não são usadas) tem uma função correspondente.

#### T-2.2.3 — Stores de sessão e categorias [CONCLUÍDA]
- **Objetivo:** Estado global mínimo: usuário logado e categorias.
- **Dependência:** T-2.2.2
- **Arquivos:** `frontend/src/store/session.ts`, `frontend/src/store/categories.ts`, `frontend/src/store/session.test.ts`
- **Decisão arquitetural:** `@preact/signals` com 2 stores, sem biblioteca de estado. O token fica no `localStorage` (chave `mp.session`). `postAuthRedirect` e `authContextMessage` também vivem na sessão, só em memória.
- **Ações:**
  1. `session`: signal `{ token, user } | null`, além de `setSession`, `clearSession`, `isAdmin` e `isCitizen`, persistidos no `localStorage`
  2. Ligar `onUnauthorized` do client a `clearSession()` + redirecionar para `#/entrar` com a mensagem "Sua sessão expirou. Entre novamente."
  3. `categories`: `loadCategories()` uma vez no boot, `bySlug(slug)` e `byId(id)`
  4. Teste: `setSession` grava no `localStorage`, e recarregar o módulo restaura a sessão
- **Critério de conclusão:** `npm test` → `session.test.ts` passando.

#### T-2.2.4 — Utilitários de status, formatação e categorias [CONCLUÍDA]
- **Objetivo:** Concentrar a lógica de apresentação reaproveitada por todas as telas.
- **Dependência:** T-2.1.4
- **Arquivos:** `frontend/src/lib/status.ts`, `frontend/src/lib/format.ts`, `frontend/src/lib/categories.ts`, `frontend/src/lib/*.test.ts`
- **Ações:**
  1. `status.ts`: `STATUS[enum] = { label, bg, text, border, pin, icon }` com os valores exatos do `STATUS_CONFIG` do mockup (linhas 290–333), chaveado pelo enum da API
  2. `format.ts`: `relativeTime(iso)` (`Intl.RelativeTimeFormat('pt-BR')`, ex. "há 2 h"), `formatDateTime(iso)`, `shortCode(id)` (`#` + últimos 6 caracteres em maiúsculas), `haversineKm(a, b)`, `distanceLabel(km)` ("A 350 m" / "A 1,4 km")
  3. `categories.ts`: `CATEGORY_SHORT` por slug do seed (ex. `'buracos-e-vias' → 'Buraco na via'`), com fallback para `name`
  4. Remover `smoke.test.ts`
- **Critério de conclusão:** `npm test` → testes passando para os 6 status, `relativeTime` (minutos, horas, dias), `shortCode`, `haversineKm` (distância conhecida entre dois pontos, com tolerância de 1%) e `distanceLabel`.

#### T-2.2.5 — Hook `useAsync` [CONCLUÍDA]
- **Objetivo:** Padronizar carregamento, erro e recarga nas telas.
- **Dependência:** T-2.1.1
- **Arquivos:** `frontend/src/lib/useAsync.ts`
- **Ações:**
  1. `useAsync(fn, deps)` → `{ data, error, loading, reload }`
  2. Ignorar respostas de chamadas obsoletas quando `deps` mudar (flag de cancelamento)
- **Critério de conclusão:** `npx tsc --noEmit` sem erros. O uso real é verificado na T-3.1.1.

---

### 2.3 Componentes base e navegação

#### T-2.3.1 — Componentes visuais compartilhados [CONCLUÍDA]
- **Objetivo:** Portar 1:1 os blocos reaproveitados do mockup.
- **Dependência:** T-2.1.2, T-2.2.4
- **Arquivos:** `frontend/src/components/Logo.tsx`, `StatusBadge.tsx`, `Toast.tsx`, `Modal.tsx`, `OccurrenceImage.tsx`, `frontend/public/placeholder.svg`
- **Ações:**
  1. `Logo`: SVG das linhas 104–110 do mockup, com prop de tamanho
  2. `StatusBadge`: tamanhos `sm`/`xs`, como em `renderStatusBadge`
  3. `Toast`: store de toasts + container fixo, tipos success/warning/danger, some depois de 3,2 s (linhas 594–619)
  4. `Modal`: variante `sheet` (cidadão: fundo no frame, alinhado embaixo no mobile) e `center` (admin), fechando ao clicar no fundo
  5. `OccurrenceImage`: usa `assetUrl()` e cai para `/placeholder.svg` em `onError` (sem `placehold.co`)
- **Critério de conclusão:** Uma página temporária no shell (removida na T-3.1.1) mostra os 6 `StatusBadge` com as mesmas cores do mockup aberto lado a lado, e um toast de cada tipo.

#### T-2.3.2 — Shells, roteador e guardas de rota [CONCLUÍDA]
- **Objetivo:** Estrutura de navegação do cidadão e do admin.
- **Dependência:** T-2.2.3, T-2.3.1
- **Arquivos:** `frontend/src/app.tsx`, `frontend/src/components/CitizenShell.tsx`, `frontend/src/components/BottomNav.tsx`, `frontend/src/components/AdminShell.tsx`
- **Decisão arquitetural:** Hash routing (`wouter-preact/use-hash-location`), que funciona no Capacitor sem fallback de servidor. A barra demo do mockup (alternar Cidadão/Admin, "Resetar", selo "MVP Interativo") não entra: o papel vem do token.
- **Ações:**
  1. **Rotas:** `#/`, `#/explorar`, `#/registrar`, `#/ocorrencia/:id`, `#/minhas`, `#/perfil`, `#/entrar`, `#/admin` (por enquanto com páginas stub)
  2. `CitizenShell`: moldura de celular das linhas 174–243 (`sm:max-w-[420px] sm:h-[812px] sm:rounded-[34px] ...`), área rolável com `pb-24`, slot de modal
  3. `BottomNav`: ordem Perfil | Minhas | Início (destaque central) | Explorar | Registrar, com estados ativos das linhas 860–877. Escondida em `#/entrar`
  4. **Guardas:** `#/registrar` sem sessão leva a `#/entrar` com a mensagem de contexto e `postAuthRedirect`; `#/admin` sem role ADMIN leva a `#/`; login como ADMIN leva a `#/admin`
  5. Carregar categorias no boot
- **Critério de conclusão:** No navegador, cada botão da bottom nav troca o hash e o estilo ativo. `#/admin` sem login redireciona para `#/`. `#/registrar` sem login abre `#/entrar` com a mensagem "Entre ou crie uma conta gratuita para registrar uma ocorrência urbana."

---

### 2.4 Autenticação

#### T-2.4.1 — Tela de login e cadastro [CONCLUÍDA]
- **Objetivo:** Autenticação real com a fidelidade visual da tela do mockup (linhas 2265–2532).
- **Dependência:** T-2.3.2
- **Arquivos:** `frontend/src/pages/citizen/Auth.tsx`
- **Decisão arquitetural:**
  - Sem campo "bairro" no cadastro (decisão D1): a API não tem onde salvar. O passo 2 fica com senha + confirmação + termos.
  - "Esqueci minha senha" removido: não há endpoint.
  - Login rápido com as contas do seed só aparece com `import.meta.env.DEV`.
- **Ações:**
  1. Cartão de boas-vindas, abas Entrar/Criar conta e caixa de `contextMessage`
  2. **Login:** e-mail + senha com mostrar/ocultar → `login()` → `setSession` → `postAuthRedirect` ou destino por role
  3. **Cadastro em 2 passos:** (1) nome ≥ 2, e-mail; (2) senha com mínimo de 8, 1 maiúscula e 1 número (regra do backend; texto de ajuda atualizado), confirmação igual, termos aceitos → `register()`
  4. Mostrar a `message` de `ApiError` em toast e os `details` de `VALIDATION_ERROR` abaixo de cada campo
  5. Link "Explorar ocorrências sem entrar agora"
- **Critério de conclusão:**
  - (a) `maria@resolveai.dev / Citizen@123` → toast de boas-vindas e Início
  - (b) senha errada → toast "Credenciais inválidas."
  - (c) cadastro novo válido → logado na Início
  - (d) e-mail já usado → toast "E-mail já cadastrado."
  - (e) `admin@resolveai.dev / Admin@123` → `#/admin`
  - (f) `npm run build` não contém os e-mails do seed: `grep -r "maria@resolveai" dist/` → sem resultado

#### T-2.4.2 — Logout e expiração de sessão [CONCLUÍDA]
- **Objetivo:** Encerrar a sessão de forma explícita e também quando o token expira.
- **Dependência:** T-2.4.1
- **Arquivos:** `frontend/src/store/session.ts`, `frontend/src/components/CitizenShell.tsx`
- **Ações:**
  1. Ação "Sair" disponível para as telas (usada no Perfil, no menu rápido e no admin)
  2. Toast "Sessão encerrada."
  3. Verificar o fluxo do 401 ligado na T-2.2.3
- **Critério de conclusão:** Logado, alterar o token no `localStorage` (DevTools) e abrir `#/minhas` → redireciona para `#/entrar` com "Sua sessão expirou. Entre novamente."

---

### CHECKPOINT — FASE 2

| # | Verificação | Comando/Método | Esperado |
|---|------------|----------------|---------|
| 1 | Build | `cd frontend && npm run build` | Código 0 |
| 2 | Tipos | `cd frontend && npx tsc --noEmit` | Sem erros |
| 3 | Testes unitários | `cd frontend && npm test` | 0 falhas (client, session, status, format) |
| 4 | Proxy | Navegador `http://localhost:5173/api/v1/health` | `{"status":"ok"}` |
| 5 | Login cidadão | Navegador: Maria | Cai na Início, logada |
| 6 | Login admin | Navegador: admin | Cai em `#/admin` |
| 7 | Guarda | Deslogado, abrir `#/registrar` | Tela de login com mensagem de contexto |
| 8 | Tokens visuais | Shell do cidadão ao lado do mockup | Moldura, bottom nav e cores idênticas |

> **PARE.**
> Não avance para a Fase 3.
> Verifique cada item acima e aguarde autorização explícita.

---

## FASE 3 — App do cidadão: telas de consulta

### Objetivo
Ao final desta fase devem existir:
- Início, Explorar (lista e mapa) e Detalhe exibindo dados reais da API
- Drawers de notificações e menu rápido
- Visitante consegue navegar por todas essas telas sem login

### Pré-requisitos
- Fase 2 concluída e checkpoint aprovado

---

### 3.1 Início

#### T-3.1.1 — Tela Início [CONCLUÍDA]
- **Objetivo:** Reproduzir a Início do mockup (linhas 967–1162) com dados da API.
- **Dependência:** T-2.3.2, T-2.2.5
- **Arquivos:** `frontend/src/pages/citizen/Home.tsx`, `frontend/public/` (sem novos assets obrigatórios)
- **Ações:**
  1. Cabeçalho verde com logo "Meu / Prefeito", botão de notificações com ponto indicador e botão de menu
  2. Hero com as ondas SVG e a imagem urbana remota com fallback (`onError` esconde a imagem e o gradiente continua)
  3. **Banner "Solução apresentada • Valide":** `listOccurrences({ status: 'AGUARDANDO_VALIDACAO' })`, excluindo as do próprio usuário. As já votadas são filtradas com `getValidations` (B4) só para os itens desse banner
  4. **"Ocorrências próximas":** `listOccurrences({ limit: 20 })`. Se o GPS for permitido, ordena por `haversineKm`; senão, pelas mais recentes. Exibe 3 itens com `distanceLabel` (se houver) e `relativeTime`
  5. Card "Encontrou um problema?", que navega para `#/registrar`
  6. **Contadores:** Registradas = `pagination.total` de `listOccurrences({limit:1})`; Validadas = idem com `status=VALIDADA`; Acompanhadas = diferença
  7. Remover a página temporária da T-2.3.1
- **Critério de conclusão:** Com o seed, Registradas = 6 e Validadas = 1, e a lista mostra 3 ocorrências com o badge de status correto. Logado como João, aparece o banner da ocorrência `seed-occ-4` (Calçada quebrada).

#### T-3.1.2 — Drawers de notificações e menu rápido [CONCLUÍDA]
- **Objetivo:** Portar os dois modais da Início (linhas 677–796).
- **Dependência:** T-3.1.1
- **Arquivos:** `frontend/src/components/NotificationsDrawer.tsx`, `frontend/src/components/QuickMenu.tsx`
- **Ações:**
  1. **Notificações:** "Aguardando sua validação (N)" e "Últimas movimentações" (4 mais recentes), reaproveitando os dados da Início; cada item abre o detalhe
  2. **Menu rápido:** avatar com iniciais, nome e e-mail, ou "Modo visitante" com Entrar/Criar conta; "Sair". Sem alternância de cidadão e sem restaurar dados
- **Critério de conclusão:** No navegador, abrir cada drawer, tocar em um item, cair no detalhe certo; fechar ao tocar no fundo.

---

### 3.2 Explorar

#### T-3.2.1 — Explorar em lista [CONCLUÍDA]
- **Objetivo:** Busca e filtros server-side com o visual das linhas 1167–1329.
- **Dependência:** T-3.1.1
- **Arquivos:** `frontend/src/pages/citizen/Explore.tsx`, `frontend/src/components/OccurrenceCard.tsx`
- **Ações:**
  1. Cabeçalho com contador ("N registro(s) encontrado(s)") e alternador Lista/Mapa
  2. Busca com debounce de 300 ms → `search`
  3. Chips de categoria (do store, por `slug`) e de situação (6 status + "Todas")
  4. `OccurrenceCard`: foto, categoria, badge, título, bairro • tempo, "N confirmações" (B3)
  5. Botão "Carregar mais" enquanto `page < totalPages`
  6. Estado vazio com "Limpar filtros"
  7. Filtros preservados ao voltar do detalhe (estado em signal do módulo)
- **Critério de conclusão:** Com o seed, "Rua" na busca → 2 resultados (`seed-occ-1`, `seed-occ-4`); chip "Contestada" → 1 resultado (`seed-occ-5`); "Limpar filtros" → 6.

#### T-3.2.2 — Explorar em mapa (Leaflet) [CONCLUÍDA]
- **Objetivo:** Mapa real com as coordenadas da API.
- **Dependência:** T-3.2.1
- **Arquivos:** `frontend/src/components/MapView.tsx`, `frontend/src/pages/citizen/Explore.tsx`
- **Decisão arquitetural:** Leaflet + tiles do OpenStreetMap (decisão D3) no lugar do mapa decorativo em % do mockup. Pinos como `L.divIcon` com o visual do mockup (pílula com a cor `STATUS[x].pin` e o nome do bairro). Leaflet é carregado com `import()` dinâmico para não pesar nas outras telas.
- **Ações:**
  1. `npm i leaflet` e `npm i -D @types/leaflet`
  2. `getMap({ category, status })`, ignorando itens sem lat/lng
  3. `fitBounds` nos pinos; com 0 pinos, centralizar no GPS do usuário ou num centro padrão
  4. Toque no pino mostra o card do selecionado ("Abrir detalhes e participar")
  5. Altura `h-72`, bordas e legenda "Toque em um marcador para ver detalhes", como no mockup
- **Critério de conclusão:** Com o seed, o mapa mostra 1 pino (`seed-occ-1`, Centro) com a cor de "Recebida", e tocar nele abre o card. `npm run build` mostra o Leaflet num chunk separado.

---

### 3.3 Detalhe

#### T-3.3.1 — Detalhe da ocorrência (consulta) [CONCLUÍDA]
- **Objetivo:** Reproduzir o detalhe (linhas 1761–1920) com todos os blocos alimentados pela API.
- **Dependência:** T-3.2.1
- **Arquivos:** `frontend/src/pages/citizen/Detail.tsx`, `frontend/src/components/Timeline.tsx`, `frontend/src/components/ResolutionBlock.tsx`
- **Ações:**
  1. Em paralelo: `getOccurrence`, `getHistory`, `getConfirmations` e `getValidations` (este só se houver `resolution`)
  2. Cabeçalho "Voltar" + `shortCode(id)`
  3. Cartão principal: foto, categoria, badge, título, descrição, "Localização" (endereço + bairro em campos separados) e "Registrado por" (`reporter.name` • `formatDateTime`)
  4. Bloco de prova social: "N pessoa(s) identificou/identificaram" (sem o botão ainda, que é a T-4.1.1)
  5. `ResolutionBlock`: Antes (`imageUrl`) × Depois (`resolution.evidenceImageUrl`), descrição, `resolvidoCount/threshold`, bloco rosa de `contestation` (B5)
  6. `Timeline`: `STATUS[newStatus].label`, data, ator (`changedBy.name`, ou "Gestão Urbana" se ADMIN) e `description`
  7. 404 → mensagem "Ocorrência não encontrada" + voltar
- **Critério de conclusão:** `#/ocorrencia/seed-occ-4` mostra o status "Aguardando validação" e a linha do tempo do seed. `#/ocorrencia/seed-occ-5` mostra o bloco rosa com a justificativa da Ana. `#/ocorrencia/seed-occ-6` mostra "Validada" e 2/2. `#/ocorrencia/inexistente` mostra a mensagem de não encontrada.

---

### CHECKPOINT — FASE 3

| # | Verificação | Comando/Método | Esperado |
|---|------------|----------------|---------|
| 1 | Início | Navegador, deslogado | Hero, 3 ocorrências, contadores 6 / 5 / 1 |
| 2 | Busca e filtros | Explorar: "Rua", chip "Contestada" | 2 e 1 resultados |
| 3 | Mapa | Explorar > Mapa | 1 pino, card abre ao tocar |
| 4 | Detalhe | `#/ocorrencia/seed-occ-4` | Status, timeline e contagem de confirmações |
| 5 | Visitante | Todas as telas acima sem login | Nenhum erro 401 no console |
| 6 | Fidelidade | Início, Explorar e Detalhe lado a lado com o mockup | Mesma hierarquia, espaçamentos e cores |
| 7 | Build e testes | `npm run build && npm test` | Código 0 |

> **PARE.**
> Não avance para a Fase 4.
> Verifique cada item acima e aguarde autorização explícita.

---

## FASE 4 — App do cidadão: participação

### Objetivo
Ao final desta fase devem existir:
- Confirmação de ocorrência, voto "Resolvido" e contestação funcionando com as regras do backend
- Wizard de registro com foto real (câmera/galeria), GPS, aviso de duplicidade e upload
- Telas Minhas e Perfil com dados do usuário

### Pré-requisitos
- Fase 3 concluída e checkpoint aprovado

---

### 4.1 Ações no detalhe

#### T-4.1.1 — Confirmar "Também encontrei esse problema" [CONCLUÍDA]
- **Objetivo:** Registrar a confirmação respeitando as regras do backend.
- **Dependência:** T-3.3.1
- **Arquivos:** `frontend/src/pages/citizen/Detail.tsx`
- **Ações:**
  1. **Botão escondido** se `VALIDADA` ou se o usuário for ADMIN
  2. **Para o autor:** texto "Você registrou este problema" no lugar do botão
  3. **Desabilitado** ("Você já confirmou esse problema") se `confirmedByMe`
  4. **Visitante:** vai para o login com "Identifique-se para confirmar..." e `postAuthRedirect` para o detalhe
  5. **Sucesso:** atualizar o contador com `confirmationCount` da resposta + toast. O 409 (`ALREADY_CONFIRMED`) é tratado como já confirmado
- **Critério de conclusão:** João confirma `seed-occ-1` → contador +1 e botão desabilitado; recarregar a página mantém o desabilitado (B4). Maria (autora) não vê o botão.

#### T-4.1.2 — Votar na solução e contestar [CONCLUÍDA]
- **Objetivo:** Validação comunitária ("Problema resolvido" / "Problema ainda existe").
- **Dependência:** T-4.1.1
- **Arquivos:** `frontend/src/components/ResolutionBlock.tsx`, `frontend/src/components/ContestModal.tsx`
- **Ações:**
  1. **Botões visíveis só se** o status for `AGUARDANDO_VALIDACAO` e o usuário for CITIZEN, não autor e sem `votedByMe`
  2. **Autor:** aviso âmbar "Você registrou esta ocorrência. Aguardando verificação independente de outros moradores."
  3. **Já votou:** caixa verde "Sua confirmação foi registrada (x/threshold)"
  4. **"Problema resolvido"** → `vote({ decision: 'RESOLVIDO' })` → recarregar o detalhe. Se `occurrenceStatus === 'VALIDADA'`, toast de quórum atingido
  5. **"Ainda existe"** → modal com justificativa obrigatória → `vote({ decision: 'AINDA_EXISTE', justification })` → toast danger "Contestação registrada..." → recarregar
- **Critério de conclusão:** Na `seed-occ-4`, Ana vota Resolvido (1/2; o seed não tem votos nela) e João vota Resolvido → status "Validada". Num cenário novo, Pedro contesta com justificativa → status "Contestada" e o bloco rosa mostra o texto.

---

### 4.2 Registrar ocorrência

#### T-4.2.1 — Redimensionamento de imagem antes do upload [CONCLUÍDA]
- **Objetivo:** Garantir que fotos de celular caibam no limite de 5 MB da API.
- **Dependência:** T-2.2.2
- **Arquivos:** `frontend/src/lib/image.ts`
- **Ações:**
  1. `resizeImage(file, maxSide = 1600, quality = 0.8): Promise<File>` com `createImageBitmap` + `canvas.toBlob('image/jpeg')`
  2. Retornar o arquivo original se já for menor que `maxSide` e menor que 1 MB
- **Critério de conclusão:** No navegador, enviar uma foto maior que 5 MB pela galeria → upload aceito (201), e o arquivo em `uploads/` tem menos de 1 MB.

#### T-4.2.2 — Wizard de registro em 3 etapas [CONCLUÍDA]
- **Objetivo:** Reproduzir o wizard (linhas 1409–1756) criando a ocorrência de verdade.
- **Dependência:** T-4.2.1, T-3.2.2
- **Arquivos:** `frontend/src/pages/citizen/NewReport.tsx`
- **Ações:**
  1. Cabeçalho Cancelar/Etapa anterior, "Etapa N de 3" e barra de progresso
  2. **Etapa 1:** área de foto com `<input capture="environment">` (câmera) e botão "Enviar foto do dispositivo" (galeria), com preview via `URL.createObjectURL`; título (3–200); categorias do store em grade 2×N. Foto opcional. Sem fotos demo
  3. **Etapa 2:** descrição (mín. 10, regra do backend, mensagem explicando), bairro obrigatório, referência opcional
  4. **Etapa 3:** revisão (foto, categoria, título, descrição, bairro, referência e coordenadas, se houver)
  5. **Envio:** botão em estado "Enviando..." → `resizeImage` → `uploadImage` → `createOccurrence({ ..., imageUrl, latitude, longitude })` → toast → `#/ocorrencia/:id`
  6. Erros de cada passo vão para o toast, sem perder os dados digitados
- **Critério de conclusão:** Maria registra uma ocorrência com foto real → cai no detalhe com a foto, status "Recebida" e 1 item na linha do tempo. A ocorrência aparece em Explorar.

#### T-4.2.3 — Localização com GPS e mapa no wizard [CONCLUÍDA]
- **Objetivo:** Capturar lat/lng reais na etapa 2.
- **Dependência:** T-4.2.2
- **Arquivos:** `frontend/src/components/MapPicker.tsx`, `frontend/src/pages/citizen/NewReport.tsx`
- **Ações:**
  1. "Usar GPS atual" → `navigator.geolocation.getCurrentPosition` → centraliza e posiciona o pino
  2. Toque no mapa move o pino
  3. Etiqueta do pino com o bairro digitado, como no mockup
  4. Permissão negada → toast warning, e o registro continua sem coordenadas (lat/lng são opcionais na API)
- **Critério de conclusão:** Registrar com GPS permitido → a nova ocorrência aparece como pino em Explorar > Mapa na posição marcada.

#### T-4.2.4 — Aviso de ocorrência semelhante [CONCLUÍDA]
- **Objetivo:** Evitar duplicatas, como no bloco âmbar do mockup (linhas 1611–1641).
- **Dependência:** T-4.2.2, T-4.1.1
- **Arquivos:** `frontend/src/pages/citizen/NewReport.tsx`
- **Ações:**
  1. Ao sair do campo bairro: `listOccurrences({ category: slug, neighborhood, limit: 5 })` → filtrar status ≠ `VALIDADA` → até 2 itens
  2. "Confirmar este" → `confirm(id)` → `#/ocorrencia/:id`. Escondido se o item for do próprio usuário
  3. "Não é o mesmo problema, continuar meu registro" esconde o aviso até o bairro mudar
- **Critério de conclusão:** João, categoria "Buracos e vias" e bairro "Centro" → aviso com `seed-occ-1`/`seed-occ-5`; "Confirmar este" leva ao detalhe com o botão já desabilitado.

---

### 4.3 Minhas e Perfil

#### T-4.3.1 — Tela Minhas ocorrências [CONCLUÍDA]
- **Objetivo:** Acompanhamento das participações do usuário (linhas 2047–2137).
- **Dependência:** T-3.2.1, T-4.1.2
- **Arquivos:** `frontend/src/pages/citizen/My.tsx`
- **Ações:**
  1. Visitante: card com CTA de Entrar/Criar conta
  2. `myOccurrences()` + `myConfirmations()` → mescla sem duplicatas por id, marcando a origem (criada/confirmada)
  3. Abas Todas (N) / Criadas / Confirmadas
  4. **"Precisa da sua validação":** confirmadas em `AGUARDANDO_VALIDACAO` sem `votedByMe`. Exclui as criadas pelo usuário, porque o backend proíbe o autor de votar (diferença intencional do mockup)
  5. Badge numérico na aba "Minhas" da bottom nav com essa mesma contagem
- **Critério de conclusão:** Maria vê 2 criadas no seed (`seed-occ-1`, `seed-occ-5`), e as abas filtram corretamente. Depois que João confirma `seed-occ-4`, o item aparece em "Precisa da sua validação" para ele.

#### T-4.3.2 — Tela Perfil [CONCLUÍDA]
- **Objetivo:** Dados da conta e participação (linhas 2142–2260).
- **Dependência:** T-4.3.1
- **Arquivos:** `frontend/src/pages/citizen/Profile.tsx`
- **Decisão arquitetural:** Os contadores são Registros e Confirmações. "Validações" fica de fora enquanto não existir `GET /users/me/validations` (decisão D2). Sem "alternar perfil", "abrir painel admin" ou "restaurar dados".
- **Ações:**
  1. Visitante: card com Entrar/Criar conta (+ login rápido só em DEV)
  2. Logado: avatar com iniciais, nome, e-mail (de `me()`), selo "Cidadão", contadores e botão "Sair da conta"
- **Critério de conclusão:** Maria vê nome, e-mail e "2 Registros". "Sair" leva ao login com toast "Sessão encerrada."

---

### CHECKPOINT — FASE 4

| # | Verificação | Comando/Método | Esperado |
|---|------------|----------------|---------|
| 1 | Registrar com foto e GPS | Navegador como Maria | Ocorrência criada, foto visível, pino no mapa |
| 2 | Foto grande | Upload de mais de 5 MB | Aceito após redimensionar |
| 3 | Confirmação | João em `seed-occ-1` | Contador +1, persiste após recarregar |
| 4 | Autoconfirmação bloqueada | Maria em `seed-occ-1` | Sem botão de confirmar |
| 5 | Validação até VALIDADA | 2 votos Resolvido em ocorrência aguardando | Status "Validada" |
| 6 | Contestação | Voto "Ainda existe" com justificativa | Status "Contestada", motivo visível |
| 7 | Redirecionamento pós-login | Visitante toca "Registrar", faz login | Volta ao wizard |
| 8 | Build e testes | `npm run build && npm test` | Código 0 |

> **PARE.**
> Não avance para a Fase 5.
> Verifique cada item acima e aguarde autorização explícita.

---

## FASE 5 — Painel administrativo

### Objetivo
Ao final desta fase devem existir:
- Painel desktop-first com KPIs, busca, filtros e tabela, alimentados pela API
- Modal de gestão que só oferece as transições válidas do backend
- Registro de solução com upload real da foto posterior
- Tratamento de contestações

### Pré-requisitos
- Fase 4 concluída e checkpoint aprovado

---

### 5.1 Visão geral

#### T-5.1.1 — Shell do admin e KPIs [CONCLUÍDA]
- **Objetivo:** Cabeçalho e os 7 indicadores clicáveis (linhas 2652–2712).
- **Dependência:** T-2.4.2
- **Arquivos:** `frontend/src/components/AdminShell.tsx`, `frontend/src/pages/admin/AdminPanel.tsx`
- **Ações:**
  1. **Cabeçalho verde:** logo, "Painel Administrativo — Gestão Urbana", nome do admin, "Ver app do cidadão" e "Sair"
  2. **KPIs:** `getDashboard()` → Total + 6 status, com zero para status ausente em `byStatus`
  3. Clique num KPI aplica o filtro de status
- **Critério de conclusão:** Logado como admin, com o seed: Total 6 e 1 em cada status. O clique destaca o KPI.

#### T-5.1.2 — Busca, filtros e tabela [CONCLUÍDA]
- **Objetivo:** Lista de gestão com filtragem no servidor.
- **Dependência:** T-5.1.1
- **Arquivos:** `frontend/src/pages/admin/AdminPanel.tsx`
- **Ações:**
  1. Busca (debounce de 300 ms; placeholder "Buscar por título ou bairro...", já que a API não busca por código)
  2. Select de categoria (por slug) e de situação
  3. `adminListOccurrences({ ..., limit: 50 })` + "Carregar mais"
  4. **Colunas:** Ocorrência (foto, `shortCode` • categoria, título), Bairro/Local (bairro + `formatDateTime`), Apoios (`confirmationCount` cidadãos), Situação, botão "Gerenciar"
  5. Rolagem horizontal no mobile, como no mockup
- **Critério de conclusão:** Filtro "Em análise" → 1 linha (`seed-occ-2`); busca "Centro" → 3 linhas.

---

### 5.2 Gestão da ocorrência

#### T-5.2.1 — Modal Gerenciar com transições válidas [CONCLUÍDA]
- **Objetivo:** Atualizar o andamento sem oferecer ações que a API rejeitaria.
- **Dependência:** T-5.1.2
- **Arquivos:** `frontend/src/pages/admin/ManageModal.tsx`, `frontend/src/lib/status.ts`
- **Decisão arquitetural:** `NEXT_STATUS` no front espelha o `VALID_TRANSITIONS` de `admin.service.ts`: RECEBIDA → [EM_ANALISE]; EM_ANALISE → [EM_EXECUCAO]; CONTESTADA → [EM_ANALISE, EM_EXECUCAO]. O backend continua sendo a autoridade, e o 422 `INVALID_TRANSITION` vira toast.
- **Ações:**
  1. `getOccurrence(id)` ao abrir
  2. Mostrar `shortCode` • bairro, título, "Situação atual" e descrição
  3. Só os botões de `NEXT_STATUS[status]`, com uma nota (`description`) editável e já preenchida com os textos do mockup (obrigatória)
  4. `updateStatus` → fecha o modal, recarrega KPIs e lista, mostra toast "Situação atualizada para ..."
- **Critério de conclusão:** `seed-occ-1` (Recebida) mostra só "Marcar Em análise" → depois de aplicar, o KPI "Em análise" sobe para 2. `seed-occ-6` (Validada) não mostra nenhum botão de transição.

#### T-5.2.2 — Contestação no modal [CONCLUÍDA]
- **Objetivo:** Exibir o motivo e devolver a ocorrência para análise ou execução.
- **Dependência:** T-5.2.1
- **Arquivos:** `frontend/src/pages/admin/ManageModal.tsx`
- **Ações:**
  1. Se `status === 'CONTESTADA'`: bloco rosa com `contestation.user.name` e `justification` (B5)
  2. Botões "Retornar para Análise" (âmbar) e "Retornar para Execução" (azul), com as notas do mockup
- **Critério de conclusão:** `seed-occ-5` mostra "Ana Ferreira" e a justificativa do seed; "Retornar para Execução" muda o status para "Em execução".

#### T-5.2.3 — Registrar solução com evidência fotográfica [CONCLUÍDA]
- **Objetivo:** Enviar a ocorrência para validação comunitária.
- **Dependência:** T-5.2.1, T-4.2.1
- **Arquivos:** `frontend/src/pages/admin/ManageModal.tsx`
- **Ações:**
  1. Formulário verde visível **só em `EM_EXECUCAO`**: descrição obrigatória e input de arquivo para a foto posterior (substitui o `<select>` de fotos demo)
  2. Enviar: `resizeImage` → `uploadImage` → `registerResolution({ description, evidenceImageUrl })` → fecha, recarrega e mostra o toast "Solução registrada! Aguardando validação comunitária."
- **Critério de conclusão:** `seed-occ-3` (Em execução) → solução com foto → status "Aguardando validação". No app do cidadão, o detalhe mostra Antes/Depois com a foto enviada.

---

### CHECKPOINT — FASE 5

| # | Verificação | Comando/Método | Esperado |
|---|------------|----------------|---------|
| 1 | KPIs | Admin, com o seed | Total 6, 1 por status |
| 2 | Filtros | "Em análise" / busca "Centro" | 1 / 3 linhas |
| 3 | Transições | Modal em cada status | Só os botões permitidos |
| 4 | Solução | `seed-occ-3` com foto | "Aguardando validação" + foto no detalhe |
| 5 | Contestação | Ocorrência contestada | Motivo visível + retorno funciona |
| 6 | Bloqueio de rota | Cidadão acessa `#/admin` | Redireciona para `#/` |
| 7 | Build e testes | `npm run build && npm test` | Código 0 |

> **PARE.**
> Não avance para a Fase 6.
> Verifique cada item acima e aguarde autorização explícita.

---

## FASE 6 — Qualidade e build para testes

### Objetivo
Ao final desta fase devem existir:
- Fluxo completo validado de ponta a ponta no navegador
- Revisão de fidelidade visual tela a tela contra o mockup
- Build de produção servido localmente, apontando para a API (mesma configuração que o APK usará)
- README do frontend

### Pré-requisitos
- Fase 5 concluída e checkpoint aprovado

---

### 6.1 Verificação final

#### T-6.1.1 — Revisão de fidelidade visual [CONCLUÍDA]
- **Objetivo:** Garantir o design fiel ao mockup.
- **Dependência:** T-5.2.3
- **Arquivos:** ajustes pontuais em `frontend/src/**`
- **Ações:**
  1. Abrir o mockup e o app lado a lado (desktop e DevTools em 390×844)
  2. Comparar: Início, Explorar (lista/mapa), Wizard (3 etapas), Detalhe (com e sem solução), Minhas, Perfil, Login/Cadastro e Admin (painel + modal)
  3. Corrigir só divergências de cor, tipografia, espaçamento ou ícone. Diferenças intencionais (PLANO_FRONTEND.md §7) não são corrigidas
- **Critério de conclusão:** Checklist das 10 telas acima marcado sem divergências não intencionais, registrado no REGISTRO DE EXECUÇÃO.

#### T-6.1.2 — Roteiro E2E manual [CONCLUÍDA]
- **Objetivo:** Validar o ciclo de vida completo de uma ocorrência.
- **Dependência:** T-6.1.1
- **Arquivos:** —
- **ALERTA CRÍTICO:** Executar sobre um banco descartável. Se precisar recomeçar, `npm run db:reset` apaga **todos** os dados de `dev.db`.
- **Ações:**
  1. Maria cria uma ocorrência com foto e GPS → Recebida
  2. João confirma (1). Maria não tem o botão de confirmar
  3. Admin: Em análise → Em execução → solução com foto → Aguardando validação
  4. João vota Resolvido (1/2). Ana vota Resolvido → Validada. Maria não vê os botões de voto
  5. Repetir 1 e 3 com outra ocorrência. Pedro vota "Ainda existe" com justificativa → Contestada, motivo no detalhe e no admin. O admin retorna para Em execução
  6. Visitante navega por Início e Explorar, toca em Registrar → login → volta ao wizard
- **Critério de conclusão:** Os 6 passos executados sem erro no console do navegador e sem resposta 5xx no terminal do backend.

#### T-6.1.3 — Build de produção servido localmente [CONCLUÍDA]
- **Objetivo:** Testar o artefato estático, o mesmo que o Capacitor vai empacotar.
- **Dependência:** T-6.1.2
- **Arquivos:** `frontend/.env.production.local` (não versionado)
- **Decisão arquitetural:** Sem proxy em produção: `VITE_API_URL=http://localhost:3000/api/v1` e `VITE_ASSET_BASE=http://localhost:3000` (a API já tem `cors()` liberado). Para o APK, basta trocar pelo IP ou host.
- **Ações:**
  1. Criar `.env.production.local` com as duas variáveis
  2. `npm run build`
  3. `npx vite preview` e repetir os passos 1 e 4 do roteiro E2E em `http://localhost:4173`
  4. Anotar o tamanho do JS em gzip informado pelo build
- **Critério de conclusão:** Login, listagem, imagens e criação funcionam em `:4173`. O chunk principal (sem o chunk do Leaflet) tem menos de 100 KB em gzip.

#### T-6.1.4 — README do frontend [CONCLUÍDA]
- **Objetivo:** Documentar como rodar e testar.
- **Dependência:** T-6.1.3
- **Arquivos:** `frontend/README.md`
- **Ações:**
  1. Pré-requisitos
  2. Rodar backend + frontend
  3. Variáveis de ambiente
  4. Contas do seed
  5. Scripts (`dev`, `build`, `preview`, `test`)
  6. Estrutura de pastas
  7. Nota "APK: próxima etapa (Capacitor)"
- **Critério de conclusão:** Seguindo só o README, num clone limpo, `npm install && npm run dev` (raiz e `frontend/`) sobe o app em `:5173` com login funcionando.

---

### CHECKPOINT — FASE 6

| # | Verificação | Comando/Método | Esperado |
|---|------------|----------------|---------|
| 1 | Testes backend | `npm test` (raiz) | 0 falhas |
| 2 | Testes frontend | `cd frontend && npm test` | 0 falhas |
| 3 | Tipos | `npx tsc --noEmit` (raiz e `frontend/`) | Sem erros |
| 4 | Roteiro E2E | T-6.1.2 | 6/6 passos sem erro |
| 5 | Build de produção | `vite preview` em `:4173` | App funcional contra `:3000` |
| 6 | Tamanho | Saída do `npm run build` | Chunk principal < 100 KB gzip |
| 7 | Fidelidade | Checklist T-6.1.1 | 10/10 telas |

> **PARE.**
> Frontend pronto para testes no navegador. Não inicie o empacotamento do APK (Capacitor).
> Verifique cada item acima e aguarde autorização explícita.

---

## MATRIZ DE DEPENDÊNCIAS COMPLETA

| ID | Título Resumido | Predecessoras | Fase | Paralelo? | Bloqueio |
|----|----------------|---------------|------|-----------|---------|
| T-1.1.1 | Instalar deps + Prisma generate | — | 1 | Sim (c/ T-2.1.1) | Nenhum |
| T-1.1.2 | Migrations + seed | T-1.1.1 | 1 | Não | CRÍTICO: não usar db:reset com dados reais |
| T-1.1.3 | Testes + servidor (linha de base) | T-1.1.2 | 1 | Não | Nenhum |
| T-1.2.1 | Categorias públicas (B1) | T-1.1.3 | 1 | Sim (c/ T-1.2.2–T-1.2.5) | Nenhum |
| T-1.2.2 | imageUrl relativo (B2) | T-1.1.3 | 1 | Sim (c/ T-1.2.1, T-1.2.3–T-1.2.5) | Nenhum |
| T-1.2.3 | confirmationCount nas listas (B3) | T-1.1.3 | 1 | Sim (c/ T-1.2.1, T-1.2.2, T-1.2.4, T-1.2.5) | Nenhum |
| T-1.2.4 | optionalAuthenticate (B4) | T-1.1.3 | 1 | Sim (c/ T-1.2.1–T-1.2.3, T-1.2.5) | Nenhum |
| T-1.2.5 | Contestação no findById (B5) | T-1.1.3 | 1 | Sim (c/ T-1.2.1–T-1.2.4) | Nenhum |
| T-1.2.6 | README da API (B7) | T-1.2.1, T-1.2.2, T-1.2.3, T-1.2.4, T-1.2.5 | 1 | Não | Nenhum |
| T-2.1.1 | Scaffold Vite + Preact + TS | — | 2 | Sim (c/ T-1.1.1) | Nenhum |
| T-2.1.2 | Tailwind + tokens | T-2.1.1 | 2 | Sim (c/ T-2.1.3, T-2.1.4) | Nenhum |
| T-2.1.3 | Proxy + env | T-2.1.1, T-1.1.3 | 2 | Sim (c/ T-2.1.2, T-2.1.4) | Backend rodando |
| T-2.1.4 | Vitest | T-2.1.1 | 2 | Sim (c/ T-2.1.2, T-2.1.3) | Nenhum |
| T-2.2.1 | Tipos + client HTTP | T-2.1.3, T-2.1.4 | 2 | Sim (c/ T-2.2.4, T-2.2.5) | Nenhum |
| T-2.2.2 | Funções de endpoint | T-2.2.1 | 2 | Não | Nenhum |
| T-2.2.3 | Stores sessão + categorias | T-2.2.2 | 2 | Não | Nenhum |
| T-2.2.4 | Utils status/format/categorias | T-2.1.4 | 2 | Sim (c/ T-2.2.1, T-2.2.5) | Nenhum |
| T-2.2.5 | Hook useAsync | T-2.1.1 | 2 | Sim (c/ T-2.2.1, T-2.2.4) | Nenhum |
| T-2.3.1 | Componentes compartilhados | T-2.1.2, T-2.2.4 | 2 | Sim (c/ T-2.2.2, T-2.2.3) | Nenhum |
| T-2.3.2 | Shells + roteador + guardas | T-2.2.3, T-2.3.1 | 2 | Não | Nenhum |
| T-2.4.1 | Login e cadastro | T-2.3.2 | 2 | Não | Backend rodando |
| T-2.4.2 | Logout + expiração | T-2.4.1 | 2 | Não | Nenhum |
| T-3.1.1 | Tela Início | T-2.3.2, T-2.2.5 | 3 | Não | Nenhum |
| T-3.1.2 | Drawers notificações/menu | T-3.1.1 | 3 | Sim (c/ T-3.2.1) | Nenhum |
| T-3.2.1 | Explorar lista | T-3.1.1 | 3 | Sim (c/ T-3.1.2) | Nenhum |
| T-3.2.2 | Explorar mapa (Leaflet) | T-3.2.1 | 3 | Sim (c/ T-3.3.1) | Internet (tiles OSM) |
| T-3.3.1 | Detalhe (consulta) | T-3.2.1 | 3 | Sim (c/ T-3.2.2) | Nenhum |
| T-4.1.1 | Confirmar ocorrência | T-3.3.1 | 4 | Sim (c/ T-4.2.1) | Nenhum |
| T-4.1.2 | Votar + contestar | T-4.1.1 | 4 | Sim (c/ T-4.2.1) | Nenhum |
| T-4.2.1 | Redimensionar imagem | T-2.2.2 | 4 | Sim (c/ T-4.1.1, T-4.1.2) | Nenhum |
| T-4.2.2 | Wizard 3 etapas | T-4.2.1, T-3.2.2 | 4 | Não | Nenhum |
| T-4.2.3 | GPS + MapPicker | T-4.2.2 | 4 | Sim (c/ T-4.2.4) | Permissão de localização |
| T-4.2.4 | Aviso de duplicidade | T-4.2.2, T-4.1.1 | 4 | Sim (c/ T-4.2.3) | Nenhum |
| T-4.3.1 | Minhas ocorrências | T-3.2.1, T-4.1.2 | 4 | Sim (c/ T-4.2.2) | Nenhum |
| T-4.3.2 | Perfil | T-4.3.1 | 4 | Não | Nenhum |
| T-5.1.1 | Shell admin + KPIs | T-2.4.2 | 5 | Não | Nenhum |
| T-5.1.2 | Busca, filtros, tabela | T-5.1.1 | 5 | Não | Nenhum |
| T-5.2.1 | Modal com transições válidas | T-5.1.2 | 5 | Não | Nenhum |
| T-5.2.2 | Contestação no modal | T-5.2.1 | 5 | Sim (c/ T-5.2.3) | Nenhum |
| T-5.2.3 | Registrar solução com foto | T-5.2.1, T-4.2.1 | 5 | Sim (c/ T-5.2.2) | Nenhum |
| T-6.1.1 | Revisão de fidelidade visual | T-5.2.3 | 6 | Não | Nenhum |
| T-6.1.2 | Roteiro E2E manual | T-6.1.1 | 6 | Não | CRÍTICO: banco descartável |
| T-6.1.3 | Build de produção local | T-6.1.2 | 6 | Não | Nenhum |
| T-6.1.4 | README do frontend | T-6.1.3 | 6 | Não | Nenhum |

---

## REGISTRO DE EXECUÇÃO — 2026-12-10

### Resultados do checkpoint final

| # | Verificação | Resultado |
|---|------------|-----------|
| 1 | Testes do backend (`npm test`, raiz) | 32/32 passando, em 5 arquivos |
| 2 | Testes do frontend (`cd frontend && npm test`) | 22/22 passando, em 4 arquivos |
| 3 | Tipos (`npx tsc --noEmit` na raiz, `npx tsc -b` no frontend) | Sem erros |
| 4 | Roteiro E2E automatizado (`frontend/e2e/run.mjs`, Chrome real, banco descartável `e2e.db`) | 90/90 checagens. Passos 1 a 6 sem erro, sem erros de console e sem respostas 5xx |
| 5 | Build de produção (`vite preview` em `:4173`) | Login, listagem, imagens e criação funcionando (smoke 6/6). Chunk principal com **37,4 KB gzip**; Leaflet em chunk separado, com 43,5 KB gzip |
| 6 | Credenciais do seed no build | `grep maria@resolveai dist/` sem ocorrências |

### Desvios em relação ao plano

- **Mapa:** `GET /occurrences/map` passou a devolver também `neighborhood`. O pin e o card do mapa exibem o bairro. Há teste de integração cobrindo.
- **Proxy:** o destino do proxy de dev é configurável por `VITE_PROXY_TARGET` (padrão `:3000`). Motivo: a porta 3000 estava ocupada por outro projeto nesta máquina.
- **E2E (T-6.1.2):** em vez de manual, o roteiro foi automatizado com `playwright-core` no Chrome instalado. Ele precisa de um banco recém-semeado, porque cria e altera dados. Para revisão visual, há também `frontend/e2e/shots.mjs`.
- **T-2.1.4:** o teste de fumaça temporário não foi criado. Os testes reais de `lib/` já validaram o Vitest.
- **Perfil (decisão D2):** mostra apenas "Registros" e "Confirmações".
- **Gitignore:** `e2e.db`, `uploads/` e `frontend/.env*.local` ficam fora do git.

---

*TASKS_FRONTEND.md v1.0 | MeuPrefeito (Frontend) | 2026-12-10*
