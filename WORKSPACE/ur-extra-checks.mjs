import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

const url = new URL(process.env.AN_CU_API_URL)
assert.equal(process.env.ANCU_DISPOSABLE_DEMO, '1')
assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname))

const evidenceDir = process.env.ANCU_EXTRA_EVIDENCE
const logPath = process.env.ANCU_EXTRA_LOG
await mkdir(evidenceDir, { recursive: true })

const logs = []
function log(line) {
  console.log(line)
  logs.push(line)
}

async function apiLogin(username, password) {
  const res = await fetch(`${url.origin}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  assert.equal(res.status, 200, `Login failed for ${username}`)
  const data = await res.json()
  return data.accessToken || data.token
}

async function apiJson(token, method, path, body) {
  const res = await fetch(`${url.origin}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
  const text = await res.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch {}
  return { status: res.status, text, json, headers: res.headers }
}

function vnDateOffset(daysOffset = 0) {
  const now = new Date(Date.now() + daysOffset * 86400 * 1000)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now)
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })

async function uiLogin(username, password) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true })
  const page = await context.newPage()
  await page.goto(url.origin)
  await page.getByLabel('Tài khoản').fill(username)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.getByRole('button', { name: 'Khoản phải thu', exact: true }).waitFor()
  return { context, page }
}

try {
  const bqlToken = await apiLogin('demo_bql', process.env.AN_CU_BQL_PASSWORD)
  const ktToken = await apiLogin('demo_ketoan', process.env.AN_CU_ACCOUNTANT_PASSWORD)

  // Inspect existing periods & receivables
  const periodsRes = await apiJson(bqlToken, 'GET', '/api/v1/billing/periods')
  assert.equal(periodsRes.status, 200)
  const period = periodsRes.json.find((p) => p.periodCode === '2026-10')
  assert.ok(period, 'Expected 2026-10 period')
  const balRes = await apiJson(ktToken, 'GET', `/api/v1/receivables/balances?periodId=${period.id}`)
  assert.equal(balRes.status, 200)
  log(`SETUP | Period 2026-10 (id=${period.id}, status=${period.status}) has ${balRes.json.length} receivables: ${balRes.json.map(r => `${r.apartmentCode}:${r.feeCode}:${r.receivableAmountVndExact}`).join(', ')}`)

  const a101Rec = balRes.json.find((r) => r.apartmentCode === 'A101' && r.feeCode === 'DEMO-AREA')
  assert.ok(a101Rec, 'Expected A101 DEMO-AREA receivable')

  // =========================================================================
  // CHECK 5 (UI + USER GUIDE BUG): PaymentFormDialog missing "Ghi chú" field
  // =========================================================================
  {
    const { context, page } = await uiLogin('demo_ketoan', process.env.AN_CU_ACCOUNTANT_PASSWORD)
    await page.getByRole('button', { name: 'Khoản phải thu', exact: true }).click()
    const periodSel = page.getByLabel('Kỳ thu', { exact: true })
    await periodSel.selectOption(String(period.id))
    const table = page.getByRole('region', { name: 'Bảng khoản đã phát hành' })
    const row = table.getByRole('row').filter({ hasText: 'A101' }).filter({ hasText: 'DEMO-AREA' })
    await row.getByRole('button', { name: 'Ghi thu A101 · DEMO-AREA', exact: true }).click()

    const dialog = page.getByRole('dialog', { name: 'Ghi nhận thu tiền' })
    await dialog.waitFor()
    const fieldLabels = await dialog.locator('label').allInnerTexts()
    const inputNames = await dialog.locator('input, select, textarea').evaluateAll((els) => els.map((e) => ({ tag: e.tagName, name: e.getAttribute('name'), id: e.id })))
    log(`FINDING-SE02-05 | PaymentFormDialog labels=${JSON.stringify(fieldLabels)} controls=${JSON.stringify(inputNames)}`)
    await page.screenshot({ path: join(evidenceDir, 'UR-F05-01-form-thieu-ghi-chu.png'), fullPage: true })

    // Verify note field is indeed absent in UI form
    assert.equal(inputNames.some((c) => /note|ghi/i.test(c.name || '')), false, 'Expected no note input in PaymentFormDialog')

    // Record partial payment 100000 via UI to create PARTIALLY_PAID state for A101 (A102 stays UNPAID)
    await dialog.getByLabel('Số tiền thu (đồng)').fill('100000')
    await dialog.getByLabel('Phương thức thanh toán').selectOption('TRANSFER')
    const payRespPromise = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/payments'))
    await dialog.getByRole('button', { name: 'Xác nhận thu', exact: true }).click()
    const payResp = await payRespPromise
    const payPayload = payResp.request().postDataJSON()
    const payBody = await payResp.json()
    log(`FINDING-SE02-05 | UI POST /payments payload=${JSON.stringify(payPayload)} status=${payResp.status()} paymentId=${payBody.paymentId}`)

    // Open receipt modal and verify "Ghi chú" row displays "Không có"
    await row.getByRole('button', { name: 'Lịch sử A101 · DEMO-AREA', exact: true }).click()
    await page.getByRole('button', { name: 'Xem biên nhận' }).first().click()
    const receiptDialog = page.getByRole('dialog', { name: 'Chi tiết biên nhận' })
    await receiptDialog.waitFor()
    const noteText = await receiptDialog.getByText('Ghi chú', { exact: true }).locator('xpath=following-sibling::dd[1]').innerText()
    log(`FINDING-SE02-05 | ReceiptModal displays Ghi chú = "${noteText}"`)
    await page.screenshot({ path: join(evidenceDir, 'UR-F05-02-bien-nhan-ghi-chu-trong.png'), fullPage: true })
    await receiptDialog.getByRole('button', { name: 'Đóng', exact: true }).click()

    // Contrast: backend API DOES support note and stores/returns it on receipt
    const apiNotePay = await apiJson(ktToken, 'POST', `/api/v1/receivables/${a101Rec.receivableId}/payments`, {
      amountVndExact: '50000',
      clientRequestId: 'ur-note-check-api-01',
      paymentMethod: 'TRANSFER',
      note: 'CK ma giao dich VCB-12345',
    })
    assert.equal(apiNotePay.status, 201)
    const apiReceipt = await apiJson(ktToken, 'GET', `/api/v1/payments/${apiNotePay.json.paymentId}/receipt`)
    assert.equal(apiReceipt.status, 200)
    log(`FINDING-SE02-05 | Direct API POST with note -> receipt.note = "${apiReceipt.json.note}" (backend supports note, UI omits it)`)

    // =========================================================================
    // CHECK 1 (Priority 1): Reports & CSV export (matching filter + empty filter)
    // =========================================================================
    await page.getByRole('button', { name: 'Báo cáo kỳ thu', exact: true }).click()
    await page.getByRole('heading', { name: 'Kết quả báo cáo' }).waitFor()
    await page.getByLabel('Kỳ thu', { exact: true }).selectOption(String(period.id))
    await page.getByLabel('Trạng thái thanh toán').selectOption('PARTIALLY_PAID')
    await page.getByRole('button', { name: 'Áp dụng bộ lọc', exact: true }).click()
    await page.getByRole('cell', { name: 'A101', exact: true }).waitFor()

    const [dl1] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Xuất CSV', exact: true }).click(),
    ])
    const csv1 = await readFile(await dl1.path(), 'utf-8')
    const csv1Lines = csv1.replace(/^\uFEFF/, '').trim().split(/\r?\n/)
    log(`CHECK-1-REPORTS | Filtered PARTIALLY_PAID CSV lines=${csv1Lines.length}: ${JSON.stringify(csv1Lines)}`)

    // Empty filter test
    await page.getByLabel('Căn hộ', { exact: true }).fill('ZZZ999')
    await page.getByRole('button', { name: 'Áp dụng bộ lọc', exact: true }).click()
    await page.getByText('Không có khoản phải thu khớp bộ lọc.').waitFor()
    const [dl2] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Xuất CSV', exact: true }).click(),
    ])
    const csv2 = await readFile(await dl2.path(), 'utf-8')
    const csv2Lines = csv2.replace(/^\uFEFF/, '').trim().split(/\r?\n/)
    log(`CHECK-1-REPORTS | Empty filter CSV lines=${csv2Lines.length}: ${JSON.stringify(csv2Lines)}`)
    assert.equal(csv1Lines.length, 2)
    assert.equal(csv2Lines.length, 1)

    await context.close()
  }

  // =========================================================================
  // CHECK 2 (Priority 2): Close period as BQL, then collect & void as Accountant
  // =========================================================================
  {
    const closeRes = await apiJson(bqlToken, 'POST', `/api/v1/billing/periods/${period.id}/close`, {})
    assert.equal(closeRes.status, 200)
    log(`CHECK-2-CLOSE | Closed period 2026-10 -> ${JSON.stringify(closeRes.json)}`)

    const payAfterClose = await apiJson(ktToken, 'POST', `/api/v1/receivables/${a101Rec.receivableId}/payments`, {
      amountVndExact: '40000',
      clientRequestId: 'ur-closed-pay-01',
      paymentMethod: 'CASH',
    })
    assert.equal(payAfterClose.status, 201)
    const voidAfterClose = await apiJson(ktToken, 'POST', `/api/v1/payments/${payAfterClose.json.paymentId}/void`, {
      reason: 'Kiem thu huy sau dong ky',
    })
    assert.equal(voidAfterClose.status, 200)
    const reportAfter = await apiJson(ktToken, 'GET', `/api/v1/reports/periods/${period.id}?apartmentCode=A101&feeCode=DEMO-AREA`)
    assert.equal(reportAfter.status, 200)
    log(`CHECK-2-CLOSE | Collect after close=201, Void after close=200, report paid=${reportAfter.json.totals.paidVndExact} remaining=${reportAfter.json.totals.remainingVndExact}`)
    assert.equal(reportAfter.json.totals.paidVndExact, '150000')
    assert.equal(reportAfter.json.totals.remainingVndExact, '340000')
  }

  // =========================================================================
  // CHECK 3 (Priority 3): Donation campaign end date (today vs past ICT)
  // =========================================================================
  {
    const todayIct = vnDateOffset(0)
    const yesterdayIct = vnDateOffset(-1)
    const twoDaysAgoIct = vnDateOffset(-2)
    const apts = (await apiJson(bqlToken, 'GET', '/api/v1/apartments')).json
    const a101 = apts.find((a) => a.code === 'A101')

    const cToday = await apiJson(bqlToken, 'POST', '/api/v1/donations/campaigns', {
      code: 'UR-TODAY',
      name: 'Dot ket thuc hom nay',
      startsOn: yesterdayIct,
      endsOn: todayIct,
    })
    assert.equal(cToday.status, 201)
    const dToday = await apiJson(ktToken, 'POST', `/api/v1/donations/campaigns/${cToday.json.id}/donations`, {
      apartmentId: a101.id,
      amountVndExact: '50000',
      paymentMethod: 'CASH',
      clientRequestId: 'ur-don-today-1',
    })
    assert.equal(dToday.status, 201)

    const cPast = await apiJson(bqlToken, 'POST', '/api/v1/donations/campaigns', {
      code: 'UR-PAST',
      name: 'Dot da qua han',
      startsOn: twoDaysAgoIct,
      endsOn: yesterdayIct,
    })
    assert.equal(cPast.status, 201)
    const dPast = await apiJson(ktToken, 'POST', `/api/v1/donations/campaigns/${cPast.json.id}/donations`, {
      apartmentId: a101.id,
      amountVndExact: '50000',
      paymentMethod: 'CASH',
      clientRequestId: 'ur-don-past-1',
    })
    assert.equal(dPast.status, 409)
    assert.equal(dPast.json.code, 'CAMPAIGN_ENDED')
    log(`CHECK-3-DONATION | ICT today=${todayIct}, endsOn=today -> HTTP ${dToday.status}, endsOn=${yesterdayIct} -> HTTP ${dPast.status} (${dPast.json.code})`)
  }

  // =========================================================================
  // CHECK 4 (LIVE RUNTIME + UI BUG): "Kết thúc hôm nay" on registration starting today
  // =========================================================================
  {
    const { context, page } = await uiLogin('demo_bql', process.env.AN_CU_BQL_PASSWORD)
    await page.getByRole('button', { name: 'Căn hộ', exact: true }).click()
    await page.getByRole('button', { name: /A101/ }).first().click()
    await page.getByRole('heading', { name: 'Tạm trú, tạm vắng' }).waitFor()

    await page.getByRole('button', { name: 'Khai báo mới', exact: true }).click()
    const regForm = page.locator('form[aria-labelledby="registration-form-title"]')
    await regForm.waitFor()
    const defaultStart = await regForm.getByLabel('Từ ngày').inputValue()
    await regForm.getByLabel('Lý do').fill('Cong tac trong ngay')
    const createRespPromise = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/registrations'))
    await regForm.getByRole('button', { name: 'Lưu khai báo', exact: true }).click()
    const createResp = await createRespPromise
    const created = await createResp.json()
    log(`FINDING-SE02-04 | Created registration id=${created.id} startsOn=${created.startsOn} endsOn=${created.endsOn} (defaultStart=${defaultStart})`)

    const regSection = page.locator('section[aria-labelledby="registrations-title"]')
    const targetRow = regSection.locator('tbody tr').filter({ hasText: 'Cong tac trong ngay' })
    await targetRow.getByText('Đang hiệu lực').waitFor()
    const beforePeriodText = await targetRow.locator('td[data-label="Thời gian"]').innerText()
    const beforeStatusText = await targetRow.locator('td[data-label="Trạng thái"]').innerText()
    log(`FINDING-SE02-04 | BEFORE end: period="${beforePeriodText}" status="${beforeStatusText.replace(/\s+/g, ' ').trim()}"`)
    await page.screenshot({ path: join(evidenceDir, 'UR-F04-01-dang-hieu-luc.png'), fullPage: true })

    // Click "Kết thúc hôm nay"
    const endRespPromise = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith(`/registrations/${created.id}/end`))
    await targetRow.getByRole('button', { name: 'Kết thúc hôm nay', exact: true }).click()
    const endResp = await endRespPromise
    const ended = await endResp.json()
    log(`FINDING-SE02-04 | POST /registrations/${created.id}/end status=${endResp.status()} payload=${JSON.stringify(endResp.request().postDataJSON())} resp=${JSON.stringify({ id: ended.id, startsOn: ended.startsOn, endsOn: ended.endsOn })}`)

    // Wait for notice & updated row
    await regSection.getByText('Đã kết thúc khai báo.').waitFor()
    await targetRow.getByText('Đã hủy, chưa có hiệu lực').waitFor()
    const afterPeriodText = await targetRow.locator('td[data-label="Thời gian"]').innerText()
    const afterStatusText = await targetRow.locator('td[data-label="Trạng thái"]').innerText()
    const historySection = page.locator('section[aria-labelledby="history-title"]')
    const topHistoryText = await historySection.locator('ol li').first().innerText()
    log(`FINDING-SE02-04 | AFTER end: notice="Đã kết thúc khai báo.", period="${afterPeriodText}", status="${afterStatusText}", topHistory="${topHistoryText.replace(/\s+/g, ' ').trim()}"`)
    await page.screenshot({ path: join(evidenceDir, 'UR-F04-02-bi-hien-da-huy.png'), fullPage: true })

    // Verify inconsistency directly:
    assert.equal(ended.startsOn, ended.endsOn, 'Backend stored endsOn == startsOn on /end')
    assert.ok(afterStatusText.includes('Đã hủy, chưa có hiệu lực'), 'UI mislabels ended registration as cancelled before start')
    assert.ok(topHistoryText.includes('Kết thúc'), 'History logs Kết thúc while status shows Đã hủy, chưa có hiệu lực')

    await context.close()
  }

  log('ALL SE_02 EXTRA CHECKS COMPLETED')
} finally {
  if (logPath) await writeFile(logPath, logs.join('\n') + '\n', 'utf-8')
  await browser.close()
}
