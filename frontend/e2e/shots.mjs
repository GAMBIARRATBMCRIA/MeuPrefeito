// Capturas de tela das telas principais. Uso: node e2e/shots.mjs <baseUrl> <pastaSaida> [rotas...]
import { chromium } from 'playwright-core'
import path from 'node:path'

const [base = 'http://localhost:5180', out = 'e2e/shots', ...routes] = process.argv.slice(2)
const list = routes.length ? routes : ['/', '/explorar', '/ocorrencia/seed-occ-4', '/ocorrencia/seed-occ-5', '/entrar', '/minhas', '/perfil']

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } })
const errors = []

// Opcional: MP_EMAIL / MP_PASSWORD fazem login antes das capturas.
if (process.env.MP_EMAIL) {
  await page.goto(`${base}/#/`)
  await page.evaluate(async ([email, password]) => {
    const res = await fetch('/api/v1/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
    localStorage.setItem('mp.session', JSON.stringify(await res.json()))
  }, [process.env.MP_EMAIL, process.env.MP_PASSWORD || 'Citizen@123'])
  await page.reload()
}
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))

for (const r of list) {
  await page.goto(`${base}/#${r}`)
  await page.waitForTimeout(1500)
  if (process.env.MP_CLICK) {
    await page.click(process.env.MP_CLICK).catch(() => {})
    await page.waitForTimeout(800)
  }
  const name = (process.env.MP_PREFIX || '') + r.replace(/[^a-z0-9]+/gi, '_') || 'home'
  await page.screenshot({ path: path.join(out, `${name}.png`) })
}
console.log('erros de console:', errors.length ? errors : 'nenhum')
await browser.close()
