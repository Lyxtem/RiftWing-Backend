import { test } from "node:test";
import assert from "node:assert/strict";
import { get, post, startBackend, userLogin } from "./helpers.js";

// RiftWing: the panel's "Give everything Save the World (max out)" button (POST stw/max-out) maxes the account
// out in Save the World in one click, and a second click gives nothing new.
test("stw/max-out maxes the account out in Save the World, idempotently", async () => {
  const backend = await startBackend();
  try {
    const { accountId } = await userLogin(backend.port, "StwMax");

    const first = await post(backend.port, `/admin/api/accounts/${accountId}/stw/max-out`, undefined, {});
    assert.equal(first.status, 200);
    const summary = first.body.stwMaxOut;
    assert.equal(first.body.level, summary.level);
    assert.equal(first.body.founders.edition, 5);
    for (const category of ["heroes", "schematics", "survivors", "leads", "defenders", "skilltree"]) {
      assert.ok(summary.items[category].granted > 0, `${category} granted`);
    }
    assert.equal(summary.balances.skillPoints, 1_000_000);
    assert.ok(first.body.items.some((item) => item.templateId.toLowerCase().startsWith("hero:")));
    assert.ok(first.body.items.some((item) => item.templateId.toLowerCase().startsWith("schematic:")));

    const second = await post(backend.port, `/admin/api/accounts/${accountId}/stw/max-out`, undefined, {});
    assert.equal(second.status, 200);
    for (const category of ["heroes", "schematics", "survivors", "leads", "defenders", "skilltree"]) {
      assert.equal(second.body.stwMaxOut.items[category].granted, 0, `${category} not duplicated`);
    }
    assert.equal(second.body.stwMaxOut.stormShields, 0);
    assert.equal(second.body.items.length, first.body.items.length);
  } finally {
    backend.close();
  }
});
