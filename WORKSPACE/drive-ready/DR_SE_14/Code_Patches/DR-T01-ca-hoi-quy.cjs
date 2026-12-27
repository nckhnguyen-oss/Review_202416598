// Appended to a scratch copy of the group's reconciliation fixtures by build_dr_probe.py.
test("DR-T01: waits for the previous supplemental handover result before another lot", async () => {
  const context = await makeHandedOverLot({ quantity: 6, onHandAfterHandover: 20 });
  const initial = await recordResult(context, 2);
  assert.equal(initial.status, 201);
  const returned = await recordReturn(context, initial.data.delivery_attempt_id, randomUUID(),
    { eligible_quantity: 4, damaged_quantity: 0 });
  assert.equal(returned.status, 201);
  const supplement = await createSupplement(context, 1);
  assert.equal(supplement.status, 201);
  const first = supplement.data.allocation_id;
  await rows("UPDATE warehouse_tasks SET status='READY',assignee_id=$2,ready_at=now() WHERE allocation_id=$1",
    [first, context.staff.id]);
  const draft = await send("/carrier-demo/shipments", {
    method: "POST", session: context.coordinator,
    headers: { "Idempotency-Key": randomUUID() },
    body: { allocation_id: first, carrier_id: context.ids.carrier,
      handover_due_at: new Date(Date.now() + 86_400_000).toISOString() },
  });
  assert.equal(draft.status, 201);
  const handed = await send(`/carrier-demo/shipments/${draft.data.id}/handover`, {
    method: "POST", session: context.coordinator,
    body: { expected_version: draft.data.version, evidence: "Biên bản bàn giao thử",
      lines: [{ allocation_item_id: draft.data.lines[0].allocation_item_id, actual_quantity: 1 }] },
  });
  assert.equal(handed.status, 200);
  const before = await stock(context.ids.warehouse, context.ids.product);
  const next = await createSupplement(context, 1);
  const after = await stock(context.ids.warehouse, context.ids.product);
  console.log(`DR-T01 expected HTTP 409; actual HTTP ${next.status}; reserved ${before.reserved_quantity} -> ${after.reserved_quantity}`);
  assert.equal(next.status, 409, "Previous handed-over lot has no delivery result");
  assert.equal(next.data.code, "SUPPLEMENT_ORIGIN_RECONCILIATION_PENDING");
  assert.deepEqual(after, before);
  const completed = await recordResult({
    ...context, quantity: 1,
    ids: { ...context.ids, shipment: draft.data.id, allocationItem: draft.data.lines[0].allocation_item_id },
  }, 1);
  assert.equal(completed.status, 201);
  assert.equal((await createSupplement(context, 1)).status, 201);
});
