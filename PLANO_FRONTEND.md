# Plano de Implementação — Frontend Meu Prefeito

Plano para construir o frontend que consome a API (`/api/v1`) e reproduz fielmente o design do `mackup_com_login.html`.
Meta imediata: **rodar no navegador para testes**. O APK (Capacitor) fica para depois. A arquitetura já está pronta para ele.

Execução passo a passo: **[TASKS_FRONTEND.md](TASKS_FRONTEND.md)** (decisões D1–D4 adotadas conforme a recomendação).

Base da análise: código real de `src/` (não só o README), `prisma/schema.prisma`, `prisma/seed.ts`, `mackup_com_login.html` (2929 linhas) e `COMPATIBILITY.md`.

---

## 1. Stack escolhida

| Camada | Escolha | Por quê |
|---|---|---|
| Build | **Vite** | Dev server rápido, proxy embutido para a API, build estático (é o que o Capacitor empacota no APK) |
| UI | **Preact + TypeScript** | API de componentes do React em cerca de 4 KB. Bundle pequeno é importante no WebView do APK. TS no mesmo padrão do backend |
| Estilo | **Tailwind CSS v4 (compilado)** | O mockup já é 100% Tailwind: as classes são copiadas quase sem mudança. Compilado no lugar do CDN (o CDN não serve para produção nem para o APK) |
| Rotas | **wouter-preact** (hash routing) | Roteador de cerca de 2 KB. Rotas com hash (`#/explorar`) funcionam sem configuração no Capacitor |
| Estado global | **@preact/signals** | Só 2 stores: sessão (token/usuário) e categorias. Sem Redux/Zustand |
| Mapa | **Leaflet + OpenStreetMap** | A API tem `latitude/longitude` reais. Substitui o mapa decorativo em % do mockup. O "Usar GPS atual" vira `navigator.geolocation` real (funciona no APK) |
| HTTP | `fetch` + wrapper próprio (cerca de 40 linhas) | Sem axios nem React Query. Um hook `useAsync` simples basta |
| Testes | **Vitest** (funções puras) + roteiro manual no navegador | Mesmo runner do backend |

**Descartados:**
- **React completo:** mesmo modelo mental, porém cerca de 10× maior.
- **Vanilla JS (portar o mockup direto):** mantém `innerHTML` com handlers globais em `onclick="..."`, frágil e sujeito a XSS.
- **Next/Nuxt:** SSR é inútil para um APK.

Dependências de runtime: `preact`, `wouter-preact`, `@preact/signals`, `leaflet`. Só isso.

---

## 2. Pré-requisitos no backend (bloqueadores encontrados)

Varrendo o código, achei divergências entre o que a API entrega e o que o design precisa. Cada correção é pequena (de 1 a 15 linhas) e **deve vir com um teste** no padrão de `tests/integration/`.

| # | Problema (verificado no código) | Impacto no frontend | Correção mínima |
|---|---|---|---|
| **B1** | `GET /categories` exige token (`categories.routes.ts`) | Visitante não vê os chips de filtro em Explorar | Remover `authenticate` da rota |
| **B2** | `imageUrl` / `evidenceImageUrl` usam `z.string().url()`, mas `POST /uploads` retorna caminho **relativo** (`/uploads/x.jpg`) | A criação com foto falha com 422. Se o front mandar URL absoluta, o host de dev (`localhost:5173`) fica gravado no banco e as imagens quebram no APK | Aceitar `/uploads/...` **ou** URL: `z.string().regex(/^\/uploads\//).or(z.string().url())` em `occurrence.schema.ts` e `admin.schema.ts` |
| **B3** | `GET /occurrences`, `/admin/occurrences`, `/users/me/*` não retornam contagem de confirmações | Cards ("14 confirmações") e coluna "Apoios" do admin ficam sem dado | Adicionar `_count: { select: { confirmations: true } }` nos `include` de `list()` e `user.service.ts` |
| **B4** | `GET /:id/confirmations` e `GET /:id/validations` não passam por autenticação, então `req.user` é sempre `undefined` | `confirmedByMe` e `votedByMe` são **sempre `false`**: o botão "Você já confirmou" e o bloqueio de voto duplicado não funcionam | Criar middleware `optionalAuthenticate` (lê o token se existir, sem exigir) e aplicar nos dois `GET` |
| **B5** | `GET /occurrences/:id` não traz o motivo da contestação | O bloco rosa "Contestação registrada por X" do detalhe do cidadão fica sem dados | Em `findById`, incluir na resolução a última validação `AINDA_EXISTE` (`justification`, `user.name`), como já é feito em `listContested()` |
| B6 *(opcional)* | Não existe "minhas validações" | O contador "Validações" do Perfil não tem fonte | `GET /users/me/validations`. Se não for feito, o Perfil mostra só Registros e Confirmações |
| B7 *(doc)* | O README diz que o campo do upload é `file`, mas o código usa **`image`** | Upload falha se alguém seguir o README | Corrigir o README |

> O backend **não foi executado** nesta análise: não há `node_modules` instalado. A fase F0 verifica isso.

---

## 3. Estrutura de pastas

```
frontend/
├── index.html
├── vite.config.ts          # proxy /api e /uploads → http://localhost:3000
├── .env.example            # VITE_API_URL (vazio em dev = usa proxy)
├── public/                 # logo.svg, placeholder de foto
└── src/
    ├── main.tsx
    ├── app.tsx              # roteador + guarda por role
    ├── styles.css           # @import "tailwindcss" + @theme (tokens do mockup)
    ├── api/
    │   ├── client.ts        # fetch, Bearer, ApiError, 401 → logout
    │   ├── types.ts         # Occurrence, Category, HistoryEntry... (escritos à mão)
    │   └── endpoints.ts     # uma função por endpoint
    ├── store/
    │   ├── session.ts       # signal: token + user (localStorage)
    │   └── categories.ts    # signal: categorias carregadas no boot
    ├── lib/
    │   ├── status.ts        # enum → { label, classes, ícone, cor do pino }
    │   ├── format.ts        # tempo relativo, data, código curto, distância
    │   ├── image.ts         # redimensiona foto antes do upload
    │   └── useAsync.ts
    ├── components/          # StatusBadge, OccurrenceCard, Modal, Toast, BottomNav, Logo, MapView...
    ├── pages/citizen/       # Home, Explore, NewReport, Detail, My, Profile, Auth
    └── pages/admin/         # AdminPanel, ManageModal
```

---

## 4. Fidelidade de design (tokens do mockup)

Copiar para `@theme` em `styles.css`:

- **Cores `resolve-*`:** primary `#123F3A`, action `#16866A`, actionHover `#116B54`, mint `#79C9A5`, bg `#F0F6F1`, surface `#FFF`, text `#24352F`, muted `#52665E`, border `#D5E2DA`. Fundo do body `#E4EDE7`.
- **Fontes:** Manrope 600/700/800 (títulos, `.font-display`) e Inter 400–700 (texto).
- **Sombras:** `card`, `phone`, `nav` (valores exatos nas linhas 36–40 do mockup).
- **CSS extra:** `.custom-scroll`, animação `.fade-in`, `.urban-map-grid` (ainda serve de fundo enquanto os tiles do mapa carregam).
- **Componentes a portar 1:1:** logo SVG, hero com ondas SVG, `renderStatusBadge` (6 status, ícones e cores), card de ocorrência, bottom nav (Perfil | Minhas | **Início** central | Explorar | **Registrar**), toasts (success/warning/danger), modal bottom-sheet do cidadão e modal central do admin.
- **Moldura de celular:** manter o frame `sm:max-w-[420px] sm:h-[812px] sm:rounded-[34px]` do cidadão. No navegador desktop ele simula o celular, e no APK/mobile vira tela cheia sozinho (as classes já são responsivas).

**Regra:** a marcação de cada tela parte do HTML do mockup. O que muda são os dados (vindos da API) e os handlers. Nada de "melhorar" o layout.

---

## 5. Camada de API

- **Base:** `const API = import.meta.env.VITE_API_URL ?? '/api/v1'`. Em dev o proxy do Vite evita CORS e mantém as URLs relativas.
- **Imagens:** `assetUrl(path)` concatena a origem da API com `/uploads/...`. Em dev a origem é vazia por causa do proxy.
- **Erros:** o backend sempre responde `{ error: { code, message, details? } }`. O client lança `ApiError` com esses campos, e as mensagens (já em português) vão direto para o toast. O `details` de `VALIDATION_ERROR` é mostrado no campo correspondente.
- **401 em rota autenticada:** limpar a sessão e abrir Login com a mensagem "Sua sessão expirou".
- **Status:** a UI usa o enum da API como chave (`STATUS.EM_ANALISE.label = 'Em análise'`). Não há mapeamento bidirecional, porque a UI nunca envia rótulo.
- **Categorias:** carregadas uma vez no boot. Filtros usam `slug`, `POST` usa `id`. O `shortLabel` do mockup vira um mapa local por slug (`'buracos-e-vias' → 'Buraco na via'`), com fallback para `name`.
- **Campos calculados no front:**
  - tempo relativo via `Intl.RelativeTimeFormat('pt-BR')`;
  - código curto `#` + últimos 6 caracteres do cuid em maiúsculas;
  - distância (haversine) só quando houver GPS do usuário e coordenadas da ocorrência; caso contrário, omitida.
- **Sem foto** (o seed não tem imagens): placeholder local em `public/`, sem `placehold.co`.

---

## 6. Telas: endpoints e regras

### Cidadão (mobile-first)

| Rota | Endpoints | Regras importantes |
|---|---|---|
| `#/` **Início** | `GET /occurrences?limit=20` (próximas: ordena por distância se houver GPS, senão as mais recentes, e mostra 3). Contadores: `GET /occurrences?limit=1` (total) e `?status=VALIDADA&limit=1` (validadas); acompanhadas = total − validadas. Banner: `?status=AGUARDANDO_VALIDACAO` | O banner "Solução apresentada • Valide" exclui ocorrências do próprio usuário (o autor não pode votar) e as já votadas (`votedByMe`, depende de B4) |
| Drawer de notificações | mesmos dados da Início | Pendentes + 4 últimas movimentações |
| Menu rápido (☰) | — | Usuário, Entrar/Criar conta, Sair. **Removidos:** "alternar cidadão", "restaurar dados" e o atalho de admin |
| `#/explorar` | Lista: `GET /occurrences?search&category&status&page`. Mapa: `GET /occurrences/map?category&status` | Busca com debounce de 300 ms no servidor. "Carregar mais" pela `pagination`. Mapa: pinos coloridos pela cor do status e card do selecionado. Ocorrências sem lat/lng não aparecem no mapa (no seed só 1 tem coordenadas) |
| `#/registrar` (exige login) | `GET /occurrences?category&neighborhood` (duplicatas), `POST /uploads` (campo `image`), `POST /occurrences`, `POST /:id/confirmations` | Etapa 1: foto pela câmera (`capture="environment"`) ou pela galeria, título (3–200), categoria. Etapa 2: descrição (**mín. 10**, regra do backend), bairro obrigatório, referência opcional, mapa Leaflet com GPS real e toque para mover o pino. Aviso de duplicata: até 2 itens não `VALIDADA` com "Confirmar este" (escondido se o autor for o próprio usuário). Etapa 3: revisão. No envio: **redimensionar a foto** (máx. 1600 px, JPEG 0,8, porque fotos de celular passam do limite de 5 MB), depois upload, depois create, depois navega ao detalhe. Removidos: fotos demo do Unsplash e a concatenação `address — bairro` |
| `#/ocorrencia/:id` | Em paralelo: `GET /occurrences/:id`, `/:id/history`, `/:id/confirmations` e `/:id/validations` (se houver `resolution`) | **Confirmar:** escondido se `VALIDADA` ou se o usuário for admin. Para o autor, mostra "Você registrou este problema" (o backend bloqueia autoconfirmação). Desabilitado se `confirmedByMe`. O 409 é tratado como "já confirmado". **Bloco Antes/Depois:** `imageUrl` × `resolution.evidenceImageUrl`, com contador `resolvidoCount/threshold`. **Votar:** só em `AGUARDANDO_VALIDACAO`, para cidadão, não autor e sem `votedByMe`. "Ainda existe" abre modal com justificativa obrigatória. Após votar, recarrega (a resposta traz o `occurrenceStatus` novo). **Linha do tempo:** `history` com label do `newStatus`, data, `changedBy.name` ("Gestão Urbana" se ADMIN) e `description` |
| `#/minhas` (visitante vê CTA) | `GET /users/me/occurrences` + `GET /users/me/confirmations` (mescla e remove duplicatas por id) | Abas Todas/Criadas/Confirmadas. "Precisa da sua validação": confirmadas em `AGUARDANDO_VALIDACAO` sem voto meu. **Diferente do mockup:** exclui as criadas por mim, porque o backend proíbe o autor de votar |
| `#/perfil` | `GET /auth/me` + listas acima | Iniciais, nome, e-mail, contadores, Sair. Sem "alternar perfil" (só em DEV, ver abaixo) |
| `#/entrar` | `POST /auth/login`, `POST /auth/register` | Abas Entrar/Criar conta, `contextMessage` e redirecionamento pós-login (ex.: volta para o registro ou o detalhe). **Senha:** mínimo de 8, 1 maiúscula e 1 número (regra do backend; o mockup dizia 6). Login por e-mail (não telefone). **"Esqueci minha senha": remover**, porque não há endpoint. **Acesso rápido:** botões com as contas do seed **só em `import.meta.env.DEV`** (úteis para testar no navegador, ausentes no build) |

### Admin (desktop-first, `#/admin`, só para role ADMIN)

| Elemento | Endpoints | Regras |
|---|---|---|
| Cabeçalho | — | Logo, nome do admin, Sair, link "Ver app do cidadão" (só leitura: o backend proíbe admin de confirmar e votar) |
| 7 KPIs clicáveis | `GET /admin/dashboard` (`total` + `byStatus`) | O clique aplica o filtro de status |
| Busca e filtros | `GET /admin/occurrences?search&category&status&page` | Filtro no servidor. O placeholder perde "código", porque o backend não busca por id |
| Tabela | mesma lista | Colunas: Ocorrência, Bairro/Local, Apoios (B3), Situação, Gerenciar |
| Modal Gerenciar | `GET /occurrences/:id`, `PATCH /admin/occurrences/:id/status`, `POST /uploads`, `POST /admin/occurrences/:id/resolution` | Mostrar **só as transições válidas** do `VALID_TRANSITIONS` do backend: RECEBIDA → Em análise; EM_ANALISE → Em execução; CONTESTADA → Retornar para análise ou para execução, com o motivo da contestação (B5). Nota obrigatória (`description`), já preenchida com os textos do mockup e editável. **Formulário de solução só em `EM_EXECUCAO`**: descrição + upload real da foto posterior (substitui o `<select>` de fotos demo). Depois de cada ação: fecha o modal, recarrega KPIs e lista, mostra toast |

### Roteamento por papel
- Login com `role === 'ADMIN'` vai para `#/admin`. Com `CITIZEN`, para o app do cidadão.
- A barra de demonstração do topo (alternar Cidadão/Admin, "Resetar", selo "MVP Interativo") **não entra no produto**: o papel é decidido pelo token.

---

## 7. O que do mockup é descartado ou adaptado (resumo)

| Mockup | Destino |
|---|---|
| Usuários fake, troca de persona, "Restaurar dados" | Removido. Em DEV, login rápido com as contas do seed |
| `mapCoords {x,y}` em % | Substituído por lat/lng reais com Leaflet |
| `distanceLabel`, `relativeTime`, `createdAt` em texto | Calculados a partir de `createdAt` ISO e do GPS |
| `solution` / `contestation` embutidos | `resolution` (findById) + resumo de validações + B5 |
| Autor conta como 1ª confirmação | Começa em 0 (regra do backend) |
| Bairro no cadastro do usuário | Removido (a API não tem esse campo; ver decisão D1) |
| Recuperar senha | Removido (sem endpoint) |
| Fotos demo Unsplash | Removidas. Só a imagem do hero continua remota, com fallback em gradiente (como no mockup) |

---

## 8. Fases de implementação (com verificação)

| Fase | Entrega | Como verificar |
|---|---|---|
| **F0** Validar backend | `npm install`, `npx prisma generate`, `npx prisma migrate deploy`, `npm run db:seed`, `npm test`, `npm run dev` | Testes passando (o README fala em 26) e `GET /api/v1/health` retorna `{status:"ok"}` |
| **F1** Pré-requisitos backend | B1–B5 (+B7), cada um com um teste novo | `npm test` verde, incluindo os testes novos |
| **F2** Esqueleto frontend | Vite+Preact+TS+Tailwind com tokens, proxy, `api/client`, sessão, roteador, shells (frame do celular e admin), Toast, Modal, BottomNav, Logo | Login com `maria@resolveai.dev / Citizen@123` no navegador, o nome aparece no Perfil. Admin cai em `#/admin` |
| **F3** Cidadão: leitura | Início, Explorar (lista + mapa), Detalhe (leitura) | As 6 ocorrências do seed aparecem com o status certo. Filtros e busca alteram os resultados |
| **F4** Cidadão: ações | Wizard (upload + create + duplicatas), confirmar, votar, contestar, Minhas, Perfil, Auth completo | Criar ocorrência com foto real e vê-la no detalhe. Confirmar com outra conta faz o contador subir |
| **F5** Admin | KPIs, filtros, tabela, modal com transições e solução | Ver o roteiro abaixo |
| **F6** Testes | Vitest em `lib/` (status, format, haversine, parse de `ApiError`) + roteiro manual | `npm test` no frontend + roteiro executado sem erros |

**Roteiro E2E manual (F6), executado no navegador:**
1. Maria cria uma ocorrência com foto e GPS. O status é Recebida e a linha do tempo tem 1 item.
2. João confirma (contador 1). Maria não consegue confirmar a própria ocorrência.
3. Admin: Em análise, depois Em execução, depois registra solução com foto. Status: Aguardando validação.
4. João vota "Resolvido" (1/2). Ana vota "Resolvido" e a ocorrência fica **Validada**. Maria (autora) não vê botões de voto.
5. Repetir os passos 1–3 e Pedro vota "Ainda existe" com justificativa: **Contestada**, motivo visível no detalhe e no modal do admin. O admin retorna para Em execução.
6. Visitante (deslogado) navega por Início e Explorar. Ao tocar em Registrar, cai no Login e, depois de entrar, volta ao wizard.

**Comando de dev (alvo):** backend `npm run dev` (porta 3000) + `cd frontend && npm run dev` (porta 5173). Abrir `http://localhost:5173`.

---

## 9. Preparação para o APK (depois, não agora)

Já garantido pelo plano: build estático, hash routing, URLs de imagem relativas (B2), câmera via `<input capture>` e GPS via `navigator.geolocation`.
Quando chegar a hora:
- `npm i @capacitor/core @capacitor/cli @capacitor/android` e `npx cap add android`;
- `VITE_API_URL` apontando para o IP da máquina na rede (ou um servidor com HTTPS);
- liberar cleartext HTTP em dev;
- permissões de câmera e localização no `AndroidManifest`.

---

## 10. Decisões em aberto (recomendação primeiro)

- **D1 — Bairro no cadastro:** **remover o campo** (recomendado, porque não há onde salvar). A alternativa é adicionar `neighborhood String?` ao `User` (migration + schema + register).
- **D2 — B6 "minhas validações":** **pular por enquanto** (recomendado). O Perfil fica com 2 contadores.
- **D3 — Mapa:** **Leaflet real** (recomendado: usa as coordenadas da API e o GPS do APK). A alternativa é manter a grade decorativa do mockup, que deixa de fazer sentido com dados reais.
- **D4 — Pasta:** `frontend/` dentro deste repositório (recomendado: um só repo, proxy simples). A alternativa é um repositório separado.
