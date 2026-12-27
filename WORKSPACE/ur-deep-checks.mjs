// Tái hiện 5 lỗi mới của SE_02 V2 (UR-06 … UR-10) qua HTTP. Chạy được với ứng dụng thật (run-ur-deep.ps1)
// hoặc bộ chạy mức service (run-ur-service.sh). Chỉ dùng CSDL demo dùng một lần.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'

const origin = new URL(process.env.AN_CU_API_URL).origin
assert.equal(process.env.ANCU_DISPOSABLE_DEMO, '1')
assert.match(origin, /^http:\/\/(127\.0\.0\.1|localhost):/)
const mysql = JSON.parse(process.env.UR_DEEP_SQL)
const lines = []
const log = (text) => { console.log(text); lines.push(text) }
const sql = (query) => {
  const r = spawnSync(mysql[0], [...mysql.slice(1), '-N', '-D', 'an_cu_sprint1'], { input: query, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}
async function login(username, password) {
  const r = await fetch(`${origin}/api/v1/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) })
  assert.equal(r.status, 200)
  return (await r.json()).accessToken
}
const bql = await login('demo_bql', process.env.AN_CU_BQL_PASSWORD)
const kt = await login('demo_ketoan', process.env.AN_CU_ACCOUNTANT_PASSWORD)
async function api(token, method, path, body) {
  const r = await fetch(`${origin}/api/v1${path}`, { method, headers: { Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) })
  return { status: r.status, body: await r.json().catch(() => null) }
}
const day = (n = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(Date.now() + n * 864e5))
const brief = (r) => `${r.status}${r.body?.code ? ` ${r.body.code} [${r.body.field ?? '-'}] ${r.body.message}` : ''}`
const ok = (r, status) => { assert.equal(r.status, status, JSON.stringify(r)); return r.body }
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const apartments = ok(await api(bql, 'GET', '/apartments'), 200)
const [a101, a102] = ['A101', 'A102'].map((code) => apartments.find((row) => row.code === code))
const only = process.env.UR_ONLY?.split(',')
const run = async (id, title, body) => { if (only && !only.includes(id)) return; log(`\n== ${id} · ${title}`); await body() }

await run('UR-06', 'Không ghi được ngày chuyển đi thật vì mốc "đặt làm chủ hộ" đã gỡ hoặc đã sửa', async () => {
  const bNew = async (extra) => ok(await api(bql, 'POST', `/apartments/${a102.id}/residents`, { fullName: 'Người thử UR-06', movedInOn: day(-30), ...extra }), 201)
  let r = await bNew({})
  log(`A. Cư dân #${r.id} ở từ ${r.movedInOn}, chưa từng là chủ hộ`)
  r = ok(await api(bql, 'PATCH', `/residents/${r.id}`, { isHead: true, version: r.version }), 200)
  r = ok(await api(bql, 'PATCH', `/residents/${r.id}`, { isHead: false, version: r.version }), 200)
  log(`A. BQL bấm nhầm Đặt chủ hộ rồi Bỏ chủ hộ ngay hôm nay → isHead=${r.isHead}`)
  let out = await api(bql, 'POST', `/residents/${r.id}/move-out`, { movedOutOn: day(-3), version: r.version })
  log(`A. Ghi chuyển đi thật ${day(-3)} → ${brief(out)}`)
  assert.equal(out.status, 400); assert.equal(r.isHead, false)
  const forced = ok(await api(bql, 'POST', `/residents/${r.id}/move-out`, { movedOutOn: day(0), version: r.version }), 200)
  log(`A. Ngày duy nhất hệ thống nhận là hôm nay: movedOutOn=${forced.movedOutOn} (sai 3 ngày so với thực tế)`)
  let c = await bNew({})
  out = await api(bql, 'POST', `/residents/${c.id}/move-out`, { movedOutOn: day(-3), version: c.version })
  log(`Đối chứng: cư dân #${c.id} không bị bấm nhầm, cùng ngày ${day(-3)} → ${brief(out)}`)
  assert.equal(out.status, 200)
  r = ok(await api(bql, 'POST', `/apartments/${a102.id}/residents`, { fullName: 'Chủ hộ nhập sai ngày', isHead: true }), 201)
  log(`B. Tạo chủ hộ #${r.id}, quên sửa ngày nên movedInOn=${r.movedInOn}`)
  r = ok(await api(bql, 'PATCH', `/residents/${r.id}`, { movedInOn: day(-60), version: r.version }), 200)
  log(`B. Sửa ngày chuyển đến theo QĐ-V2-10 → movedInOn=${r.movedInOn}`)
  out = await api(bql, 'POST', `/residents/${r.id}/move-out`, { movedOutOn: day(-5), version: r.version })
  log(`B. Ghi chuyển đi ${day(-5)} → ${brief(out)}`)
  assert.equal(out.status, 400)
  const events = ok(await api(bql, 'GET', `/apartments/${a102.id}/resident-events`), 200).filter((e) => e.residentId === r.id)
  log(`B. Lịch sử: ${events.map((e) => `${e.eventType} ${e.occurredOn}`).join('; ')}`)
  r = ok(await api(bql, 'PATCH', `/residents/${r.id}`, { isHead: false, version: r.version }), 200)
})

await run('UR-07', 'Hai thao tác đồng thời làm ngày chuyển đến nằm sau ngày bắt đầu tạm vắng', async () => {
  const create = async (name) => ok(await api(bql, 'POST', `/apartments/${a102.id}/residents`, { fullName: name, movedInOn: day(-30) }), 201)
  const body = { kind: 'TEMP_ABSENCE', startsOn: day(-20), reason: 'Đi công tác' }
  const seq = await create('Đối chứng UR-07')
  ok(await api(bql, 'POST', `/residents/${seq.id}/registrations`, body), 201)
  const refused = await api(bql, 'PATCH', `/residents/${seq.id}`, { movedInOn: day(-5), version: seq.version })
  log(`Đối chứng tuần tự: khai báo ${body.startsOn} rồi sửa chuyển đến ${day(-5)} → ${brief(refused)}`)
  assert.equal(refused.status, 400)
  const r = await create('Người thử UR-07')
  // Phiên MySQL ngoài giữ khóa dòng căn hộ 3 giây để cố định thứ tự; hai request đều là request hợp lệ của BQL.
  const gate = spawn(mysql[0], [...mysql.slice(1), '-N', '-D', 'an_cu_sprint1', '-e',
    `BEGIN; SELECT id FROM apartments WHERE id=${a102.id} FOR UPDATE; DO SLEEP(3); COMMIT;`], { stdio: 'ignore' })
  const waiting = async (n) => { for (let i = 0; i < 60; i++) { if (Number(sql("SELECT COUNT(*) FROM performance_schema.data_locks WHERE LOCK_STATUS='WAITING'")) >= n) return; await sleep(50) } throw new Error('không thấy request chờ khóa') }
  for (let i = 0; i < 60 && sql("SELECT COUNT(*) FROM performance_schema.data_locks WHERE OBJECT_NAME='apartments' AND LOCK_MODE LIKE 'X%'") === '0'; i++) await sleep(50)
  const first = api(bql, 'POST', `/residents/${r.id}/registrations`, body); await waiting(1)
  const second = api(bql, 'PATCH', `/residents/${r.id}`, { movedInOn: day(-5), version: r.version }); await waiting(2)
  const [reg, patch] = await Promise.all([first, second, new Promise((done) => gate.on('exit', done))])
  log(`Đồng thời, có cổng khóa: khai báo → ${brief(reg)}; sửa ngày chuyển đến → ${brief(patch)}`)
  const row = sql(`SELECT r.moved_in_on, g.starts_on, r.moved_in_on > g.starts_on FROM residents r JOIN resident_registrations g ON g.resident_id=r.id WHERE r.id=${r.id}`)
  log(`CSDL: moved_in_on, starts_on, vi_phạm = ${row.replace(/\t/g, ', ')}`)
  assert.deepEqual([reg.status, patch.status, row.split('\t')[2]], [201, 200, '1'])
  let bad = 0
  for (let i = 0; i < 40; i++) {
    const x = await create(`Đua tự nhiên ${i}`)
    await Promise.all([api(bql, 'POST', `/residents/${x.id}/registrations`, body), api(bql, 'PATCH', `/residents/${x.id}`, { movedInOn: day(-5), version: x.version })])
    bad += Number(sql(`SELECT COUNT(*) FROM residents r JOIN resident_registrations g ON g.resident_id=r.id WHERE r.id=${x.id} AND r.moved_in_on > g.starts_on`))
  }
  log(`Đua tự nhiên, không cổng khóa: ${bad}/40 cặp request để lại dữ liệu vi phạm`)
})

const periodCode = '2026-12'
async function meteredPeriod() {
  const fee = ok(await api(bql, 'POST', '/billing/fees', { code: 'DIEN-UR', name: 'Tiền điện', calculationMethod: 'per_unit', active: true }), 201)
  ok(await api(bql, 'POST', `/billing/fees/${fee.id}/rates`, { unitPriceVnd: 3000, effectiveFrom: '2026-01-01', effectiveTo: null, version: fee.version }), 201)
  const period = ok(await api(bql, 'POST', '/billing/periods', { periodCode, startsOn: '2026-12-01', endsBefore: '2027-01-01', fees: [{ feeTypeId: fee.id, apartmentIds: [a101.id, a102.id] }] }), 201)
  return { fee, period }
}

await run('UR-09', 'Hai người cùng sửa chỉ số một căn: bản mở trước đè bản đúng, phát hành sai tiền', async () => {
  const { fee, period } = await meteredPeriod()
  const path = `/billing/periods/${period.id}/fees/${fee.id}/readings`
  const save = (token, quantity) => api(token, 'POST', path, { readings: [{ apartmentId: a101.id, quantity }, ...(quantity === '100' ? [{ apartmentId: a102.id, quantity: '50' }] : [])] })
  ok(await save(kt, '100'), 200)
  const seen = ok(await api(kt, 'GET', path), 200).find((x) => x.apartmentId === a101.id).quantity
  log(`Kế toán và BQL cùng mở bảng chỉ số: A101 = ${seen}; API không trả version`)
  log(`BQL đối chiếu công tơ, sửa A101 thành 180 → ${brief(await save(bql, '180'))}`)
  const stale = await save(kt, '108')
  log(`Kế toán, màn hình vẫn là 100, sửa thành 108 → ${brief(stale)}; không có cảnh báo STALE_DATA`)
  assert.equal(stale.status, 200)
  const preview = ok(await api(kt, 'POST', '/receivables/preview', { periodId: period.id, feeTypeId: fee.id }), 200)
  const issued = ok(await api(kt, 'POST', '/receivables/issue', { periodId: period.id, feeTypeId: fee.id, previewKey: preview.previewKey }), 201).find((x) => x.apartmentId === a101.id)
  log(`Phát hành A101: ${issued.quantity} × 3000 = ${issued.amountVndExact} đ; theo số BQL đã lưu phải là 540000 đ`)
  log(`Sửa lại sau phát hành → ${brief(await save(bql, '180'))}`)
  assert.equal(issued.amountVndExact, '324000')
  const versioned = await api(bql, 'PATCH', `/billing/fees/${fee.id}`, { code: fee.code, name: 'Điện', calculationMethod: 'per_unit', active: true, version: 0 })
  log(`Đối chứng QĐ-V2-07, sửa loại phí bằng phiên bản cũ → ${brief(versioned)}`)
  assert.equal(versioned.status, 409)
})

await run('UR-10', 'Hai biển số khác nhau bị coi là trùng nên xe thứ hai không đăng ký được', async () => {
  const add = (apartment, vehicleType, plateNumber) => api(bql, 'POST', `/apartments/${apartment.id}/vehicles`, { vehicleType, plateNumber })
  const moto = await add(a101, 'MOTORBIKE', '29H1-2345')
  log(`Xe máy biển 4 số 29H1-2345 ở A101 → ${moto.status} (lưu ${moto.body.plateNumber})`)
  const car = await add(a102, 'CAR', '29H-123.45')
  log(`Ô tô biển 5 số 29H-123.45 ở A102 → ${brief(car)}`)
  assert.deepEqual([moto.status, car.status, car.body.code], [201, 409, 'PLATE_EXISTS'])
  log(`CSDL: ${sql("SELECT plate_number, active_plate_key FROM vehicles WHERE active_plate_key='29H12345'").replace(/\t/g, ' → khóa ')}`)
  log(`Đối chứng: ô tô 29H-123.46 → ${brief(await add(a102, 'CAR', '29H-123.46'))}`)
})

// Chạy lại hai lỗi chức năng cũ (dòng 10, 11 của Review Record).
await run('CŨ UR04-B03-04', 'Kết thúc hôm nay khai báo bắt đầu trong ngày', async () => {
  const r = ok(await api(bql, 'POST', `/apartments/${a102.id}/residents`, { fullName: 'Chạy lại lỗi cũ', movedInOn: day(-30) }), 201)
  const g = ok(await api(bql, 'POST', `/residents/${r.id}/registrations`, { kind: 'TEMP_ABSENCE', startsOn: day(), reason: 'Trong ngày' }), 201)
  const e = ok(await api(bql, 'POST', `/registrations/${g.id}/end`, { endedOn: day() }), 200)
  const cancel = await api(bql, 'POST', `/registrations/${g.id}/cancel`)
  log(`end → 200 startsOn=${e.startsOn} endsOn=${e.endsOn}; gọi cancel → ${brief(cancel)}`)
  assert.equal(e.startsOn, e.endsOn)
})
await run('CŨ UR03-B03-05', 'API nhận ghi chú nhưng form ghi thu không có ô', async () => {
  const p = ok(await api(kt, 'GET', '/billing/periods'), 200).find((x) => x.periodCode === '2026-10')
  const b = ok(await api(kt, 'GET', `/receivables/balances?periodId=${p.id}`), 200).find((x) => x.apartmentCode === 'A101')
  const pay = ok(await api(kt, 'POST', `/receivables/${b.receivableId}/payments`, { amountVndExact: '1000', clientRequestId: 'note-1', paymentMethod: 'TRANSFER', note: 'VCB-1' }), 201)
  log(`receipt.note = ${ok(await api(kt, 'GET', `/payments/${pay.paymentId}/receipt`), 200).note}; PaymentFormDialog.jsx chỉ có name=amount, paymentMethod`)
})

log('\nXONG: các lỗi trên đều tái hiện.')
if (process.env.UR_DEEP_LOG) await writeFile(process.env.UR_DEEP_LOG, lines.join('\n') + '\n')
