// Roteiro E2E no Chrome real (playwright-core), contra um banco DESCARTÁVEL recém-semeado.
// Uso: node e2e/run.mjs [baseUrl] [pastaUploads]
// Cobre os critérios de conclusão das tarefas das Fases 2 a 6 de TASKS_FRONTEND.md.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'

const BASE = process.argv[2] || 'http://localhost:5180'
const UPLOADS = process.argv[3] || path.resolve('..', 'uploads')
const results = []
const serverErrors = []
const consoleErrors = []

function check(name, ok, extra = '') {
  results.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`)
}

// ---------- PNG aleatório (incompressível) para simular foto grande de celular ----------
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function makePng(file, w, h) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  const raw = Buffer.alloc((w * 3 + 1) * h)
  for (let i = 0; i < raw.length; i++) raw[i] = (Math.random() * 256) | 0
  for (let y = 0; y < h; y++) raw[y * (w * 3 + 1)] = 0
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 0 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
  fs.writeFileSync(file, png)
  return png.length
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-e2e-'))
const bigPhoto = path.join(tmp, 'foto-grande.png')
const smallPhoto = path.join(tmp, 'foto-depois.png')
const bigSize = makePng(bigPhoto, 2400, 1800)
makePng(smallPhoto, 640, 480)

// ---------- navegador ----------
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const context = await browser.newContext({
  viewport: { width: 1100, height: 900 },
  permissions: ['geolocation'],
  geolocation: { latitude: -23.5512, longitude: -46.6345 },
  locale: 'pt-BR',
})
const page = await context.newPage()
page.on('console', (m) => {
  // 401 de login com senha errada é esperado; o resto conta como erro
  if (m.type() === 'error' && !/401|409|status of 4\d\d/.test(m.text())) consoleErrors.push(m.text())
})
page.on('pageerror', (e) => consoleErrors.push(String(e)))
page.on('response', (r) => r.status() >= 500 && serverErrors.push(`${r.status()} ${r.url()}`))

const hash = () => page.evaluate(() => location.hash)
const sleep = (ms) => page.waitForTimeout(ms)

async function open(route) {
  await page.goto(`${BASE}/#${route}`)
  await sleep(900)
}
async function logoutHard() {
  await page.goto(`${BASE}/#/`)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await sleep(600)
}
async function toastText(re, timeout = 5000) {
  try {
    await page.locator('[role=status]', { hasText: re }).first().waitFor({ timeout })
    return true
  } catch {
    return false
  }
}
async function login(email, password = 'Citizen@123') {
  await logoutHard()
  await open('/entrar')
  await page.fill('#authLoginEmail', email)
  await page.fill('#authLoginPassword', password)
  await page.click('button[type=submit]:has-text("Entrar na conta")')
  await sleep(1200)
}
async function apiToken(email, password = 'Citizen@123') {
  return page.evaluate(
    async ([e, p]) => (await (await fetch('/api/v1/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: p }) })).json()).token,
    [email, password],
  )
}
async function statusLabel() {
  return (await page.locator('[data-testid=detail-status]').innerText()).trim()
}
async function exploreCount() {
  await sleep(900)
  return (await page.locator('[data-testid=explore-count]').innerText()).trim()
}

try {
  // ================= FASE 3 (visitante, banco recém-semeado) =================
  await logoutHard()
  check('Início: Registradas = 6', (await page.locator('[data-testid=count-total]').innerText()) === '6')
  check('Início: Acompanhadas = 5', (await page.locator('[data-testid=count-followed]').innerText()) === '5')
  check('Início: Validadas = 1', (await page.locator('[data-testid=count-validated]').innerText()) === '1')
  check('Início: 3 ocorrências próximas', (await page.locator('[data-testid=nearby-item]').count()) === 3)
  check('Início: hero presente', await page.locator('text=mais bem cuidada.').isVisible())

  await page.click('button[aria-label="Notificações e validações pendentes"]')
  await sleep(400)
  check('Drawer de notificações abre', await page.locator('text=Atualizações da comunidade').isVisible())
  await page.locator('text=Últimas movimentações').locator('xpath=..').locator('button').first().click()
  await sleep(900)
  check('Item do drawer abre o detalhe', (await hash()).startsWith('#/ocorrencia/'))
  await open('/')
  await page.click('button[aria-label="Menu rápido e conta"]')
  await sleep(400)
  check('Menu rápido: modo visitante', await page.locator('text=Modo visitante').isVisible())
  await page.locator('#sheet-root > div').click({ position: { x: 200, y: 30 } }) // fundo escuro acima do painel
  await sleep(300)
  check('Drawer fecha ao tocar no fundo', !(await page.locator('text=Modo visitante').isVisible()))

  await open('/explorar')
  check('Explorar: 6 registros', (await exploreCount()).startsWith('6 '))
  await page.fill('input[type=search]', 'Rua')
  check('Explorar: busca "Rua" → 2', (await exploreCount()).startsWith('2 '))
  const ids = await page.locator('[data-testid=occurrence-card] h3').allInnerTexts()
  check('Busca "Rua": Rua das Flores + Rua do Comércio', ids.some((t) => t.includes('Rua das Flores')) && ids.some((t) => t.includes('Rua do Comércio')))
  await page.fill('input[type=search]', '')
  await sleep(500)
  await page.click('button:has-text("Contestada")')
  check('Explorar: chip Contestada → 1', (await exploreCount()).startsWith('1 '))
  await page.click('button:has-text("Todas situações")')
  await page.fill('input[type=search]', 'zzzz-nada')
  await sleep(900)
  await page.click('button:has-text("Limpar filtros")')
  check('Explorar: Limpar filtros → 6', (await exploreCount()).startsWith('6 '))

  await page.click('button:has-text("Mapa")')
  await page.locator('[data-pin]').first().waitFor({ timeout: 8000 })
  check('Mapa: 1 pino (seed-occ-1)', (await page.locator('[data-pin]').count()) === 1)
  const pinColor = await page.locator('[data-pin]').first().evaluate((el) => getComputedStyle(el).backgroundColor)
  check('Mapa: pino com a cor de Recebida', pinColor === 'rgb(71, 85, 105)', pinColor)
  await page.locator('[data-pin]').first().click()
  await sleep(300)
  check('Mapa: card do selecionado', await page.locator('[data-testid=map-card]:has-text("Abrir detalhes e participar")').isVisible())
  await page.click('button:has-text("Lista")')

  await open('/ocorrencia/seed-occ-4')
  check('Detalhe seed-occ-4: Aguardando validação', (await statusLabel()) === 'Aguardando validação')
  check('Detalhe seed-occ-4: linha do tempo com 4 itens', (await page.locator('[data-testid=timeline] li').count()) === 4)
  await open('/ocorrencia/seed-occ-5')
  check('Detalhe seed-occ-5: bloco rosa com justificativa da Ana', (await page.locator('[data-testid=contestation]').innerText()).includes('Passei no local hoje'))
  await open('/ocorrencia/seed-occ-6')
  check('Detalhe seed-occ-6: Validada e 2/2', (await statusLabel()) === 'Validada' && (await page.locator('[data-testid=vote-count]').innerText()).startsWith('2/2'))
  await open('/ocorrencia/inexistente')
  check('Detalhe inexistente: não encontrada', await page.locator('text=Ocorrência não encontrada').isVisible())

  // ================= FASE 2 (guardas e autenticação) =================
  await open('/admin')
  check('Visitante em #/admin → #/', (await hash()) === '#/')
  await page.click('nav button:has-text("Registrar")')
  await sleep(500)
  check('Registrar sem login → #/entrar', (await hash()) === '#/entrar')
  check(
    'Mensagem de contexto do registro',
    (await page.locator('[data-testid=auth-context]').innerText()).includes('Entre ou crie uma conta gratuita para registrar uma ocorrência urbana.'),
  )
  check('Bottom nav escondida no login', (await page.locator('nav[aria-label="Navegação principal do cidadão"]').count()) === 0)
  await page.fill('#authLoginEmail', 'maria@resolveai.dev')
  await page.fill('#authLoginPassword', 'errada123')
  await page.click('button[type=submit]:has-text("Entrar na conta")')
  check('Senha errada → "Credenciais inválidas."', await toastText('Credenciais inválidas.'))
  await page.fill('#authLoginPassword', 'Citizen@123')
  await page.click('button[type=submit]:has-text("Entrar na conta")')
  check('Login Maria → toast de boas-vindas', await toastText('Bem-vindo(a) de volta, Maria Silva!'))
  await sleep(500)
  check('Pós-login volta ao wizard (#/registrar)', (await hash()) === '#/registrar')

  // cadastro
  await logoutHard()
  await open('/entrar')
  await page.click('button[role=tab]:has-text("Criar conta")')
  await page.fill('#regNameInput', 'Maria Repetida')
  await page.fill('#regEmailInput', 'maria@resolveai.dev')
  await page.click('button:has-text("Continuar")')
  await page.fill('#regPasswordInput', 'Senha1234')
  await page.fill('#regPasswordConfirmInput', 'Senha1234')
  await page.click('button:has-text("Concluir cadastro")')
  check('Cadastro com e-mail usado → "E-mail já cadastrado."', await toastText('E-mail já cadastrado.'))
  await page.click('button:text-is("Voltar")')
  await page.fill('#regEmailInput', `novo${Date.now()}@teste.dev`)
  await page.fill('#regNameInput', 'Carla Nova')
  await page.click('button:has-text("Continuar")')
  await page.fill('#regPasswordInput', 'fraca')
  await page.fill('#regPasswordConfirmInput', 'fraca')
  await page.click('button:has-text("Concluir cadastro")')
  check('Senha fraca bloqueada no cliente', await page.locator('p:has-text("A senha precisa de 8+ caracteres")').first().isVisible())
  await page.fill('#regPasswordInput', 'Senha1234')
  await page.fill('#regPasswordConfirmInput', 'Senha1234')
  await page.click('button:has-text("Concluir cadastro")')
  check('Cadastro válido → toast', await toastText('Conta criada com sucesso!'))
  await sleep(500)
  check('Cadastro válido → Início logado', (await hash()) === '#/')

  await login('admin@resolveai.dev', 'Admin@123')
  check('Login admin → #/admin', (await hash()) === '#/admin')

  // ================= FASE 5 (leitura, banco ainda no estado do seed) =================
  await sleep(600)
  const kpi = async (k) => (await page.locator(`[data-testid=kpi-${k}] span`).first().innerText()).trim()
  check('KPI Total = 6', (await kpi('TOTAL')) === '6')
  const per = await Promise.all(['RECEBIDA', 'EM_ANALISE', 'EM_EXECUCAO', 'AGUARDANDO_VALIDACAO', 'CONTESTADA', 'VALIDADA'].map(kpi))
  check('KPI: 1 em cada status', per.every((v) => v === '1'), per.join(','))
  await page.click('[data-testid=kpi-EM_ANALISE]')
  await sleep(700)
  check('Filtro Em análise → 1 linha', (await page.locator('[data-testid=admin-row]').count()) === 1)
  await page.click('[data-testid=kpi-TOTAL]')
  await page.fill('input[type=search]', 'Centro')
  await sleep(900)
  check('Busca "Centro" → 3 linhas', (await page.locator('[data-testid=admin-row]').count()) === 3)
  await page.fill('input[type=search]', '')
  await sleep(700)

  const manage = async (title) => {
    await page.locator('[data-testid=admin-row]', { hasText: title }).locator('button:has-text("Gerenciar")').click()
    await page.locator('[data-testid=manage-modal]').waitFor()
  }
  await manage('Poste sem luz corrigido')
  check('seed-occ-6 (Validada): nenhuma transição', (await page.locator('[data-testid=manage-modal] button:has-text("Marcar")').count()) === 0)
  await page.click('[data-testid=manage-modal] button:has-text("Fechar")')

  await manage('Buraco na Rua das Flores')
  const btns = await page.locator('[data-testid=manage-modal] button:has-text("Marcar")').allInnerTexts()
  check('seed-occ-1 (Recebida): só "Marcar Em análise"', btns.length === 1 && btns[0].includes('Em análise'), btns.join('|'))
  await page.click('[data-testid=manage-modal] button:has-text("Marcar Em análise")')
  check('Toast "Situação atualizada para"', await toastText('Situação atualizada para "Em análise".'))
  await sleep(800)
  check('KPI Em análise sobe para 2', (await kpi('EM_ANALISE')) === '2')

  await manage('Buraco tampado mas abriu novamente')
  const contestText = await page.locator('[data-testid=admin-contestation]').innerText()
  check('seed-occ-5: contestação da Ana no modal', contestText.includes('Ana Ferreira') && contestText.includes('Passei no local hoje'))
  await page.click('button:has-text("Retornar para Execução")')
  await sleep(900)
  check('Retornar para Execução → Em execução', (await page.locator('[data-testid=admin-row]', { hasText: 'Buraco tampado' }).innerText()).includes('Em execução'))

  await manage('Lixo acumulado no Parque Municipal')
  await page.fill('#adminSolDesc', 'Coleta extraordinária realizada e área limpa.')
  await page.setInputFiles('[data-testid=solution-file]', smallPhoto)
  await page.click('button:has-text("Registrar solução e enviar")')
  check('Solução registrada → toast', await toastText('Solução registrada! Aguardando validação comunitária.', 8000))
  await sleep(800)
  check('seed-occ-3 → Aguardando validação', (await page.locator('[data-testid=admin-row]', { hasText: 'Lixo acumulado' }).innerText()).includes('Aguardando validação'))
  await open('/ocorrencia/seed-occ-3')
  const afterSrc = await page.locator('img[alt="Foto depois da solução"]').getAttribute('src')
  const afterOk = await page.locator('img[alt="Foto depois da solução"]').evaluate((img) => img.complete && img.naturalWidth > 0)
  check('Detalhe seed-occ-3: foto "Depois" enviada', afterSrc.startsWith('/uploads/') && afterOk, afterSrc)

  // ================= FASE 4 (participação) =================
  await login('joao@resolveai.dev')
  await sleep(800)
  check('João vê banner de validação (seed-occ-4)', (await page.locator('[data-testid=validate-banner]').innerText()).includes('Calçada quebrada'))
  await open('/ocorrencia/seed-occ-1')
  const before = await page.locator('[data-testid=confirmation-count]').innerText()
  await page.click('[data-testid=confirm-button]')
  check('Confirmar → toast', await toastText('Sua confirmação foi adicionada'))
  await sleep(900)
  const after = await page.locator('[data-testid=confirmation-count]').innerText()
  check('Confirmar → contador +1', parseInt(after) === parseInt(before) + 1, `${before} → ${after}`)
  check('Confirmar → botão desabilitado', await page.locator('[data-testid=confirm-button]').isDisabled())
  await page.reload()
  await sleep(1200)
  check('Recarregar mantém desabilitado (B4)', await page.locator('[data-testid=confirm-button]:has-text("Você já confirmou")').isDisabled())

  await open('/ocorrencia/seed-occ-4')
  await page.click('[data-testid=confirm-button]')
  await sleep(1200)
  await open('/minhas')
  await sleep(800)
  check('João: seed-occ-4 em "Precisa da sua validação"', (await page.locator('[data-testid=needs-action]').innerText()).includes('Calçada quebrada'))
  const needsCount = await page.locator('[data-testid=needs-action] button').count()
  const badge = (await page.locator('[data-testid=nav-my-badge]').innerText()).trim()
  check('Badge da aba Minhas = itens pendentes (seed-occ-3 e seed-occ-4)', needsCount === 2 && badge === '2', `badge ${badge}, lista ${needsCount}`)

  // duplicidade
  await open('/registrar')
  await page.fill('#wizardTitleInput', 'Outro buraco no Centro')
  await page.click('button:has-text("Buracos e vias")')
  await page.click('button:has-text("Continuar para localização")')
  await page.fill('#wizardDescInput', 'Buraco grande na via, perto do cruzamento.')
  await page.fill('#wizardNeighborhoodInput', 'Centro')
  await page.locator('#wizardAddressInput').click()
  await sleep(1000)
  const warn = await page.locator('[data-testid=similar-warning]').innerText()
  check('Aviso de ocorrência semelhante (seed-occ-1/5)', warn.includes('Buraco na Rua das Flores') && warn.includes('Buraco tampado'))
  await page.locator('[data-testid=similar-warning] div', { hasText: 'Buraco tampado' }).locator('button:has-text("Confirmar este")').click()
  await sleep(1300)
  check('"Confirmar este" leva ao detalhe com botão desabilitado', (await hash()) === '#/ocorrencia/seed-occ-5' && (await page.locator('[data-testid=confirm-button]').isDisabled()))

  // Votação seed-occ-4 até Validada: Ana (1/2) e João (2/2)
  await login('ana@resolveai.dev')
  await open('/ocorrencia/seed-occ-4')
  await page.click('button:has-text("Problema resolvido")')
  check('Ana vota Resolvido → toast', await toastText('Obrigado por ajudar a verificar'))
  await sleep(900)
  check('Contagem 1/2 após Ana', (await page.locator('[data-testid=vote-count]').innerText()).startsWith('1/2'))
  await login('joao@resolveai.dev')
  await open('/ocorrencia/seed-occ-4')
  await page.click('button:has-text("Problema resolvido")')
  check('João vota → quórum atingido', await toastText('atingiu o quórum'))
  await sleep(900)
  check('seed-occ-4 → Validada', (await statusLabel()) === 'Validada')

  // ================= Roteiro E2E (T-6.1.2) =================
  async function createAsMaria(title, withGps) {
    await login('maria@resolveai.dev')
    await open('/registrar')
    await page.setInputFiles('[data-testid=device-input]', bigPhoto)
    await page.fill('#wizardTitleInput', title)
    await page.click('button:has-text("Iluminação pública")')
    await page.click('button:has-text("Continuar para localização")')
    await page.fill('#wizardDescInput', 'Poste apagado há vários dias, trecho muito escuro à noite.')
    await page.fill('#wizardNeighborhoodInput', 'Jardim Teste')
    await page.fill('#wizardAddressInput', 'Rua Teste, 10')
    if (withGps) {
      await page.click('button:has-text("Usar GPS atual")')
      await toastText('Localização obtida via GPS')
    }
    await page.click('button:has-text("Revisar ocorrência")')
    await page.click('button:has-text("Enviar ocorrência agora")')
    await page.waitForFunction(() => location.hash.startsWith('#/ocorrencia/c'), null, { timeout: 15000 })
    await sleep(1200)
    return (await hash()).replace('#/ocorrencia/', '')
  }

  const occA = await createAsMaria('Poste apagado na Rua Teste', true)
  check('1. Maria cria com foto e GPS → Recebida', (await statusLabel()) === 'Recebida')
  check('1. Linha do tempo com 1 item', (await page.locator('[data-testid=timeline] li').count()) === 1)
  const imgOk = await page.locator('img.h-52').evaluate((img) => img.complete && img.naturalWidth > 0 && img.src.includes('/uploads/'))
  check('1. Foto visível no detalhe', imgOk)
  const newest = fs
    .readdirSync(UPLOADS)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .map((f) => ({ f, t: fs.statSync(path.join(UPLOADS, f)).mtimeMs, s: fs.statSync(path.join(UPLOADS, f)).size }))
    .sort((a, b) => b.t - a.t)
  const resized = newest.find((x) => /\.jpg$/i.test(x.f))
  check('Foto > 5 MB aceita após redimensionar (< 1 MB salvo)', bigSize > 5 * 1024 * 1024 && resized && resized.s < 1024 * 1024, `original ${(bigSize / 1048576).toFixed(1)} MB → ${resized ? (resized.s / 1024).toFixed(0) + ' KB' : '?'}`)
  check('1. Maria (autora) não tem botão de confirmar', (await page.locator('[data-testid=author-note]').isVisible()) && (await page.locator('[data-testid=confirm-button]').count()) === 0)
  await open('/explorar')
  await page.click('button:has-text("Mapa")')
  await sleep(1500)
  check('Nova ocorrência aparece como pino no mapa', (await page.locator(`[data-pin="${occA}"]`).count()) === 1)
  await page.click('button:has-text("Lista")')

  await login('joao@resolveai.dev')
  await open(`/ocorrencia/${occA}`)
  await page.click('[data-testid=confirm-button]')
  await sleep(1000)
  check('2. João confirma (contador 1)', (await page.locator('[data-testid=confirmation-count]').innerText()).startsWith('1 '))

  async function adminToValidation(title) {
    await login('admin@resolveai.dev', 'Admin@123')
    await sleep(600)
    await manage(title)
    await page.click('[data-testid=manage-modal] button:has-text("Marcar Em análise")')
    await sleep(900)
    await manage(title)
    await page.click('[data-testid=manage-modal] button:has-text("Marcar Em execução")')
    await sleep(900)
    await manage(title)
    await page.fill('#adminSolDesc', 'Lâmpada e reator substituídos.')
    await page.setInputFiles('[data-testid=solution-file]', smallPhoto)
    await page.click('button:has-text("Registrar solução e enviar")')
    await toastText('Solução registrada!', 8000)
    await sleep(900)
  }
  await adminToValidation('Poste apagado na Rua Teste')
  check('3. Admin: análise → execução → solução', (await page.locator('[data-testid=admin-row]', { hasText: 'Poste apagado na Rua Teste' }).innerText()).includes('Aguardando validação'))

  await login('joao@resolveai.dev')
  await open(`/ocorrencia/${occA}`)
  await page.click('button:has-text("Problema resolvido")')
  await sleep(1000)
  check('4. João vota Resolvido (1/2)', (await page.locator('[data-testid=vote-count]').innerText()).startsWith('1/2'))
  await login('maria@resolveai.dev')
  await open(`/ocorrencia/${occA}`)
  check('4. Maria (autora) não vê botões de voto', (await page.locator('button:has-text("Problema resolvido")').count()) === 0 && (await page.locator('text=Você registrou esta ocorrência').isVisible()))
  await login('ana@resolveai.dev')
  await open(`/ocorrencia/${occA}`)
  await page.click('button:has-text("Problema resolvido")')
  await sleep(1000)
  check('4. Ana vota → Validada', (await statusLabel()) === 'Validada')

  const occB = await createAsMaria('Segundo poste apagado', false)
  await adminToValidation('Segundo poste apagado')
  await login('pedro@resolveai.dev')
  await open(`/ocorrencia/${occB}`)
  await page.click('button:has-text("Problema ainda existe")')
  await page.click('button:has-text("Enviar contestação")')
  check('5. Justificativa obrigatória', await toastText('Escreva uma breve justificativa'))
  await page.fill('#contestationReasonInput', 'Continua apagado, passei ontem à noite.')
  await page.click('button:has-text("Enviar contestação")')
  check('5. Toast de contestação', await toastText('Contestação registrada.'))
  await sleep(1000)
  check('5. Pedro contesta → Contestada', (await statusLabel()) === 'Contestada')
  check('5. Motivo visível no detalhe', (await page.locator('[data-testid=contestation]').innerText()).includes('Continua apagado'))
  await login('admin@resolveai.dev', 'Admin@123')
  await sleep(600)
  await manage('Segundo poste apagado')
  check('5. Motivo visível no admin', (await page.locator('[data-testid=admin-contestation]').innerText()).includes('Pedro Souza'))
  await page.click('button:has-text("Retornar para Execução")')
  await sleep(900)
  check('5. Admin retorna para Em execução', (await page.locator('[data-testid=admin-row]', { hasText: 'Segundo poste' }).innerText()).includes('Em execução'))

  await logoutHard()
  await open('/explorar')
  check('6. Visitante navega por Explorar', (await exploreCount()).includes('registro'))
  await page.click('nav button:has-text("Registrar")')
  await sleep(500)
  await page.fill('#authLoginEmail', 'pedro@resolveai.dev')
  await page.fill('#authLoginPassword', 'Citizen@123')
  await page.click('button[type=submit]:has-text("Entrar na conta")')
  await sleep(1200)
  check('6. Após login volta ao wizard', (await hash()) === '#/registrar' && (await page.locator('text=1. Fotografia e identificação').isVisible()))

  // ================= Perfil, Minhas, rotas, sessão =================
  await login('maria@resolveai.dev')
  await open('/perfil')
  await sleep(600)
  check('Perfil Maria: nome', (await page.locator('[data-testid=profile-name]').innerText()) === 'Maria Silva')
  check('Perfil Maria: 4 registros (2 seed + 2 E2E)', (await page.locator('[data-testid=profile-created]').innerText()) === '4')
  await open('/minhas')
  await page.click('button:has-text("Criadas")')
  await sleep(300)
  check('Minhas: aba Criadas lista 4', (await page.locator('[data-testid=occurrence-card]').count()) === 4)
  await page.click('button:has-text("Confirmadas")')
  await sleep(300)
  check('Minhas: aba Confirmadas lista 1 (seed-occ-2)', (await page.locator('[data-testid=occurrence-card]').count()) === 1)
  await page.click('button:has-text("Todas")')

  await open('/admin')
  check('Cidadão em #/admin → #/', (await hash()) === '#/')

  await open('/perfil')
  await page.click('button:has-text("Sair da conta")')
  check('Sair → toast "Sessão encerrada."', await toastText('Sessão encerrada.'))
  check('Sair → #/entrar', (await hash()) === '#/entrar')

  await login('maria@resolveai.dev')
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mp.session'))
    s.token = 'token-adulterado'
    localStorage.setItem('mp.session', JSON.stringify(s))
  })
  await page.reload()
  await open('/minhas')
  await sleep(800)
  check('Token inválido → #/entrar', (await hash()) === '#/entrar')
  check('Mensagem "Sua sessão expirou. Entre novamente."', (await page.locator('[data-testid=auth-context]').innerText()).includes('Sua sessão expirou. Entre novamente.'))
  void apiToken
} catch (e) {
  check(`Execução interrompida: ${e.message.split('\n')[0]}`, false)
  await page.screenshot({ path: path.join(tmp, 'falha.png') })
  console.log('captura da falha:', path.join(tmp, 'falha.png'))
}

check('Sem erros no console do navegador', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '))
check('Sem respostas 5xx da API', serverErrors.length === 0, serverErrors.slice(0, 3).join(' | '))

await browser.close()
const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} verificações passaram`)
process.exit(failed.length ? 1 : 0)
