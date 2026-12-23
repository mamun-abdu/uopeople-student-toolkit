import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { searchPalette } from "../js/lib/search.js";

const courses = JSON.parse(readFileSync(new URL("../data/courses.json", import.meta.url), "utf8")).courses;
const tools = [
  { id: "", title: "Home", desc: "Next deadline", ico: "home", group: "" },
  { id: "planner", title: "Degree Planner", desc: "Credits left and graduation term", ico: "route", group: "Plan" },
  { id: "cgpa", title: "GPA Calculator", desc: "Term GPA and CGPA", ico: "chart-line", group: "Plan" },
  { id: "secret", title: "Hidden", desc: "Should not show", ico: "home", group: "Plan", hidden: true },
];
const actions = [
  { id: "action:theme", title: "Toggle dark mode", desc: "Switch theme", ico: "sun-moon", keywords: "light dark night" },
  { id: "action:ics", title: "Download term deadlines (.ics)", desc: "Export calendar", ico: "alarm-clock", keywords: "ical calendar" },
];

test("searchPalette returns default tools + actions on empty query and skips hidden tools", () => {
  const res = searchPalette("", { tools, courses, actions });
  assert.ok(res.some((x) => x.kind === "tool" && x.id === "planner"));
  assert.ok(res.some((x) => x.kind === "action" && x.id === "action:theme"));
  assert.ok(!res.some((x) => x.id === "secret"));
});

test("searchPalette matches UoPeople courses by exact or compact code", () => {
  const res = searchPalette("cs2205", { tools, courses, actions });
  assert.ok(res.length >= 1);
  assert.equal(res[0].kind, "course");
  assert.match(res[0].title, /^CS 2205/);
  assert.equal(res[0].id, "courses/CS%202205");
});

test("searchPalette matches courses by title keywords", () => {
  const res = searchPalette("Operating Systems", { tools, courses, actions });
  assert.ok(res.some((x) => x.kind === "course" && /CS 2301/.test(x.title)));
});

test("searchPalette matches quick actions and respects limit", () => {
  const res = searchPalette("dark mode", { tools, courses, actions });
  assert.equal(res[0].kind, "action");
  assert.equal(res[0].id, "action:theme");

  const capped = searchPalette("c", { tools, courses, actions }, 5);
  assert.equal(capped.length, 5);
});
