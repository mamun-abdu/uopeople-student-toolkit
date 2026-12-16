import test from "node:test";
import assert from "node:assert/strict";
import { encodePlan, decodePlan, planPayload } from "../js/lib/share.js";

test("share: plan link round-trips program, statuses and options", async () => {
  const st = { programId: "bs-hs", statuses: { "UNIV 1001": "done", "HS 1101": "transfer", "BIOL 1121": "progress", "X 1": "planned" }, custom: [{ code: "MY 1", credits: 3, status: "done" }], perTerm: 3, breaks: "4, 7", start: { year: 2026, term: 3 }, feeOverride: 99 };
  const code = await encodePlan(st);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  const back = await decodePlan(code);
  assert.deepEqual(back, { programId: "bs-hs", statuses: { "UNIV 1001": "done", "HS 1101": "transfer", "BIOL 1121": "progress" }, perTerm: 3, breaks: "4, 7", start: { year: 2026, term: 3 } });
  assert.ok(!("custom" in planPayload(st)) && !("feeOverride" in planPayload(st)));
});

test("share: a 40-course plan stays short enough for a URL", async () => {
  const statuses = {}; for (let i = 0; i < 40; i++) statuses["CS " + (1100 + i)] = "done";
  assert.ok((await encodePlan({ programId: "bs-cs", statuses })).length < 400);
});

test("share: damaged links are rejected", async () => {
  await assert.rejects(decodePlan("not-a-plan"));
  await assert.rejects(decodePlan(""));
});
