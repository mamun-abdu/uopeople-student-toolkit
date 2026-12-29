import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { parseHash, leaveSettings, sameRoute } from "../js/lib/nav.js";
import { textStats } from "../js/lib/discussion.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const routes = new Set([...read("js/app.js").matchAll(/id: "([a-z]*)", nav:/g)].map((m) => m[1]));

test("every v5 route still opens or redirects to a live page", () => {
  const old = ["", "planner", "courses", "cgpa", "grades", "cite", "check", "discussion", "paper", "words", "revision", "peer", "deadlines", "week", "timer", "notes", "lists", "community", "about", "plan", "refs", "reply", "checklists"];
  for (const r of old) assert.ok(routes.has(parseHash("#/" + r).id), r);
  assert.ok(parseHash("#/timer").gone);
  assert.equal(parseHash("#/constructor").moved, false);
  assert.deepEqual([parseHash("#/courses/CS%202205").arg, parseHash("").id], ["CS%202205", ""]);
});

test("closing settings returns to the previous page or home", () => {
  assert.deepEqual(leaveSettings({ from: "#/cgpa" }), { back: true, to: "#/cgpa" });
  for (const s of [null, {}, { from: "#/about" }, { from: "#/notes" }]) assert.deepEqual(leaveSettings(s), { back: false, to: "#/" });
  assert.ok(sameRoute("", "#/"));
  assert.ok(!sameRoute("#/grades", "#/grades/a"));
});

test("textStats counts characters, sentences and paragraphs", () => {
  assert.deepEqual(textStats(""), { chars: 0, sentences: 0, paragraphs: 0 });
  assert.deepEqual(textStats("It rose 3.5%. Why?\n\nBecause"), { chars: 27, sentences: 3, paragraphs: 2 });
});

async function activate(keys) {
  const on = {}, deleted = [], reloaded = [];
  const self = { addEventListener: (t, f) => { on[t] = f; }, clients: { claim: async () => {}, matchAll: async () => [{ url: "u", navigate: async (u) => reloaded.push(u) }] } };
  vm.runInNewContext(read("sw.js"), { self, caches: { keys: async () => keys, delete: async (k) => deleted.push(k) } });
  let done;
  on.activate({ waitUntil: (p) => { done = p; } });
  await done;
  return { deleted, reloaded: reloaded.length };
}

test("service worker reloads pages from before update handling existed", async () => {
  assert.deepEqual(await activate([]), { deleted: [], reloaded: 0 });
  assert.deepEqual(await activate(["termwise-v5.3.0", "other-site"]), { deleted: ["termwise-v5.3.0"], reloaded: 1 });
  assert.equal((await activate(["termwise-v6.0.0"])).reloaded, 1);
  assert.deepEqual(await activate(["termwise-v6.0.9"]), { deleted: ["termwise-v6.0.9"], reloaded: 0 });
});
