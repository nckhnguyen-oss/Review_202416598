// Ảnh giao diện V2 cho UR-06 … UR-10. Giao diện là bản build nguyên gốc của nhóm; API như ur-deep-checks.mjs.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const origin = new URL(process.env.AN_CU_API_URL).origin
assert.equal(process.env.ANCU_DISPOSABLE_DEMO, '1')
const dir = process.env.UR_DEEP_SHOTS
await mkdir(dir, { recursive: true })
const lines = []; const log = (t) => { console.log(t); lines.push(t) }
const mysql = JSON.parse(process.env.UR_DEEP_SQL)
const sql = (q) => spawnSync(mysql[0], [...mysql.slice(1), '-N', '-D', 'an_cu_sprint1'], { input: q, encoding: 'utf8' }).stdout.trim()
const pass = { demo_bql: process.env.AN_CU_BQL_PASSWORD, demo_ketoan: process.env.AN_CU_ACCOUNTANT_PASSWORD }
const tokens = {}
async function api(user, method, path, body) {
  tokens[user] ??= (await (await fetch(`${origin}/api/v1/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: user, password: pass[user] }) })).json()).accessToken
  const r = await fetch(`${origin}/api/v1${path}`, { method, headers: { Authorization: `Bearer ${tokens[user]}`, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) })
  const data = await r.json(); assert.ok(r.ok, JSON.stringify(data)); return data
}
const day = (n = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(Date.now() + n * 864e5))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
async function open(user) {
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' })).newPage()
  page.setDefaultTimeout(8000)
  page.on('dialog', (d) => d.accept())
  await page.goto(origin)
  await page.getByLabel('Tài khoản').fill(user)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(pass[user])
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.getByRole('button', { name: 'Khoản phải thu', exact: true }).waitFor()
  return page
}
const shot = async (page, name, target) => {
  if (target) await target.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(250); await page.screenshot({ path: join(dir, name) }); log(`ẢNH | ${name}`)
}
const menu = (page, name) => page.getByRole('button', { name, exact: true }).first().click()
async function apartment(page, code) { await menu(page, 'Căn hộ'); await page.getByRole('row').filter({ hasText: code }).getByRole('button').first().click(); await page.getByRole('heading', { name: code, exact: true }).waitFor() }
const only = process.env.UR_ONLY?.split(',')
const run = async (id, f) => { if (!only || only.includes(id)) { log(`== ${id}`); await f() } }
const apartments = await api('demo_bql', 'GET', '/apartments')
const [a101, a102] = ['A101', 'A102'].map((c) => apartments.find((x) => x.code === c))

try {
  await run('UR-08', async () => {
    const period = (await api('demo_bql', 'GET', '/billing/periods')).find((p) => p.periodCode === '2026-10')
    const page = await open('demo_ketoan'); await menu(page, 'Khoản phải thu')
    await page.getByLabel('Kỳ thu', { exact: true }).selectOption(String(period.id))
    const row = page.getByRole('region', { name: 'Bảng khoản đã phát hành' }).getByRole('row').filter({ hasText: 'A101' }).filter({ hasText: 'DEMO-AREA' })
    const dialog = page.getByRole('dialog', { name: 'Ghi nhận thu tiền' })
    const ids = []; let lose = true
    // Máy chủ ghi xong lần thu đầu nhưng phản hồi bị mất trên đường về.
    await page.route('**/payments', async (route) => {
      if (route.request().method() !== 'POST') return route.continue()
      ids.push(route.request().postDataJSON().clientRequestId)
      const response = await route.fetch(); log(`POST ghi thu, mã ${ids.at(-1)} → máy chủ trả ${response.status()} ${(await response.json()).code ?? ''}${lose ? ' (phản hồi bị mất)' : ''}`)
      if (lose) { lose = false; return route.abort('connectionreset') }
      return route.fulfill({ response })
    })
    const pay = async (method) => {
      await row.getByRole('button', { name: /^Ghi thu/ }).click(); await dialog.getByLabel('Số tiền thu (đồng)').fill('100000')
      await dialog.getByLabel('Phương thức thanh toán').selectOption(method); await dialog.getByRole('button', { name: 'Xác nhận thu', exact: true }).click()
    }
    await pay('CASH'); await dialog.getByText('Chưa chắc lần thu này đã được ghi.').waitFor()
    await shot(page, 'UR-08-01-mat-phan-hoi.png'); await dialog.getByRole('button', { name: 'Hủy', exact: true }).click()
    await row.getByRole('button', { name: /^Lịch sử/ }).click(); await page.getByRole('button', { name: /^Hủy lần thu/ }).click()
    const voiding = page.getByRole('dialog', { name: 'Hủy lần thu' }); await voiding.getByLabel('Lý do hủy').fill('Khách chuyển khoản, ghi nhầm tiền mặt')
    await voiding.getByRole('button', { name: 'Xác nhận hủy lần thu' }).click(); await page.getByText('Đã hủy').first().waitFor()
    log('Kế toán xem lịch sử, thấy ghi nhầm CASH nên hủy lần thu, rồi ghi lại bằng TRANSFER')
    await pay('TRANSFER'); const notice = dialog.getByText('Lần thu này đã được ghi trước đó.'); await notice.waitFor()
    log(`Giao diện: ${await notice.innerText()}`)
    await shot(page, 'UR-08-02-huy-roi-ghi-lai-bi-bao-da-thu.png')
    assert.equal(ids[0], ids[1]); log(`Mã lần ghi lại trùng mã lần đã hủy: ${ids[0] === ids[1]}`)
    await dialog.getByRole('button', { name: 'Đóng', exact: true }).click(); await page.waitForTimeout(600)
    const balance = (await api('demo_ketoan', 'GET', `/receivables/balances?periodId=${period.id}`)).find((b) => b.apartmentCode === 'A101' && b.feeCode === 'DEMO-AREA')
    log(`Số dư thật: đã thu ${balance.paidVndExact}, còn nợ ${balance.remainingVndExact}, ${balance.paymentStatus}`); assert.equal(balance.paidVndExact, '0')
    await shot(page, 'UR-08-03-khoan-van-chua-thu.png', row)
  })

  await run('UR-06', async () => {
    const r = await api('demo_bql', 'POST', `/apartments/${a102.id}/residents`, { fullName: 'Nguyễn Văn Thử', movedInOn: day(-30) })
    const page = await open('demo_bql'); await apartment(page, 'A102')
    page.on('response', async (x) => { if (x.url().endsWith('/move-out')) log(`POST move-out ${x.request().postData()} → ${x.status()} ${(await x.json()).message ?? ''}`) })
    const item = page.getByRole('region', { name: 'Danh sách cư dân' }).locator('li, article, tr').filter({ hasText: 'Nguyễn Văn Thử' }).last()
    for (const name of [/Đặt chủ hộ/, /Bỏ chủ hộ/]) {
      await item.getByRole('button', { name }).click(); await page.getByRole('button', { name: /Xác nhận/ }).click()
      await page.waitForTimeout(700)
    }
    await item.getByRole('button', { name: /[Cc]huyển đi/ }).click()
    await page.locator('input[type=date]').first().fill(day(-3)); await page.getByRole('button', { name: /Xác nhận/ }).click()
    const alert = page.getByText(/^Vui lòng kiểm tra ngày chuyển đi/).first(); await alert.waitFor()
    log(`Giao diện: ${await alert.innerText()}`); await page.setViewportSize({ width: 1366, height: 1767 }); await shot(page, 'UR-06-01-da-bo-chu-ho-van-bi-chan-chuyen-di.png')
    const now = (await api('demo_bql', 'GET', `/apartments/${a102.id}/residents`)).find((x) => x.id === r.id); log(`Dữ liệu: isHead=${now.isHead}, status=${now.status}`); assert.equal(now.isHead, false)
  })

  await run('UR-07', async () => {
    let r
    for (let i = 0; i < 200; i++) {
      r = await api('demo_bql', 'POST', `/apartments/${a101.id}/residents`, { fullName: `Trần Thị Đua ${i}`, movedInOn: day(-30) })
      await Promise.all([api('demo_bql', 'POST', `/residents/${r.id}/registrations`, { kind: 'TEMP_ABSENCE', startsOn: day(-20), reason: 'Đi công tác' }),
        api('demo_bql', 'PATCH', `/residents/${r.id}`, { movedInOn: day(-5), version: 0 })].map((p) => p.catch(() => null)))
      if (sql(`SELECT r.moved_in_on > g.starts_on FROM residents r JOIN resident_registrations g ON g.resident_id=r.id WHERE r.id=${r.id}`) === '1') { log(`Đua tự nhiên: vi phạm ở cặp thứ ${i + 1}`); break }
      await api('demo_bql', 'POST', `/residents/${r.id}/move-out`, { movedOutOn: day(0), version: (await api('demo_bql', 'GET', `/apartments/${a101.id}/residents`)).find((x) => x.id === r.id).version }).catch(() => null)
    }
    const page = await open('demo_bql'); await apartment(page, 'A101'); await page.setViewportSize({ width: 1366, height: 1500 })
    await shot(page, 'UR-07-01-chuyen-den-sau-ngay-tam-vang.png', page.getByText(r.fullName).first())
    await shot(page, 'UR-07-02-khai-bao-tam-vang.png', page.getByText(r.fullName).nth(1)); await page.context().close()
  })

  await run('UR-09', async () => {
    const fee = await api('demo_bql', 'POST', '/billing/fees', { code: 'DIEN-UI', name: 'Tiền điện', calculationMethod: 'per_unit', active: true })
    await api('demo_bql', 'POST', `/billing/fees/${fee.id}/rates`, { unitPriceVnd: 3000, effectiveFrom: '2026-01-01', effectiveTo: null, version: 0 })
    const period = await api('demo_bql', 'POST', '/billing/periods', { periodCode: '2026-12', startsOn: '2026-12-01', endsBefore: '2027-01-01', fees: [{ feeTypeId: fee.id, apartmentIds: [a101.id, a102.id] }] })
    await api('demo_ketoan', 'POST', `/billing/periods/${period.id}/fees/${fee.id}/readings`, { readings: [{ apartmentId: a101.id, quantity: '100' }, { apartmentId: a102.id, quantity: '50' }] })
    const panel = async (user) => { const page = await open(user); await menu(page, 'Khoản phải thu'); await page.getByLabel('Kỳ thu', { exact: true }).selectOption(String(period.id))
      await page.getByLabel('Loại phí áp dụng').selectOption(String(fee.id)); await page.getByLabel('Chỉ số A101').waitFor(); return page }
    const [accountant, manager] = [await panel('demo_ketoan'), await panel('demo_bql')]
    const save = async (page, value) => { await page.getByLabel('Chỉ số A101').fill(value); await page.getByRole('button', { name: 'Lưu chỉ số' }).click(); await page.getByText('Đã lưu chỉ số.').waitFor() }
    await save(manager, '180'); await shot(manager, 'UR-09-01-BQL-luu-180.png', manager.getByLabel('Chỉ số A101'))
    log(`Màn hình Kế toán mở trước vẫn hiện ${await accountant.getByLabel('Chỉ số A101').inputValue()}`)
    await save(accountant, '108'); await accountant.getByRole('button', { name: 'Xem trước' }).click(); await accountant.getByRole('heading', { name: 'Bản tính trước' }).waitFor()
    await shot(accountant, 'UR-09-02-KeToan-de-108-khong-canh-bao.png', accountant.getByRole('heading', { name: 'Bản tính trước' }))
    log(`CSDL: A101 = ${sql(`SELECT quantity FROM utility_readings WHERE billing_period_id=${period.id} AND apartment_id=${a101.id}`)}; BQL vẫn thấy ${await manager.getByLabel('Chỉ số A101').inputValue()}`)
  })

  await run('UR-10', async () => {
    await api('demo_bql', 'POST', `/apartments/${a101.id}/vehicles`, { vehicleType: 'MOTORBIKE', plateNumber: '29H1-2345' })
    const page = await open('demo_bql'); await apartment(page, 'A102'); await page.getByRole('button', { name: 'Đăng ký xe' }).click()
    const form = page.getByRole('form', { name: 'Đăng ký phương tiện' }); await form.getByLabel('Loại xe').selectOption('CAR'); await form.getByLabel(/^Biển số/).fill('29H-123.45')
    await form.getByRole('button', { name: 'Lưu' }).click(); const alert = page.getByText('Biển số đang được đăng ký cho xe khác.').first(); await alert.waitFor()
    log(`Giao diện: ${await alert.innerText()}`); await shot(page, 'UR-10-01-bien-so-khac-bi-bao-trung.png', alert)
  })
} finally { await browser.close(); if (process.env.UR_DEEP_LOG) await writeFile(process.env.UR_DEEP_LOG, lines.join('\n') + '\n') }
log('XONG')
