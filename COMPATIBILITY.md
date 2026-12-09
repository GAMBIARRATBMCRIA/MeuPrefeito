# Relatório de Compatibilidade: MACKUP.html ↔ ARCHITECTURE.md

Análise completa das divergências entre o protótipo interativo (`MACKUP.html`) e o contrato de API proposto (`ARCHITECTURE.md`).

---

## Resumo Executivo

| Categoria | Total | Requer mudança no API | Frontend adapta |
|---|---|---|---|
| Campos faltando no modelo Prisma | 1 | ✅ SIM | — |
| Formato de dados divergente | 4 | — | ✅ SIM |
| Endpoints já cobertos | 5 | — | Mapeamento simples |
| Dados somente de protótipo | 3 | — | Descartar |

---

## 1. MUDANÇA OBRIGATÓRIA NO API — Campo `neighborhood`

**Impacto: Alto — o protótipo usa `neighborhood` em 6+ lugares distintos.**

O modelo `Occurrence` da ARCHITECTURE.md tem apenas o campo `address`, mas o protótipo usa `neighborhood` para:
- Busca no painel admin (filtro de texto, linha 2443)
- Coluna "Localização" na tabela admin (linha 2546)
- Cabeçalho do modal admin: `"${occ.neighborhood} — ${occ.address}"` (linha 2603)
- Exibição de distância no card do cidadão
- Checagem de duplicatas: `GET /occurrences?category=X&neighborhood=Y`
- Rótulo responsivo em mobile na tabela admin (linha 2538)

### Correção em `ARCHITECTURE.md`:

**Prisma schema — adicionar ao modelo `Occurrence`:**
```prisma
neighborhood String?   // bairro da ocorrência
```

**POST /occurrences — adicionar ao request body:**
```json
{
  "title": "...",
  "description": "...",
  "address": "Rua dos Andradas, 500",
  "neighborhood": "Centro",     // ← ADICIONAR
  "categoryId": "...",
  "latitude": -30.03,
  "longitude": -51.21,
  "imageFilename": "..."
}
```

**GET /occurrences — adicionar ao query params:**
```
?neighborhood=Centro    // para checagem de duplicatas do protótipo
```

---

## 2. MAPEAMENTO DE STATUS (Frontend adapta — sem mudança no API)

**O protótipo usa strings em português; o API usa SCREAMING_SNAKE_CASE.**

| Protótipo (UI) | API (enum) |
|---|---|
| `'Recebida'` | `'RECEBIDA'` |
| `'Em análise'` | `'EM_ANALISE'` |
| `'Em execução'` | `'EM_EXECUCAO'` |
| `'Aguardando validação'` | `'AGUARDANDO_VALIDACAO'` |
| `'Validada'` | `'VALIDADA'` |
| `'Contestada'` | `'CONTESTADA'` |

**Adaptação necessária no frontend:**
```javascript
const API_TO_UI_STATUS = {
  RECEBIDA: 'Recebida',
  EM_ANALISE: 'Em análise',
  EM_EXECUCAO: 'Em execução',
  AGUARDANDO_VALIDACAO: 'Aguardando validação',
  VALIDADA: 'Validada',
  CONTESTADA: 'Contestada',
};
const UI_TO_API_STATUS = Object.fromEntries(
  Object.entries(API_TO_UI_STATUS).map(([k, v]) => [v, k])
);
```

O `STATUS_META` do protótipo (cores, ícones) já está estruturado — só trocar as chaves pelas constantes do API.

---

## 3. IDENTIFICAÇÃO DE CATEGORIA (Frontend adapta — sem mudança no API)

**O protótipo usa IDs curtos; o API usa cuid() gerado pelo Prisma.**

Protótipo:
```javascript
const CATEGORIES = [
  { id: 'vias', name: 'Buracos e vias', ... },
  { id: 'iluminacao', name: 'Iluminação pública', ... },
  // ...
];
```

O API retorna `Category` com `id` (cuid) + `slug` (string legível, ex: `"vias"`).

**Adaptação:** o frontend deve carregar categorias via `GET /categories` no boot, mapear por `slug` para exibição, e usar o `id` (cuid) nas requisições `POST /occurrences`.

---

## 4. SHAPE DOS DADOS DE SOLUÇÃO/VALIDAÇÃO (Frontend adapta)

### 4a. Solução (Resolution)

**Protótipo** embute `solution` diretamente no objeto occurrence:
```javascript
occ.solution = {
  description, afterPhoto, date,
  responsible: 'Gestão Urbana (Admin)',
  validatedByUserIds: ['usr-joao', 'usr-beatriz']
}
```

**API** separa em duas entidades:
- `Resolution`: `{ id, occurrenceId, description, afterImageFilename, createdBy, createdAt }`
- `ResolutionValidation`: linhas separadas com `{ resolutionId, userId, decision }`

**Adaptação:** ao exibir uma occurrence em `AGUARDANDO_VALIDACAO`, o frontend deve fazer:
1. `GET /occurrences/:id` → dados da occurrence
2. `GET /occurrences/:id/resolutions` (ou incluir na resposta) → resolution ativa
3. `GET /occurrences/:id/validations` → contar `RESOLVIDO` e `AINDA_EXISTE`

Recomendação: o endpoint `GET /occurrences/:id` já deve retornar `activeResolution` e `validationSummary` no payload para evitar N+1 de requests.

### 4b. Contestação

**Protótipo** embute `contestation` no objeto occurrence:
```javascript
occ.contestation = { reason: "...", date: "..." }
```

**API** não tem entidade separada. Contestação = `ResolutionValidation` com `decision: "AINDA_EXISTE"` + campo `comment`.

**Adaptação:** para exibir o painel de contestação no admin, o frontend deve:
- `GET /occurrences/:id/validations` → filtrar `decision === "AINDA_EXISTE"` para obter o motivo
- O campo `comment` da validação substitui `contestation.reason`

**Sugestão de mudança no API:** adicionar campo `comment String?` ao modelo `ResolutionValidation` para guardar o motivo da contestação.

---

## 5. CONFIRMAÇÃO PELO AUTOR (Comportamento a alinhar)

**Protótipo** conta o criador como primeira confirmação:
```javascript
// submitNewOccurrence() — linha 1907-1908
confirmationsCount: 1,
confirmedByUserIds: [user.id],
```

**API** bloqueia auto-confirmação (`@@unique([occurrenceId, userId])` + regra de negócio explícita).

**Consequência:** no protótipo, `confirmationsCount` começa em 1; na integração real começará em 0. A UI precisa estar preparada para exibir `0 confirmações`.

**Recomendação:** manter o bloqueio no API (é a regra de negócio correta). O frontend deve remover o auto-add do criador ao `confirmedByUserIds`.

---

## 6. CAMPOS SOMENTE DE PROTÓTIPO (Descartar — não precisam de suporte no API)

| Campo | Uso no protótipo | Decisão |
|---|---|---|
| `fullTitle` | Título longo descritivo | Descartar — API só tem `title`. O frontend pode gerar `fullTitle` como `${category.short}: ${title}` |
| `distanceLabel`, `timeAgoLabel` | Strings de UI computadas | Descartar — calcular no frontend a partir de `createdAt` e coordenadas do usuário |
| `coords: { x, y }` em % | Mapa SVG decorativo | Descartar — o mapa é ornamental, não usa `latitude`/`longitude` reais |
| `timeAgo` | "há 2 dias" | Calcular no frontend a partir de `createdAt` |

---

## 7. DADOS DE DEMO (Divergência menor)

| Item | Protótipo | API seed |
|---|---|---|
| Usuários demo | 3 (Mariana, Carlos, Ana) | 5 (maria, joao, ana, pedro + admin) |
| Login | Switch de persona na UI | JWT com `/auth/login` |
| IDs de occurrence | `'occ-001'` etc. | cuid() gerado |
| IDs de usuário | `'usr-mariana'` etc. | cuid() gerado |

Nenhuma mudança necessária — são dados de seed que a integração vai substituir.

---

## 8. FLUXO ADMIN — Endpoints já cobertos, apenas confirmar

O admin do protótipo executa 4 ações que mapeiam para endpoints já definidos na ARCHITECTURE.md:

| Ação no protótipo | Endpoint API |
|---|---|
| `adminChangeStatus(id, 'Em análise', note)` | `PATCH /occurrences/:id/status` → `{ status: "EM_ANALISE", note }` |
| `adminChangeStatus(id, 'Em execução', note)` | `PATCH /occurrences/:id/status` → `{ status: "EM_EXECUCAO", note }` |
| `adminHandleContestation(id, targetStatus)` | `PATCH /occurrences/:id/status` → `{ status: ..., note: reply }` |
| `adminSubmitSolution(id)` | `POST /occurrences/:id/resolutions` → `{ description, imageFilename }` |

A regra de negócio está correta: `adminSubmitSolution` nunca vai direto para `VALIDADA` — transiciona para `AGUARDANDO_VALIDACAO` e espera votos da comunidade.

---

## 9. HISTÓRICO DE OCORRÊNCIA — Compatível

O protótipo mantém `occ.history[]` com `{ date, status, actor, note }`.

O API tem `OccurrenceHistory` com campos equivalentes. O frontend deve renderizar histórico via `GET /occurrences/:id` (incluído no payload) ou endpoint dedicado.

---

## Checklist de Mudanças Necessárias

### Em `ARCHITECTURE.md` (mudanças no contrato):

- [ ] Adicionar `neighborhood String?` ao modelo Prisma `Occurrence`
- [ ] Adicionar `neighborhood` ao `POST /occurrences` request body
- [ ] Adicionar `?neighborhood=` ao `GET /occurrences` query params
- [ ] Adicionar `comment String?` ao modelo `ResolutionValidation`
- [ ] Adicionar `comment` ao `POST /occurrences/:id/validations` body
- [ ] `GET /occurrences/:id` deve retornar `activeResolution` e `validationSummary` embutidos
- [ ] Confirmar que `PATCH /occurrences/:id/status` aceita campo `note` obrigatório

### No frontend (ao integrar):

- [ ] Implementar mapeamento bidirecional de status (pt ↔ enum)
- [ ] Carregar categorias via `GET /categories` no boot, usar `slug` para lookup
- [ ] Usar `id` (cuid) da categoria em `POST /occurrences`, não o slug
- [ ] Remover auto-confirmação do criador (começar `confirmationsCount: 0`)
- [ ] Agregar dados de validação via query dedicada (não embutidos no occ)
- [ ] Calcular `distanceLabel`, `timeAgoLabel`, `fullTitle` no frontend
- [ ] Descartar `coords: { x, y }` — mapa SVG é decorativo e não conecta ao API
- [ ] Tratar `contestation.reason` → buscar em `ResolutionValidation` com `decision: "AINDA_EXISTE"`

---

*Gerado em 2026-12-09 — análise completa do MACKUP.html (2825 linhas) vs ARCHITECTURE.md*
