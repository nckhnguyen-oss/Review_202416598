// Chụp giao diện V2 gốc cho lỗi DR-06 … DR-10 bằng Chromium. Chạy qua run-dr-deep.sh.
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { resolve } = require("node:path");
const SRC = process.env.DEEP_SRC, OUT = process.env.DEEP_SHOTS;
const { Client } = require(require.resolve("pg", { paths: [resolve(SRC, "backend")] }));
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const cleanups = [];
const { login, send } = require(resolve(SRC, "backend/test/fulfillment-fixture.cjs")).setup((f) => cleanups.push(f));
const ok = (r, s) => { assert.equal(r.status, s, JSON.stringify(r.data)); return r.data; };
const req = async (method, path, session, body, s, headers) => ok(await send(path, { method, session, body, headers }), s);
const idem = () => ({ "Idempotency-Key": randomUUID() });
const soon = (ms) => new Date(Date.now() + ms).toISOString();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const vn = (ms) => new Date(Date.now() + ms + 7 * 3600e3).toISOString().slice(0, 16);

(async () => {
  const co = await login("coordinator01"), staff = await login("warehouse01"), admin = await login("admin01");
  const wh = await req("POST", "/warehouses", co, { warehouse_code: "kho-hn", name: "Kho Hà Nội", address: "Hà Nội" }, 201);
  await req("PATCH", `/fulfillment/staff/${staff.id}`, co, { warehouse_id: wh.id }, 200);
  const carrier = await req("POST", "/admin/carriers", admin, { code: "GHN-THU", name: "Đối tác thử" }, 201);
  let v = 0;
  const p = await req("POST", "/products", co, { product_code: "sp-ban-phim", name: "Bàn phím", unit: "cai", current_unit_price_vnd: "100000" }, 201);
  await req("PUT", `/warehouses/${wh.id}/inventory/${p.id}`, co, { quantity: 500, expected_version: 0, reason: "Khởi tạo" }, 200);
  const draft = (code, quantity, extra = {}) => req("POST", "/orders", co, { order_code: code, recipient_name: "Khách thử", recipient_phone: "0900000001",
    delivery_address: "Hà Nội", items: [{ product_id: p.id, quantity }], ...extra }, 201);
  const confirm = (o) => req("POST", `/orders/${o.id}/confirm`, co, { warehouse_id: wh.id }, 200);
  const lots = async (o) => (await req("GET", `/fulfillment?order_id=${o.id}`, co, undefined, 200)).items;
  const ready = async (l) => { await req("PATCH", `/fulfillment/tasks/${l.task.id}`, co, { action: "assign", assignee_id: staff.id }, 200);
    for (const action of ["start", "ready"]) await req("PATCH", `/fulfillment/tasks/${l.task.id}`, staff, { action }, 200); };
  const ship = (l) => req("POST", "/carrier-demo/shipments", co, { allocation_id: l.id, carrier_id: carrier.id, handover_due_at: soon(3.6e6) }, 201, idem());
  const give = (s, l) => req("POST", `/carrier-demo/shipments/${s.id}/handover`, co, { expected_version: s.version, evidence: "BB-01", lines: l.items.map((i) => ({ allocation_item_id: i.id, actual_quantity: i.quantity })) }, 200);
  const outcome = (s, l, q) => req("POST", `/reconciliation/shipments/${s.id}/results`, co, { lines: [{ allocation_item_id: l.items[0].id, delivered_quantity: q, ...(q < l.items[0].quantity ? { reason: "Khách vắng" } : {}) }] }, 201, idem());
  const back = (a, l, q) => req("POST", "/reconciliation/returns", staff, { delivery_attempt_id: a, lines: [{ allocation_item_id: l.items[0].id, eligible_quantity: q, damaged_quantity: 0 }] }, 201, idem());
  const redo = async (o, q) => { const s = await req("POST", `/reconciliation/orders/${o.id}/supplements`, co, { warehouse_id: wh.id, reason: "Khách vẫn muốn nhận", lines: [{ order_item_id: o.items[0].id, quantity: q }] }, 201);
    return (await lots(o)).find((l) => l.id === s.allocation_id); };

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
  const base = process.env.AUTH_UI_REAL_BASE_URL;
  async function open(path) {
    const page = await (await browser.newContext({ viewport: { width: 1420, height: 1000 }, locale: "vi-VN" })).newPage();
    await page.goto(base); await page.getByLabel("Tên đăng nhập").fill("coordinator01");
    await page.getByLabel("Mật khẩu", { exact: true }).fill(process.env.FULFILLOPS_DEMO_PASSWORD);
    await page.getByRole("button", { name: /đăng nhập/i }).click(); await page.getByText("Xin chào, coordinator01").waitFor();
    await page.goto(base + path); return page;
  }
  const detail = async (page, code) => { await page.getByLabel("Tìm kiếm đơn hàng").fill(code); await page.getByRole("button", { name: "Tìm kiếm" }).click();
    await page.getByRole("row", { name: new RegExp(code) }).getByRole("button", { name: "Chi tiết" }).click(); await page.getByRole("heading", { name: new RegExp(code) }).waitFor(); };
  const shot = (page, name, opt = { fullPage: true }) => page.screenshot({ path: resolve(OUT, name), ...opt });

  // DR-06: đơn quá hạn giao
  const late = await confirm(await draft("dh-qua-han", 6, { expected_delivery_at: soon(1500) }));
  await ready((await lots(late))[0]); await sleep(1500);
  let page = await open("/transport");
  await page.getByLabel("Tìm lô phân bổ").fill("dh-qua-han"); await page.getByRole("button", { name: "Tìm lô" }).click();
  await page.waitForFunction(() => document.querySelector('[aria-label="Lô phân bổ"]')?.selectedOptions[0]?.textContent.includes("dh-qua-han"));
  await page.getByLabel("Hạn bàn giao", { exact: true }).fill(vn(2 * 3600e3));
  await page.waitForTimeout(500); await page.getByLabel("Đối tác vận chuyển").selectOption(carrier.id);
  await page.getByRole("button", { name: "Tạo vận đơn nháp" }).click(); await page.getByRole("alert").first().waitFor();
  console.log("DR-06 UI:", await page.getByRole("alert").first().innerText());
  await page.getByRole("alert").first().scrollIntoViewIfNeeded(); await shot(page, "DR-06-don-qua-han-khong-lap-duoc-van-don.png");

  // DR-07: bàn giao gặp deadlock với điều chỉnh tồn
  const clash = await confirm(await draft("dh-ban-giao", 5)); const [cl] = await lots(clash); await ready(cl); const cs = await ship(cl);
  page = await open("/transport"); await page.getByRole("button", { name: new RegExp(cs.tracking_code) }).click();
  await page.getByLabel("Số lượng thực nhận sp-ban-phim").fill("5"); await page.getByLabel("Chứng cứ bàn giao").fill("BB-02");
  const gate = new Client({ connectionString: process.env.AUTH_TEST_DATABASE_URL }); await gate.connect();
  await gate.query("BEGIN"); await gate.query("SELECT id FROM products WHERE id=$1 FOR SHARE", [p.id]);
  v = (await send(`/warehouses/${wh.id}/inventory?product_code=sp-ban-phim`, { session: co })).data.items[0].version;
  const adjust = send(`/warehouses/${wh.id}/inventory/${p.id}`, { method: "PUT", session: co, body: { quantity: 490, expected_version: v, reason: "Kiểm kê" } });
  await sleep(400); await page.getByRole("button", { name: /Xác nhận bàn giao/ }).click(); await sleep(400);
  await gate.query("COMMIT"); await gate.end(); await adjust; await page.getByRole("alert").first().waitFor();
  console.log("DR-07 UI:", await page.getByRole("alert").first().innerText()); await shot(page, "DR-07-ban-giao-loi-500-do-deadlock.png");

  // DR-08: giao hỏng, đã có lô bù READY nhưng vẫn EXCEPTION
  const bad = await confirm(await draft("dh-giao-hong", 4)); const [bl] = await lots(bad); await ready(bl); const bs = await ship(bl); await give(bs, bl);
  await back((await outcome(bs, bl, 0)).delivery_attempt_id, bl, 4); await ready(await redo(bad, 4));
  page = await open("/orders"); await detail(page, "dh-giao-hong"); await page.getByRole("button", { name: /tiến độ/i }).first().click();
  await page.locator(".movement-list h3").first().waitFor(); console.log("DR-08 UI:", (await page.locator(".movement-list").first().innerText()).replace(/\n/g, " | "));
  await shot(page, "DR-08-lo-bu-san-sang-van-bao-ngoai-le.png");

  // DR-09: xác nhận theo dữ liệu cũ
  await draft("dh-xac-nhan-cu", 2); const a = await open("/orders"); await detail(a, "dh-xac-nhan-cu");
  await a.getByRole("button", { name: "Kiểm tra khả năng đáp ứng" }).click(); await a.getByLabel("Kho giữ đủ hàng").selectOption({ index: 1 });
  await shot(a, "DR-09-01-phien-A-dang-xem-2-cai.png");
  const cur = (await send("/orders?q=dh-xac-nhan-cu", { session: co })).data.items[0];
  await req("PATCH", `/orders/${cur.id}`, co, { expected_version: cur.version, reason: "Khách đổi", delivery_address: "Đà Nẵng", items: [{ product_id: p.id, quantity: 200 }] }, 200);
  await a.getByRole("button", { name: "Xác nhận và giữ hàng" }).click(); await a.getByText("Đã xác nhận đơn").waitFor();
  await shot(a, "DR-09-02-phien-A-xac-nhan-thanh-200-cai.png");

  // DR-10: tiến độ cộng lặp
  const twice = await confirm(await draft("dh-giao-bu", 6)); const [tl] = await lots(twice); await ready(tl); const ts = await ship(tl); await give(ts, tl);
  await back((await outcome(ts, tl, 2)).delivery_attempt_id, tl, 4); const nl = await redo(twice, 4); await ready(nl); const ns = await ship(nl); await give(ns, nl); await outcome(ns, nl, 4);
  page = await open("/orders"); await detail(page, "dh-giao-bu"); await page.getByRole("button", { name: /tiến độ/i }).first().click();
  await page.locator(".movement-list h3").first().waitFor(); console.log("DR-10 UI:", (await page.locator(".movement-list").first().innerText()).replace(/\n/g, " | "));
  await shot(page, "DR-10-tien-do-cong-lap.png");
  await browser.close();
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(async () => { for (const f of cleanups) await f(); process.exit(); });
