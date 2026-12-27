// Săn lỗi sâu SE_14 trên V2 gốc f7e18da. Chạy qua run-dr-deep.sh; chỉ dùng API HTTP thật + PostgreSQL riêng.
// DEEP_EXPECT=buggy (V2 gốc: khẳng định lỗi xuất hiện) hoặc fixed (bản sao đã vá: khẳng định hành vi đúng cho D06, D07).
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { writeFileSync } = require("node:fs");
const { resolve } = require("node:path");
const SRC = process.env.DEEP_SRC;
const { Client } = require(require.resolve("pg", { paths: [resolve(SRC, "backend")] }));
const { setup } = require(resolve(SRC, "backend/test/fulfillment-fixture.cjs"));
const fixed = process.env.DEEP_EXPECT === "fixed";
const only = (process.env.DEEP_ONLY ?? "").split(",").filter(Boolean);
const lines = [];
const log = (s) => { console.log(s); lines.push(s); };
const cleanups = [];
const { login, send, rows, stock } = setup((fn) => cleanups.push(fn));
const call = (method) => (path, session, body, headers) => send(path, { method, session, body, headers });
const GET = (path, session) => send(path, { session });
const [POST, PATCH, PUT] = ["POST", "PATCH", "PUT"].map(call);
const ok = (r, status) => { assert.equal(r.status, status, JSON.stringify(r.data)); return r.data; };
const key = () => ({ "Idempotency-Key": randomUUID() });
const soon = (ms) => new Date(Date.now() + ms).toISOString();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const code = (r) => `HTTP ${r.status}${r.data?.code ? " " + r.data.code : ""}`;

let co, staff, wh, carrier, n = 0;
const tag = randomUUID().slice(0, 6);
async function product(quantity) {
  const p = ok(await POST("/products", co, { product_code: `sp-${tag}-${++n}`, name: `Hàng ${n}`, unit: "cai", current_unit_price_vnd: "100000" }), 201);
  ok(await PUT(`/warehouses/${wh.id}/inventory/${p.id}`, co, { quantity, expected_version: 0, reason: "Khởi tạo" }), 200);
  return p;
}
async function draft(items, extra = {}) {
  return ok(await POST("/orders", co, { order_code: `dh-${tag}-${++n}`, recipient_name: "Khách thử", recipient_phone: "0900000001", delivery_address: "Hà Nội",
    items: items.map(([p, quantity]) => ({ product_id: p.id, quantity })), ...extra }), 201);
}
const confirm = async (o) => ok(await POST(`/orders/${o.id}/confirm`, co, { warehouse_id: wh.id }), 200);
const lots = async (o) => ok(await GET(`/fulfillment?order_id=${o.id}`, co), 200).items;
async function ready(lot) {
  ok(await PATCH(`/fulfillment/tasks/${lot.task.id}`, co, { action: "assign", assignee_id: staff.id }), 200);
  for (const action of ["start", "ready"]) ok(await PATCH(`/fulfillment/tasks/${lot.task.id}`, staff, { action }), 200);
}
const ship = (lot, due) => POST("/carrier-demo/shipments", co, { allocation_id: lot.id, carrier_id: carrier.id, handover_due_at: due }, key());
const handover = (s, lot) => POST(`/carrier-demo/shipments/${s.id}/handover`, co, { expected_version: s.version, evidence: "BB-01",
  lines: lot.items.map((i) => ({ allocation_item_id: i.id, actual_quantity: i.quantity })) });
const result = (s, lot, delivered) => POST(`/reconciliation/shipments/${s.id}/results`, co, { lines: lot.items.map((i, k) => ({
  allocation_item_id: i.id, delivered_quantity: delivered[k], ...(delivered[k] < i.quantity ? { reason: "Khách vắng" } : {}) })) }, key());
const giveBack = (attempt, lot, q) => POST("/reconciliation/returns", staff, { delivery_attempt_id: attempt,
  lines: lot.items.flatMap((i, k) => q[k] ? [{ allocation_item_id: i.id, eligible_quantity: q[k], damaged_quantity: 0 }] : []) }, key());
const supplement = (o, order, q) => POST(`/reconciliation/orders/${o.id}/supplements`, co, { warehouse_id: wh.id, reason: "Khách vẫn muốn nhận đủ",
  lines: order.items.flatMap((i, k) => q[k] ? [{ order_item_id: i.id, quantity: q[k] }] : []) });
const progress = async (o) => ok(await GET(`/transport/orders/${o.id}/progress`, co), 200);

const cases = {
  async D06() { // Đơn quá hạn giao không lập được vận đơn
    const p = await product(50);
    const deadline = soon(5000);
    const o = await confirm(await draft([[p, 6]], { expected_delivery_at: deadline }));
    const [lot] = await lots(o); await ready(lot);
    // Đơn thứ hai: lô đầu bàn giao đúng hạn, giao thiếu, hoàn kho rồi giao bù khi đã qua hạn.
    const o2 = await confirm(await draft([[p, 4]], { expected_delivery_at: deadline }));
    const [root] = await lots(o2); await ready(root);
    const s1 = ok(await ship(root, soon(2500)), 201);
    ok(await handover(s1, root), 200);
    const r1 = ok(await result(s1, root, [1]), 201);
    ok(await giveBack(r1.delivery_attempt_id, root, [3]), 201);
    await sleep(Math.max(0, Date.parse(deadline) - Date.now()) + 300);
    const dues = [["quá khứ, trước hạn đơn", new Date(Date.parse(deadline) - 1000).toISOString()], ["+1 giờ", soon(3.6e6)], ["+3 ngày", soon(2.6e8)]];
    const seen = [];
    for (const [label, due] of dues) { const r = await ship(lot, due); seen.push(r.status); log(`D06 | đơn ${o.order_code} CONFIRMED, task READY, quá hạn giao | lập vận đơn, hạn bàn giao ${label} -> ${code(r)}`); if (r.status === 201) break; }
    const edit = await PATCH(`/orders/${o.id}`, co, { expected_version: o.version, reason: "Khách đồng ý lùi hạn", expected_delivery_at: soon(8.6e7) });
    log(`D06 | sửa hạn giao của đơn đã xác nhận -> ${code(edit)}`);
    const st = await stock(wh.id, p.id);
    const sup = ok(await supplement(o2, o2, [3]), 201);
    const lot2 = (await lots(o2)).find((l) => l.id === sup.allocation_id); await ready(lot2);
    const s2 = await ship(lot2, soon(3.6e6));
    log(`D06 | đơn ${o2.order_code}: giao bù 3 sau hạn -> tạo lô HTTP 201, soạn READY, lập vận đơn ${code(s2)}`);
    log(`D06 | tồn giữ bị treo (chưa tính lô bù) = ${st.reserved_quantity}/${st.quantity}`);
    if (fixed) { assert.ok(seen.at(-1) === 201 && s2.status === 201); assert.equal(ok(await handover(s2.data, lot2), 200).status, "HANDED_OVER"); }
    else { assert.ok(seen.every((x) => x === 409) && seen.length === 3); assert.equal(edit.status, 409); assert.equal(s2.status, 409); }
    // Quy tắc gốc vẫn phải giữ khi đơn chưa quá hạn.
    const o3 = await confirm(await draft([[p, 1]], { expected_delivery_at: soon(3.6e6) }));
    const early = await ship((await lots(o3))[0], soon(7.2e6));
    log(`D06 | đối chứng: đơn CHƯA quá hạn, hạn bàn giao sau hạn giao -> ${code(early)}`);
    assert.equal(early.status, 409);
  },
  async D07() { // Deadlock: điều chỉnh tồn x bàn giao / nhận hoàn
    async function clash(kind) {
      const p = await product(100);
      const o = await confirm(await draft([[p, 5]]));
      const [lot] = await lots(o); await ready(lot);
      const s = ok(await ship(lot, soon(3.6e6)), 201);
      let attempt;
      if (kind === "return") { ok(await handover(s, lot), 200); attempt = ok(await result(s, lot, [2]), 201).delivery_attempt_id; }
      const before = await stock(wh.id, p.id);
      const gate = new Client({ connectionString: process.env.AUTH_TEST_DATABASE_URL }); await gate.connect();
      try { // Cổng chặn chỉ cố định thứ tự xen kẽ; hai lệnh nghiệp vụ là HTTP thật.
        await gate.query("BEGIN"); await gate.query("SELECT id FROM products WHERE id=$1 FOR SHARE", [p.id]);
        const adjust = PUT(`/warehouses/${wh.id}/inventory/${p.id}`, co, { quantity: 90, expected_version: before.version, reason: "Kiểm kê" });
        await sleep(400);
        const move = kind === "return" ? giveBack(attempt, lot, [3]) : handover(s, lot);
        await sleep(400); await gate.query("COMMIT");
        const [a, m] = await Promise.all([adjust, move]);
        const after = await stock(wh.id, p.id);
        log(`D07 | ${kind === "return" ? "nhận hàng hoàn" : "bàn giao"} x điều chỉnh tồn (cùng SP, cùng kho) -> điều chỉnh ${code(a)}; ${kind === "return" ? "nhận hoàn" : "bàn giao"} ${code(m)}; tồn ${before.quantity}/${before.reserved_quantity} -> ${after.quantity}/${after.reserved_quantity}`);
        return [a.status, m.status];
      } finally { await gate.end(); }
    }
    const got = [...await clash("handover"), ...await clash("return")];
    // Chạy tự nhiên, không có cổng chặn.
    const p = await product(1000), jobs = [];
    for (let i = 0; i < 30; i++) { const o = await confirm(await draft([[p, 1]])); const [lot] = await lots(o); await ready(lot); jobs.push([ok(await ship(lot, soon(3.6e6)), 201), lot]); }
    const tally = {};
    for (const [s, lot] of jobs) {
      const v = (await stock(wh.id, p.id));
      const pair = await Promise.all([handover(s, lot), PUT(`/warehouses/${wh.id}/inventory/${p.id}`, co, { quantity: v.quantity, expected_version: v.version, reason: "Kiểm kê" })]);
      for (const [k, r] of pair.entries()) { const name = `${k ? "điều chỉnh" : "bàn giao"} ${r.status}`; tally[name] = (tally[name] ?? 0) + 1; }
    }
    const locks = await rows("SELECT deadlocks FROM pg_stat_database WHERE datname=current_database()");
    log(`D07 | 30 cặp chạy song song không can thiệp: ${JSON.stringify(tally)}; pg_stat_database.deadlocks=${locks[0].deadlocks}`);
    if (fixed) assert.ok(!got.includes(500) && !Object.keys(tally).some((k) => k.endsWith("500")));
    else assert.equal(got.filter((x) => x === 500).length, 2);
  },
  async D08() { // BR-039: EXCEPTION khi đã có xử lý tiếp theo
    const p = await product(20);
    const o = await confirm(await draft([[p, 4]]));
    const [root] = await lots(o); await ready(root);
    const s = ok(await ship(root, soon(3.6e6)), 201); ok(await handover(s, root), 200);
    const r = ok(await result(s, root, [0]), 201);
    const a = (await progress(o)).fulfillment_status;
    ok(await giveBack(r.delivery_attempt_id, root, [4]), 201);
    const sup = ok(await supplement(o, o, [4]), 201);
    const b = (await progress(o)).fulfillment_status;
    const lot = (await lots(o)).find((l) => l.id === sup.allocation_id); await ready(lot);
    const c = (await progress(o)).fulfillment_status;
    const find = async (st) => ok(await GET(`/orders?fulfillment_status=${st}&q=${o.order_code}`, co), 200).pagination.total_items;
    const [ex, rd] = [await find("EXCEPTION"), await find("READY_FOR_TRANSPORT")];
    log(`D08 | giao hỏng 0/4 -> ${a}; hoàn đủ + lô giao bù HELD -> ${b}; lô bù READY -> ${c}; lọc EXCEPTION=${ex}, lọc READY_FOR_TRANSPORT=${rd}`);
    assert.deepEqual([a, b, c, ex, rd], ["EXCEPTION", "EXCEPTION", "EXCEPTION", 1, 0]);
  },
  async D09() { // Xác nhận theo nội dung đơn chưa từng xem
    const p = await product(500);
    const seen = await draft([[p, 2]]);
    const co2 = await login("coordinator01");
    const changed = ok(await PATCH(`/orders/${seen.id}`, co2, { expected_version: seen.version, reason: "Khách đổi số lượng và nơi nhận", delivery_address: "Đà Nẵng",
      items: [{ product_id: p.id, quantity: 200 }] }), 200);
    const stale = await PATCH(`/orders/${seen.id}`, co, { expected_version: seen.version, reason: "Sửa từ màn hình cũ", delivery_address: "Huế" });
    const r = await POST(`/orders/${seen.id}/confirm`, co, { warehouse_id: wh.id });
    const versioned = await POST(`/orders/${seen.id}/confirm`, co, { warehouse_id: wh.id, expected_version: seen.version });
    const st = await stock(wh.id, p.id);
    log(`D09 | phiên A xem v${seen.version}: 2 cái, ${seen.order_total_vnd} đ, Hà Nội; phiên B lưu v${changed.version}: 200 cái, ${changed.order_total_vnd} đ, Đà Nẵng`);
    log(`D09 | phiên A SỬA từ v${seen.version} -> ${code(stale)}; phiên A XÁC NHẬN từ v${seen.version} -> ${code(r)}, giữ ${st.reserved_quantity} cái, tổng ${r.data.order_total_vnd} đ; gửi kèm expected_version -> ${code(versioned)} (API không nhận trường này)`);
    assert.equal(stale.status, 409); assert.equal(r.status, 200); assert.equal(st.reserved_quantity, 200); assert.equal(versioned.status, 422);
  },
  async D10() { // AC-13.1: tiến độ cộng lặp hàng đã hoàn rồi giao bù
    const p = await product(50);
    const o = await confirm(await draft([[p, 6]]));
    const [root] = await lots(o); await ready(root);
    const s = ok(await ship(root, soon(3.6e6)), 201); ok(await handover(s, root), 200);
    const r = ok(await result(s, root, [2]), 201); ok(await giveBack(r.delivery_attempt_id, root, [4]), 201);
    const sup = ok(await supplement(o, o, [4]), 201);
    const lot = (await lots(o)).find((l) => l.id === sup.allocation_id); await ready(lot);
    const s2 = ok(await ship(lot, soon(3.6e6)), 201); ok(await handover(s2, lot), 200); ok(await result(s2, lot, [4]), 201);
    const pr = await progress(o); const [i] = pr.items;
    log(`D10 | đặt ${i.ordered_quantity}, giao ${i.delivered_quantity}, trạng thái ${pr.fulfillment_status} | Phân bổ ${i.allocated_quantity}, Đã bàn giao ${i.handed_over_quantity}, Đã hoàn ${i.returned_total_quantity}`);
    assert.deepEqual([i.ordered_quantity, i.delivered_quantity, i.allocated_quantity, i.handed_over_quantity], [6, 6, 10, 10]);
  },
};

(async () => {
  co = await login("coordinator01"); staff = await login("warehouse01");
  const admin = await login("admin01");
  wh = ok(await POST("/warehouses", co, { warehouse_code: `kho-${tag}`, name: "Kho kiểm thử", address: "Hà Nội" }), 201);
  ok(await PATCH(`/fulfillment/staff/${staff.id}`, co, { warehouse_id: wh.id }), 200);
  carrier = ok(await POST("/admin/carriers", admin, { code: `DT${tag.toUpperCase()}`, name: "Đối tác thử" }), 201);
  let failed = 0;
  for (const [name, run] of Object.entries(cases)) {
    if (only.length && !only.includes(name)) continue;
    try { await run(); log(`${name} | ${fixed ? "ĐÚNG SAU SỬA" : "TÁI HIỆN ĐƯỢC"}`); }
    catch (e) { failed++; log(`${name} | KHÔNG NHƯ DỰ KIẾN: ${e.message.split("\n").slice(0, 6).join(" ")}`); }
  }
  process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(async () => {
  if (process.env.DEEP_LOG) writeFileSync(process.env.DEEP_LOG, lines.join("\n") + "\n");
  for (const fn of cleanups) await fn();
});
