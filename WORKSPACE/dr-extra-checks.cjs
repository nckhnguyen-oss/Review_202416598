const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { mkdir, writeFile } = require("node:fs/promises");
const { resolve } = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const { setup } = require("./SE_14/backend/test/fulfillment-fixture.cjs");

const logs = [];
function log(msg) {
  console.log(msg);
  logs.push(msg);
}

const cleanups = [];
const { login, send, rows, stock } = setup((fn) => cleanups.push(fn));

const apiGet = (path, session) => send(path, { method: "GET", session });
const apiPost = (path, body, session, headers) => send(path, { method: "POST", session, body, headers });
const apiPatch = (path, body, session) => send(path, { method: "PATCH", session, body });
const apiPut = (path, body, session) => send(path, { method: "PUT", session, body });

async function run() {
  const shotDir = resolve(__dirname, "evidence/DR_SE_14/Screenshots");
  await mkdir(shotDir, { recursive: true });
  const baseUi = new URL(process.env.AUTH_UI_REAL_BASE_URL);
  assert.equal(baseUi.hostname, "127.0.0.1");

  const admin = await login("admin01");
  const coordinator = await login("coordinator01");
  const staff = await login("warehouse01");

  const sfx = randomUUID().slice(0, 8);
  const whRes = await apiPost("/warehouses", {
    warehouse_code: `wh-rev-${sfx}`,
    name: `Kho Review ${sfx}`,
    address: "100 Dai Co Viet, Ha Noi",
  }, coordinator);
  assert.equal(whRes.status, 201, JSON.stringify(whRes.data));
  const whId = whRes.data.id;

  const prodRes = await apiPost("/products", {
    product_code: `sp-rev-${sfx}`,
    name: `San pham Review ${sfx}`,
    unit: "cai",
    current_unit_price_vnd: "100000",
    unit_weight_kg: "1.500",
  }, coordinator);
  assert.equal(prodRes.status, 201, JSON.stringify(prodRes.data));
  const prodId = prodRes.data.id;

  const assignStaff = await apiPatch(`/fulfillment/staff/${staff.id}`, { warehouse_id: whId }, coordinator);
  assert.equal(assignStaff.status, 200, JSON.stringify(assignStaff.data));

  const initInv = await apiPut(`/warehouses/${whId}/inventory/${prodId}`, {
    quantity: 20, expected_version: 0, reason: "Khoi tao kiem thu review",
  }, coordinator);
  assert.equal(initInv.status, 200, JSON.stringify(initInv.data));

  const carActiveRes = await apiPost("/admin/carriers", {
    code: `CAR_ON_${sfx.toUpperCase()}`,
    name: `Doi tac hoat dong ${sfx}`,
  }, admin);
  assert.equal(carActiveRes.status, 201, JSON.stringify(carActiveRes.data));
  const carActive = carActiveRes.data;

  const carOffRes = await apiPost("/admin/carriers", {
    code: `CAR_OFF_${sfx.toUpperCase()}`,
    name: `Doi tac tam tat ${sfx}`,
  }, admin);
  assert.equal(carOffRes.status, 201, JSON.stringify(carOffRes.data));
  const carOffDeact = await apiPatch(`/admin/carriers/${carOffRes.data.id}`, {
    active: false, expected_version: carOffRes.data.version,
  }, admin);
  assert.equal(carOffDeact.status, 200, JSON.stringify(carOffDeact.data));
  const carOff = carOffDeact.data;

  // =========================================================================
  // PRIORITY 2: Vietnam timezone date filter (23:59 ICT vs 00:01 ICT) + pagination
  // =========================================================================
  {
    const oBefore = await apiPost("/orders", {
      order_code: `dh-tz-before-${sfx}`,
      recipient_name: "Khach 23h59 ICT",
      recipient_phone: "0901111111",
      delivery_address: "Ha Noi",
      expected_delivery_at: "2026-12-27T16:59:00.000Z", // 2026-12-27 23:59 ICT
      items: [{ product_id: prodId, quantity: 1 }],
    }, coordinator);
    assert.equal(oBefore.status, 201);
    const oAfter = await apiPost("/orders", {
      order_code: `dh-tz-after-${sfx}`,
      recipient_name: "Khach 00h01 ICT",
      recipient_phone: "0902222222",
      delivery_address: "Ha Noi",
      expected_delivery_at: "2026-12-27T17:01:00.000Z", // 2026-12-28 00:01 ICT
      items: [{ product_id: prodId, quantity: 1 }],
    }, coordinator);
    assert.equal(oAfter.status, 201);

    const list27 = await apiGet(`/orders?expected_delivery_at=2026-12-27&fulfillment_status=UNALLOCATED&q=dh-tz-&page=1&page_size=1`, coordinator);
    const list28 = await apiGet(`/orders?expected_delivery_at=2026-12-28&fulfillment_status=UNALLOCATED&q=dh-tz-&page=1&page_size=1`, coordinator);
    assert.equal(list27.status, 200);
    assert.equal(list28.status, 200);
    log(`CHECK-P2-TZ | 2026-12-27 items=${list27.data.items.map(i => i.order_code).join(",")} (total=${list27.data.pagination.total_items}); 2026-12-28 items=${list28.data.items.map(i => i.order_code).join(",")} (total=${list28.data.pagination.total_items})`);
    assert.deepEqual(list27.data.items.map(i => i.order_code), [`dh-tz-before-${sfx}`]);
    assert.deepEqual(list28.data.items.map(i => i.order_code), [`dh-tz-after-${sfx}`]);
  }

  // =========================================================================
  // PRIORITY 3 + BUG #2 (DR03-01): rejectHandover accepts PENDING & IN_PROGRESS tasks (not READY)
  // =========================================================================
  let draftShipmentForUi = null;
  {
    const futureDue = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
    async function createDraftShipment(code, qty) {
      const ord = await apiPost("/orders", {
        order_code: code,
        recipient_name: "Khach Ban Giao",
        recipient_phone: "0903333333",
        delivery_address: "10 Trang Tien, Ha Noi",
        items: [{ product_id: prodId, quantity: qty }],
      }, coordinator);
      assert.equal(ord.status, 201, JSON.stringify(ord.data));
      const conf = await apiPost(`/orders/${ord.data.id}/confirm`, { warehouse_id: whId }, coordinator);
      assert.equal(conf.status, 200, JSON.stringify(conf.data));
      const allocs = await apiGet(`/fulfillment?order_id=${ord.data.id}`, coordinator);
      const alloc = allocs.data.items[0];
      const ship = await apiPost("/carrier-demo/shipments", {
        allocation_id: alloc.id, carrier_id: carActive.id, handover_due_at: futureDue,
      }, coordinator, { "Idempotency-Key": `ship-${randomUUID()}` });
      assert.equal(ship.status, 201, JSON.stringify(ship.data));
      return { order: conf.data, alloc, shipment: ship.data };
    }

    // 3a) Normal READY checks: carrier refusal stays READY; discrepancy moves to BLOCKED
    const readyRefuse = await createDraftShipment(`dh-p3-refuse-${sfx}`, 2);
    await apiPatch(`/fulfillment/tasks/${readyRefuse.alloc.task.id}`, { action: "assign", assignee_id: staff.id }, coordinator);
    await apiPatch(`/fulfillment/tasks/${readyRefuse.alloc.task.id}`, { action: "start" }, staff);
    await apiPatch(`/fulfillment/tasks/${readyRefuse.alloc.task.id}`, { action: "ready" }, staff);
    const stockBeforeP3 = await stock(whId, prodId);
    const rejOk = await apiPost(`/carrier-demo/shipments/${readyRefuse.shipment.id}/handover-rejections`, {
      expected_version: readyRefuse.shipment.version,
      reason: "Xe doi tac day cho",
      lines: [{ allocation_item_id: readyRefuse.alloc.items[0].id, actual_quantity: 2 }],
    }, coordinator);
    assert.equal(rejOk.status, 200, JSON.stringify(rejOk.data));
    const afterRefuseTask = (await apiGet(`/fulfillment?order_id=${readyRefuse.order.id}`, coordinator)).data.items[0].task;
    const stockAfterRefuse = await stock(whId, prodId);
    log(`CHECK-P3-READY-REFUSE | status=${rejOk.status}, task=${afterRefuseTask.status}, stock=${JSON.stringify(stockBeforeP3)}->${JSON.stringify(stockAfterRefuse)}`);
    assert.equal(afterRefuseTask.status, "READY");
    assert.deepEqual(stockBeforeP3, stockAfterRefuse);

    const readyShort = await createDraftShipment(`dh-p3-short-${sfx}`, 2);
    await apiPatch(`/fulfillment/tasks/${readyShort.alloc.task.id}`, { action: "assign", assignee_id: staff.id }, coordinator);
    await apiPatch(`/fulfillment/tasks/${readyShort.alloc.task.id}`, { action: "start" }, staff);
    await apiPatch(`/fulfillment/tasks/${readyShort.alloc.task.id}`, { action: "ready" }, staff);
    const rejShort = await apiPost(`/carrier-demo/shipments/${readyShort.shipment.id}/handover-rejections`, {
      expected_version: readyShort.shipment.version,
      reason: "Kiem dem thieu 1 san pham",
      lines: [{ allocation_item_id: readyShort.alloc.items[0].id, actual_quantity: 1 }],
    }, coordinator);
    assert.equal(rejShort.status, 200);
    const afterShortTask = (await apiGet(`/fulfillment?order_id=${readyShort.order.id}`, coordinator)).data.items[0].task;
    log(`CHECK-P3-READY-SHORT | status=${rejShort.status}, task=${afterShortTask.status}, shipmentVersionBefore=${readyShort.shipment.version} after=${rejShort.data.version}`);
    assert.equal(afterShortTask.status, "BLOCKED");

    // 3b) BUG REPRO #2: Task is PENDING (not assigned, NOT READY!) -> reject-handover STILL returns 200!
    const pendingLot = await createDraftShipment(`dh-bug2-pend-${sfx}`, 2);
    draftShipmentForUi = pendingLot.shipment;
    const handoverOnPending = await apiPost(`/carrier-demo/shipments/${pendingLot.shipment.id}/handover`, {
      expected_version: pendingLot.shipment.version,
      evidence: "BB-TEST",
      lines: [{ allocation_item_id: pendingLot.alloc.items[0].id, actual_quantity: 2 }],
    }, coordinator);
    assert.equal(handoverOnPending.status, 409);
    assert.equal(handoverOnPending.data.code, "WAREHOUSE_TASK_NOT_READY");

    const rejectOnPending = await apiPost(`/carrier-demo/shipments/${pendingLot.shipment.id}/handover-rejections`, {
      expected_version: pendingLot.shipment.version,
      reason: "Tu choi ban giao du task van PENDING chua soan hang",
      lines: [{ allocation_item_id: pendingLot.alloc.items[0].id, actual_quantity: 2 }],
    }, coordinator);
    const pendingShipDetail = await apiGet(`/carrier-demo/shipments/${pendingLot.shipment.id}`, coordinator);
    const lastAudit = pendingShipDetail.data.audit[pendingShipDetail.data.audit.length - 1];
    log(`FINDING-SE14-02-PENDING | handover=${handoverOnPending.status}(${handoverOnPending.data.code}), rejectHandoverOnPENDING=${rejectOnPending.status}, versionBefore=${pendingLot.shipment.version} versionAfter=${rejectOnPending.data.version}, lastAudit=${JSON.stringify(lastAudit)}`);
    assert.equal(rejectOnPending.status, 200);

    // IN_PROGRESS (not READY) allows reject-handover with discrepancy -> transitions IN_PROGRESS -> BLOCKED!
    const inProgLot = await createDraftShipment(`dh-bug2-inprog-${sfx}`, 2);
    await apiPatch(`/fulfillment/tasks/${inProgLot.alloc.task.id}`, { action: "assign", assignee_id: staff.id }, coordinator);
    await apiPatch(`/fulfillment/tasks/${inProgLot.alloc.task.id}`, { action: "start" }, staff);
    const rejectOnInProg = await apiPost(`/carrier-demo/shipments/${inProgLot.shipment.id}/handover-rejections`, {
      expected_version: inProgLot.shipment.version,
      reason: "Ghi sai lech ban giao khi task moi IN_PROGRESS chua READY",
      lines: [{ allocation_item_id: inProgLot.alloc.items[0].id, actual_quantity: 1 }],
    }, coordinator);
    const inProgTaskAfter = (await apiGet(`/fulfillment?order_id=${inProgLot.order.id}`, coordinator)).data.items[0].task;
    log(`FINDING-SE14-02-INPROG | rejectHandoverOnIN_PROGRESS=${rejectOnInProg.status}, taskAfter=${inProgTaskAfter.status}, shipVersionBefore=${inProgLot.shipment.version} shipVersionAfter=${rejectOnInProg.data.version}`);
    assert.equal(rejectOnInProg.status, 200);
    assert.equal(inProgTaskAfter.status, "BLOCKED");
  }

  // =========================================================================
  // BUG #3 (DR03-01): ProductsService.update omits open-work warning on deactivation (AC-07.4)
  // =========================================================================
  {
    const pFlight = (await apiPost("/products", {
      product_code: `sp-flight-${sfx}`,
      name: `San pham dang giao ${sfx}`,
      unit: "cai",
      current_unit_price_vnd: "50000",
    }, coordinator)).data;
    await apiPut(`/warehouses/${whId}/inventory/${pFlight.id}`, {
      quantity: 3, expected_version: 0, reason: "Nhap 3 cho don dang giao",
    }, coordinator);
    const ordFlight = (await apiPost("/orders", {
      order_code: `dh-flight-${sfx}`,
      recipient_name: "Khach Dang Giao",
      recipient_phone: "0904444444",
      delivery_address: "Ha Noi",
      items: [{ product_id: pFlight.id, quantity: 3 }],
    }, coordinator)).data;
    await apiPost(`/orders/${ordFlight.id}/confirm`, { warehouse_id: whId }, coordinator);
    const allocFlight = (await apiGet(`/fulfillment?order_id=${ordFlight.id}`, coordinator)).data.items[0];
    await apiPatch(`/fulfillment/tasks/${allocFlight.task.id}`, { action: "assign", assignee_id: staff.id }, coordinator);
    await apiPatch(`/fulfillment/tasks/${allocFlight.task.id}`, { action: "start" }, staff);
    await apiPatch(`/fulfillment/tasks/${allocFlight.task.id}`, { action: "ready" }, staff);
    const shipFlight = (await apiPost("/carrier-demo/shipments", {
      allocation_id: allocFlight.id, carrier_id: carActive.id, handover_due_at: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
    }, coordinator, { "Idempotency-Key": `ship-f-${randomUUID()}` })).data;
    const handedFlight = await apiPost(`/carrier-demo/shipments/${shipFlight.id}/handover`, {
      expected_version: shipFlight.version,
      evidence: "BB-FLIGHT-01",
      lines: [{ allocation_item_id: allocFlight.items[0].id, actual_quantity: 3 }],
    }, coordinator);
    assert.equal(handedFlight.status, 200, JSON.stringify(handedFlight.data));
    const flightStock = await stock(whId, pFlight.id);
    assert.equal(flightStock.quantity, 0);
    assert.equal(flightStock.reserved_quantity, 0);

    const whDeactCheck = await apiPatch(`/warehouses/${whId}`, { active: false }, coordinator);
    const prodDeactNoAck = await apiPatch(`/products/${pFlight.id}`, { active: false }, coordinator);
    log(`FINDING-SE14-03 | After handover stock=${JSON.stringify(flightStock)} shipment=HANDED_OVER | PATCH /warehouses active=false -> HTTP ${whDeactCheck.status} (${whDeactCheck.data.code}) | PATCH /products active=false (NO ack) -> HTTP ${prodDeactNoAck.status} (active=${prodDeactNoAck.data.active})`);
    assert.equal(whDeactCheck.status, 409);
    assert.equal(prodDeactNoAck.status, 200);
    assert.equal(prodDeactNoAck.data.active, false);

    // =========================================================================
    // PRIORITY 4: Close short without vs with loss evidence (AC-25.1-25.2)
    // =========================================================================
    const resFlight = await apiPost(`/reconciliation/shipments/${shipFlight.id}/results`, {
      lines: [{ allocation_item_id: allocFlight.items[0].id, delivered_quantity: 1, reason: "Khach chi nhan 1" }],
    }, coordinator, { "Idempotency-Key": `res-f-${randomUUID()}` });
    assert.ok([200, 201].includes(resFlight.status), JSON.stringify(resFlight.data));
    const closeNoLoss = await apiPost(`/reconciliation/orders/${ordFlight.id}/close-short`, {
      reason: "Dong thieu khong chung cu",
    }, coordinator);
    assert.equal(closeNoLoss.status, 409);
    const closeWithLoss = await apiPost(`/reconciliation/orders/${ordFlight.id}/close-short`, {
      reason: "Khach dong y dung giao, doi tac boi thuong 2 cai mat",
      losses: [{
        allocation_item_id: allocFlight.items[0].id,
        quantity: 2,
        reason: "Mat trong qua trinh van chuyen",
        evidence: "BB-MAT-2026-01",
      }],
    }, coordinator);
    assert.ok([200, 201].includes(closeWithLoss.status), JSON.stringify(closeWithLoss.data));
    const stockAfterClose = await stock(whId, pFlight.id);
    log(`CHECK-P4-CLOSESHORT | withoutLosses=${closeNoLoss.status}(${closeNoLoss.data.code}) | withLosses=${closeWithLoss.status}(outcome=${closeWithLoss.data.fulfillment_outcome}) | stock=${JSON.stringify(stockAfterClose)}`);
    assert.equal(closeWithLoss.data.fulfillment_outcome, "CLOSED_SHORT");
    assert.equal(stockAfterClose.quantity, 0);
    assert.equal(stockAfterClose.reserved_quantity, 0);
  }

  // =========================================================================
  // PRIORITY 5: Return receipt on old lot AFTER order reached DELIVERED via another lot (AC-25.3)
  // =========================================================================
  {
    const suffix5 = randomUUID().slice(0, 8);
    const ids = Object.fromEntries(
      ["order", "orderItem", "alloc1", "allocItem1", "task1", "ship1", "attempt1", "resLine1", "alloc2", "allocItem2", "task2", "ship2", "attempt2", "resLine2"].map(k => [k, randomUUID()])
    );
    await rows(`INSERT INTO orders(id,order_code,recipient_name,delivery_address,status,item_type_count,order_total_vnd,version,created_by,confirmed_by,confirmed_at,updated_at) VALUES($1,$2,'Khach AC25.3','Ha Noi','CONFIRMED',1,'200000',1,$3,$3,now(),now())`, [ids.order, `dh-p5-${suffix5}`, coordinator.id]);
    await rows(`INSERT INTO order_items(id,order_id,product_id,quantity,product_code_snapshot,product_name_snapshot,unit_snapshot,unit_price_vnd_snapshot,updated_at) VALUES($1,$2,$3,2,$4,'SP P5','cai',100000,now())`, [ids.orderItem, ids.order, prodId, `sp-rev-${sfx}`]);
    await rows(`INSERT INTO allocations(id,order_id,warehouse_id,generation,status,approved_by,issued_at,updated_at) VALUES($1,$2,$3,1,'ISSUED',$4,now(),now())`, [ids.alloc1, ids.order, whId, coordinator.id]);
    await rows(`INSERT INTO allocation_items(id,allocation_id,order_item_id,quantity) VALUES($1,$2,$3,2)`, [ids.allocItem1, ids.alloc1, ids.orderItem]);
    await rows(`INSERT INTO warehouse_tasks(id,allocation_id,status,assignee_id,ready_at,issued_at,updated_at) VALUES($1,$2,'ISSUED',$3,now(),now(),now())`, [ids.task1, ids.alloc1, staff.id]);
    await rows(`INSERT INTO carrier_shipments(id,tracking_code,allocation_id,carrier_id,status,handover_due_at,handed_over_at,updated_at) VALUES($1,$2,$3,$4,'HANDED_OVER',now(),now(),now())`, [ids.ship1, `DEMO-P5A-${suffix5.toUpperCase()}`, ids.alloc1, carActive.id]);
    const p5Res1 = await apiPost(`/reconciliation/shipments/${ids.ship1}/results`, {
      lines: [{ allocation_item_id: ids.allocItem1, delivered_quantity: 1, reason: "Thieu 1" }],
    }, coordinator, { "Idempotency-Key": `p5r1-${randomUUID()}` });
    assert.ok([200, 201].includes(p5Res1.status), JSON.stringify(p5Res1.data));
    await rows(`INSERT INTO allocations(id,order_id,warehouse_id,generation,status,approved_by,origin_allocation_id,issued_at,updated_at) VALUES($1,$2,$3,2,'ISSUED',$4,$5,now(),now())`, [ids.alloc2, ids.order, whId, coordinator.id, ids.alloc1]);
    await rows(`INSERT INTO allocation_items(id,allocation_id,order_item_id,quantity) VALUES($1,$2,$3,1)`, [ids.allocItem2, ids.alloc2, ids.orderItem]);
    await rows(`INSERT INTO warehouse_tasks(id,allocation_id,status,assignee_id,ready_at,issued_at,updated_at) VALUES($1,$2,'ISSUED',$3,now(),now(),now())`, [ids.task2, ids.alloc2, staff.id]);
    await rows(`INSERT INTO carrier_shipments(id,tracking_code,allocation_id,carrier_id,status,handover_due_at,handed_over_at,updated_at) VALUES($1,$2,$3,$4,'HANDED_OVER',now(),now(),now())`, [ids.ship2, `DEMO-P5B-${suffix5.toUpperCase()}`, ids.alloc2, carActive.id]);
    const p5Res2 = await apiPost(`/reconciliation/shipments/${ids.ship2}/results`, {
      lines: [{ allocation_item_id: ids.allocItem2, delivered_quantity: 1 }],
    }, coordinator, { "Idempotency-Key": `p5r2-${randomUUID()}` });
    assert.ok([200, 201].includes(p5Res2.status), JSON.stringify(p5Res2.data));

    const recBefore = await apiGet(`/reconciliation/orders/${ids.order}`, coordinator);
    assert.equal(recBefore.data.fulfillment_outcome, "DELIVERED");
    const retAfterDelivered = await apiPost("/reconciliation/returns", {
      delivery_attempt_id: p5Res1.data.delivery_attempt_id,
      lines: [{ allocation_item_id: ids.allocItem1, eligible_quantity: 1, damaged_quantity: 0 }],
    }, staff, { "Idempotency-Key": `ret-p5-${randomUUID()}` });
    log(`CHECK-P5-AC25.3 | orderOutcome=${recBefore.data.fulfillment_outcome} | recordReturnOnOldLot=${retAfterDelivered.status}`);
    assert.equal(retAfterDelivered.status, 201);
  }

  // =========================================================================
  // BROWSER CHECKS: Priority 1, BUG #4 (CarrierHandoverPanel), BUG #5 (PartnerAdminPage), BUG #6 (OrdersPage)
  // =========================================================================
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
  try {
    const coordPage = await browser.newPage({ viewport: { width: 1420, height: 1000 } });
    await coordPage.goto(baseUi.href);
    await coordPage.getByLabel("Tên đăng nhập").fill("coordinator01");
    await coordPage.getByLabel("Mật khẩu", { exact: true }).fill(process.env.FULFILLOPS_DEMO_PASSWORD);
    await coordPage.getByRole("button", { name: /đăng nhập/i }).click();
    await coordPage.getByText("Xin chào, coordinator01").waitFor();

    // Priority 1: Slow suggest-code must not overwrite custom order code (AC-11.1)
    let suggestResolved = false;
    await coordPage.route("**/api/orders/suggest-code", async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      const resp = await route.fetch();
      suggestResolved = true;
      await route.fulfill({ response: resp });
    });
    await coordPage.goto(new URL("/orders", baseUi).href);
    await coordPage.getByRole("button", { name: "+ Tạo đơn thủ công" }).click();
    const customCode = `dh-custom-${sfx}`;
    await coordPage.locator("#order-code-input").fill(customCode);
    await coordPage.locator("#recipient-name-input").fill("Khach Tu Nhap Ma");
    await coordPage.locator("#delivery-address-input").fill("50 Pho Hue, Ha Noi");
    await coordPage.getByLabel("Điện thoại người nhận").fill("0905555555");
    await coordPage.waitForTimeout(1800);
    const valueAfterLateSuggest = await coordPage.locator("#order-code-input").inputValue();
    await coordPage.getByRole("button", { name: /Lưu đơn nháp/ }).click();
    await coordPage.getByText("Đã tạo đơn hàng nháp (DRAFT) thành công.").waitFor();
    const savedHeader = await coordPage.getByRole("heading", { name: new RegExp(`Mã đơn: ${customCode}`) }).innerText();
    log(`CHECK-P1-AC11.1 | suggestResolved=${suggestResolved} valueAfterLateSuggest=${valueAfterLateSuggest} savedHeader="${savedHeader}"`);
    assert.equal(valueAfterLateSuggest, customCode);
    await coordPage.unroute("**/api/orders/suggest-code");

    // BUG #6 (OrdersPage availability column header "Tồn hiện tại" displays available_quantity, not on-hand!)
    const curStock = await stock(whId, prodId);
    await apiPost("/orders", {
      order_code: `dh-avail-${sfx}`,
      recipient_name: "Khach Kiem Ton",
      recipient_phone: "0906666666",
      delivery_address: "Ha Noi",
      items: [{ product_id: prodId, quantity: 2 }],
    }, coordinator);
    await coordPage.goto(new URL("/orders", baseUi).href);
    await coordPage.getByLabel("Tìm kiếm đơn hàng").fill(`dh-avail-${sfx}`);
    await coordPage.getByRole("button", { name: "Tìm kiếm" }).click();
    await coordPage.getByRole("row", { name: new RegExp(`dh-avail-${sfx}`) }).getByRole("button", { name: "Chi tiết" }).click();
    await coordPage.getByRole("button", { name: "Kiểm tra khả năng đáp ứng" }).click();
    await coordPage.getByText("Kết quả kiểm tra khả năng đáp ứng theo từng kho hoạt động").waitFor();
    const whCard = coordPage.locator("div").filter({ hasText: `wh-rev-${sfx}` }).filter({ hasText: "Tồn hiện tại" }).last();
    const displayedVal = await whCard.locator("tbody tr td").nth(4).innerText();
    log(`FINDING-SE14-06-AVAIL | Warehouse actual DB stock: on_hand=${curStock.quantity}, reserved=${curStock.reserved_quantity}, available=${curStock.quantity - curStock.reserved_quantity} | UI column header="Tồn hiện tại" displays="${displayedVal}"`);
    assert.equal(Number(displayedVal), curStock.quantity - curStock.reserved_quantity);
    assert.notEqual(Number(displayedVal), curStock.quantity);
    await coordPage.screenshot({ path: resolve(shotDir, "DR-F06-ton-hien-tai-vs-kha-dung.png"), fullPage: true });

    // BUG #4 (CarrierHandoverPanel.tsx): Edit Draft form lets Coordinator pick INACTIVE carrier without disabled/label
    await coordPage.goto(new URL("/transport", baseUi).href);
    await coordPage.getByText(draftShipmentForUi.tracking_code).first().waitFor();
    await coordPage.getByRole("button", { name: new RegExp(draftShipmentForUi.tracking_code) }).click();
    await coordPage.getByText("Chỉnh sửa / Đổi chỗ vận đơn nháp").waitFor();

    const createOffOpt = await coordPage.getByLabel("Đối tác vận chuyển").locator(`option[value="${carOff.id}"]`).evaluate((el) => ({
      text: el.textContent,
      disabled: el.disabled,
    }));
    const editOffOpt = await coordPage.getByLabel("Đổi đối tác vận đơn").locator(`option[value="${carOff.id}"]`).evaluate((el) => ({
      text: el.textContent,
      disabled: el.disabled,
    }));
    log(`FINDING-SE14-04-UI | Create dropdown inactive option=${JSON.stringify(createOffOpt)} | Edit dropdown inactive option=${JSON.stringify(editOffOpt)}`);
    assert.equal(createOffOpt.disabled, true);
    assert.equal(editOffOpt.disabled, false);

    await coordPage.getByLabel("Đổi đối tác vận đơn").selectOption(carOff.id);
    await coordPage.getByLabel("Lý do cập nhật vận đơn").fill("Thu chon doi tac da tat tu dropdown");
    await coordPage.getByRole("button", { name: "Lưu thay đổi nháp" }).click();
    await coordPage.getByRole("alert").filter({ hasText: /ngừng hoạt động/i }).waitFor();
    const alertText = await coordPage.getByRole("alert").first().innerText();
    log(`FINDING-SE14-04-SUBMIT | Submitting inactive carrier from Edit Draft dropdown returned alert: "${alertText}"`);
    await coordPage.screenshot({ path: resolve(shotDir, "DR-F04-doi-tac-da-tat-trong-sua-van-don.png"), fullPage: true });
    await coordPage.close();

    // BUG #5 (PartnerAdminPage.tsx): Missing edit/rename carrier UI despite AC-04.1 & backend support
    const adminPage = await browser.newPage({ viewport: { width: 1420, height: 900 } });
    await adminPage.goto(baseUi.href);
    await adminPage.getByLabel("Tên đăng nhập").fill("admin01");
    await adminPage.getByLabel("Mật khẩu", { exact: true }).fill(process.env.FULFILLOPS_DEMO_PASSWORD);
    await adminPage.getByRole("button", { name: /đăng nhập/i }).click();
    await adminPage.getByText("Xin chào, admin01").waitFor();
    await adminPage.goto(new URL("/admin/carriers", baseUi).href);
    await adminPage.getByRole("heading", { name: "Quản lý đối tác" }).waitFor();
    await adminPage.getByText(carActive.code).waitFor();

    const rowButtons = await adminPage.getByRole("row", { name: new RegExp(carActive.code) }).locator("button").allInnerTexts();
    log(`FINDING-SE14-05-UI | /admin/carriers action buttons for ${carActive.code} = ${JSON.stringify(rowButtons)} (no Edit/Rename control!)`);
    assert.deepEqual(rowButtons, ["Ngừng hoạt động"]);
    await adminPage.screenshot({ path: resolve(shotDir, "DR-F05-quan-ly-doi-tac-thieu-sua-ten.png"), fullPage: true });

    const apiRename = await apiPatch(`/admin/carriers/${carActive.id}`, {
      name: `Doi tac da doi ten ${sfx}`, expected_version: carActive.version,
    }, admin);
    assert.equal(apiRename.status, 200);
    assert.equal(apiRename.data.name, `Doi tac da doi ten ${sfx}`);
    log(`FINDING-SE14-05-API | Direct PATCH /api/admin/carriers/${carActive.id} {name} -> HTTP ${apiRename.status}, name="${apiRename.data.name}" (backend supports editing name, UI omits it)`);
    await adminPage.close();
  } finally {
    await browser.close();
  }

  log("ALL SE_14 EXTRA CHECKS COMPLETED");
}

run()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (process.env.DR_EXTRA_LOG) {
      await writeFile(process.env.DR_EXTRA_LOG, logs.join("\n") + "\n", "utf-8");
    }
    for (const fn of cleanups.reverse()) {
      try { await fn(); } catch {}
    }
  });
