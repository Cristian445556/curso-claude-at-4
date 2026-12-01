// Graba un vídeo del formulario de platos usándolo solo con el teclado.
// Requisitos: API en :3000 (con seed) y web-admin en :4200.
// Uso: node e2e/dish-form-keyboard.mjs  → e2e/videos/dish-form-keyboard.webm
import { chromium } from 'playwright'
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:4200'
const API = process.env.API_URL ?? 'http://localhost:3000/api/v1'
const EMAIL = 'admin@resttek.com'
const PASSWORD = 'admin@resttek.com'
const DELAY = 700
const OUT = new URL('./videos/', import.meta.url).pathname

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

const login = await (await fetch(`${API}/auth/login`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, password: PASSWORD })
})).json()
const token = login.token ?? login.accessToken
const restaurants = await (await fetch(`${API}/restaurants`, { headers: { authorization: `Bearer ${token}` } })).json()
const restaurantId = restaurants[0].id

const browser = await chromium.launch({ channel: 'chrome' })
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: OUT, size: { width: 1280, height: 800 } }
})
const page = await context.newPage()
const pause = (ms = DELAY) => page.waitForTimeout(ms)
const press = async (key) => { await page.keyboard.press(key); await pause() }
const type = async (text) => { await page.keyboard.type(text, { delay: 90 }); await pause() }

// Login solo con teclado
await page.goto(`${BASE}/login`)
await page.locator('#email').focus()
await type(EMAIL); await press('Tab'); await type(PASSWORD); await press('Enter')
await page.waitForURL('**/dashboard')

// Abrir el formulario de nuevo plato
await page.goto(`${BASE}/restaurants/${restaurantId}/dishes/new`)
await page.waitForSelector('#name')
await pause(1200)

// 1) Guardar con datos incorrectos: nombre vacío y precio 0
await press('Tab')            // enlace "Saltar al contenido principal"
await press('Enter')          // el foco pasa al contenido principal
await press('Tab')            // enlace "volver"
await press('Tab')            // nombre
await press('Tab')            // precio
await page.keyboard.press('Control+a'); await type('0')
for (let i = 0; i < 5; i++) await press('Tab') // categoría, disponible, descripción, ingrediente, cantidad
await press('Tab')            // botón añadir ingrediente
await press('Tab')            // cancelar
await press('Tab')            // guardar
await press('Enter')
await pause(2500)             // resumen de errores con foco

// Ir al primer error desde el resumen (Tab al primer enlace + Enter)
await press('Tab')
await press('Enter')
await pause(1500)

// 2) Añadir un ingrediente y eliminarlo (el foco está ahora en "Nombre")
for (let i = 0; i < 5; i++) await press('Tab') // precio, categoría, disponible, descripción, ingrediente
await press('ArrowDown')                  // elegir primer ingrediente
await press('Tab')                        // cantidad
await page.keyboard.press('Control+a'); await type('2')
await press('Tab')                        // botón añadir
await press('Enter')
await pause(1500)
for (let i = 0; i < 3; i++) await press('Shift+Tab') // cantidad, ingrediente, botón eliminar del chip
await press('Enter')
await pause(1500)

// 3) Rellenar con datos correctos y guardar (foco en "Ingrediente")
for (let i = 0; i < 5; i++) await press('Shift+Tab') // descripción, disponible, categoría, precio, nombre
await type('Ensalada accesible')
await press('Tab')
await page.keyboard.press('Control+a'); await type('9.5')
await press('Tab'); await press('ArrowDown')          // categoría: siguiente opción
await press('Tab')                                    // disponible
await press('Tab'); await type('Plato creado solo con teclado')
await press('Tab'); await press('ArrowDown')          // ingrediente
await press('Tab'); await page.keyboard.press('Control+a'); await type('3')
await press('Tab'); await press('Enter')              // añadir ingrediente
await pause(1500)
await press('Tab'); await press('Tab')                // cancelar, guardar
await press('Enter')
await page.waitForURL('**/dishes', { timeout: 8000 }).catch(async e => { await page.screenshot({ path: '/tmp/claude-1001/fail.png' }); console.log(await page.evaluate(() => document.activeElement?.outerHTML)); throw e })
await pause(2500)

const video = page.video()
await context.close()
await browser.close()
renameSync(await video.path(), `${OUT}dish-form-keyboard.webm`)
console.log('Vídeo:', `${OUT}dish-form-keyboard.webm`, readdirSync(OUT))
