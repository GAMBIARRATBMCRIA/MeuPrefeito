# Meu Prefeito — Frontend

SPA em **Preact + Vite + TypeScript + Tailwind v4**, com duas áreas:

- **App do cidadão:** layout de celular. Inclui início, explorar (lista e mapa), detalhe, registro em 3 etapas, minhas ocorrências e perfil.
- **Painel administrativo:** em `#/admin`, só para `ADMIN`.

O app consome a API REST da raiz deste repositório.

## Pré-requisitos

- Node.js 20 ou mais recente, e npm
- O backend configurado, conforme o [README da raiz](../README.md): `.env`, migrations e seed

## Rodar backend + frontend

```bash
# Terminal 1 — raiz do repositório (API em :3000)
npm install
cp .env.example .env
npx prisma migrate deploy
npm run db:seed
npm run dev

# Terminal 2 — frontend (app em :5173)
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173`. Em desenvolvimento, o Vite encaminha `/api` e `/uploads` para o backend por proxy, então não há configuração de CORS a fazer.

Se a API estiver em outra porta, defina `VITE_PROXY_TARGET` em `frontend/.env.local`. Exemplo: `VITE_PROXY_TARGET=http://localhost:3010`.

## Variáveis de ambiente

Veja [.env.example](.env.example).

| Variável | Uso | Padrão |
|---|---|---|
| `VITE_API_URL` | Base da API no build | `/api/v1`, na mesma origem |
| `VITE_ASSET_BASE` | Origem das imagens `/uploads/...` | Mesma origem |
| `VITE_PROXY_TARGET` | Destino do proxy, só em dev | `http://localhost:3000` |

**Build de produção:** crie `frontend/.env.production.local` (não versionado) com este conteúdo:

```
VITE_API_URL=http://localhost:3000/api/v1
VITE_ASSET_BASE=http://localhost:3000
```

A API já libera CORS.

## Contas do seed

| Perfil | E-mail | Senha |
|---|---|---|
| Admin | `admin@resolveai.dev` | `Admin@123` |
| Cidadão | `maria@resolveai.dev`, `joao@resolveai.dev`, `ana@resolveai.dev`, `pedro@resolveai.dev` | `Citizen@123` |

Em modo dev, a tela de login mostra atalhos para essas contas. Eles não entram no build de produção.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento em `:5173` |
| `npm run build` | Checa os tipos e gera `dist/` |
| `npm run preview` | Serve `dist/` em `:4173` |
| `npm test` | Testes unitários (Vitest + jsdom) |
| `npm run typecheck` | `tsc -b` |
| `npm run e2e -- <url> [pastaUploads]` | Roteiro E2E no Chrome instalado (playwright-core) |

### Teste E2E

O roteiro cria, altera e apaga dados. Rode-o **somente contra um banco descartável recém-semeado**, nunca contra `dev.db`.

```bash
# raiz: API numa porta separada, com banco próprio
export DATABASE_URL="file:./e2e.db"   # apague e2e.db antes, para começar do zero
npx prisma migrate deploy && npx prisma db seed
PORT=3020 npm run dev

# frontend: Vite apontando para essa API
VITE_PROXY_TARGET=http://localhost:3020 npx vite --port 5180
npm run e2e -- http://localhost:5180
```

O roteiro precisa do Google Chrome instalado.

## Estrutura

```
frontend/
├── e2e/               # run.mjs (roteiro E2E) e shots.mjs (screenshots)
├── public/            # logo.svg, placeholder.svg
└── src/
    ├── api/           # client.ts (fetch + erros + token), endpoints.ts, types.ts
    ├── store/         # signals: sessão, categorias, pendências de validação
    ├── lib/           # status, formatação, geolocalização, imagem, toast, leaflet
    ├── components/    # shells, cards, modais, mapa, timeline etc.
    ├── pages/
    │   ├── citizen/   # Home, Explore, Detail, NewReport, Auth, My, Profile
    │   └── admin/     # AdminPanel, ManageModal
    ├── app.tsx        # rotas (hash) e guards
    └── styles.css     # tema Tailwind (@theme) e CSS global
```

Detalhes técnicos:

- **Rotas:** usam hash (`#/...`), para funcionar em hospedagem estática e no futuro APK.
- **Leaflet:** é carregado sob demanda, num chunk separado.
- **Fotos:** são redimensionadas no navegador antes do upload, para no máximo 1600 px em JPEG.

## APK

O empacotamento com Capacitor é a próxima etapa. O `dist/` já é estático e usa rotas por hash. Basta apontar `VITE_API_URL` e `VITE_ASSET_BASE` para o IP ou host do backend.
