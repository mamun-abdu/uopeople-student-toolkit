import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { programCourses } from "../js/lib/planner.js";

const raw = (name) => readFileSync(new URL("../data/" + name + ".json", import.meta.url), "utf8");
const load = (name) => JSON.parse(raw(name));
const courseData = load("courses");
const programData = load("programs");
const genEd = load("general-education");
const calendar = load("calendar");
const courses = courseData.courses;
const programs = programData.programs;

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const hasCourse = (code) => Object.hasOwn(courses, code);
const text = (v) => typeof v === "string" && v.trim().length > 0;

function assertDate(value, label) {
  assert.equal(typeof value, "string", label);
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/, label);
  const time = Date.parse(value + "T00:00:00Z");
  assert.ok(Number.isFinite(time), label + ": " + value);
  assert.equal(new Date(time).toISOString().slice(0, 10), value, label + ": " + value);
}

function assertPrereqs(code, list, label) {
  assert.ok(Array.isArray(list), label);
  assert.equal(new Set(list).size, list.length, label + ": duplicate prerequisite");
  for (const pre of list) {
    assert.ok(hasCourse(pre), label + ": unknown prerequisite " + pre);
    assert.notEqual(pre, code, label + ": course requires itself");
  }
}

test("course, program and calendar data record an official source and check date", () => {
  for (const [name, data] of Object.entries({ courses: courseData, programs: programData, "general-education": genEd, calendar })) {
    assert.ok(text(data.source), name);
    const url = new URL(data.source);
    assert.equal(url.protocol, "https:", name);
    assert.ok(url.hostname === "uopeople.edu" || url.hostname.endsWith(".uopeople.edu"), name + ": " + data.source);
    assertDate(data.lastVerified, name + " lastVerified");
  }
});

test("course codes are unique in the raw JSON", () => {
  // JSON.parse silently keeps only the last value of a duplicated key.
  const codes = [];
  const stack = [];
  let key = null;
  for (const [token] of raw("courses").matchAll(/"(?:[^"\\]|\\[\s\S])*"|[{}\[\]:,]/g)) {
    if (token[0] === '"') {
      key = JSON.parse(token);
    } else if (token === ":") {
      const top = stack[stack.length - 1];
      if (stack.length === 2 && top === "courses") {
        assert.ok(!codes.includes(key), "duplicate course code: " + key);
        codes.push(key);
      }
    } else if (token === "{" || token === "[") {
      stack.push(key);
      key = null;
    } else if (token === "}" || token === "]") {
      stack.pop();
    } else if (token === ",") {
      key = null;
    }
  }
  assert.deepEqual(codes.sort(), Object.keys(courses).sort());
});

test("every course has a valid code, title, credits and prerequisites", () => {
  assert.ok(Object.keys(courses).length > 0);
  const allowed = new Set(["title", "credits", "prereqs", "proctored", "minCredits", "note", "source"]);
  for (const [code, c] of Object.entries(courses)) {
    assert.match(code, /^[A-Z]{2,5} \d{4}$/);
    assert.ok(isObject(c), code);
    for (const key of Object.keys(c)) assert.ok(allowed.has(key), code + ": unexpected field " + key);
    assert.ok(text(c.title), code + " title");
    assert.ok(Number.isInteger(c.credits) && c.credits > 0, code + " credits");
    assert.equal(typeof c.proctored, "boolean", code + " proctored");
    assertPrereqs(code, c.prereqs, code);
    if ("minCredits" in c) assert.ok(Number.isInteger(c.minCredits) && c.minCredits > 0, code + " minCredits");
    if ("note" in c) assert.ok(text(c.note), code + " note");
    if ("source" in c) {
      const url = new URL(c.source);
      assert.equal(url.protocol, "https:", code);
      assert.ok(url.hostname === "uopeople.edu" || url.hostname.endsWith(".uopeople.edu"), code);
    }
  }
});

test("program pathways and general education groups refer to existing courses", () => {
  assert.ok(isObject(genEd.groups));
  for (const [id, g] of Object.entries(genEd.groups)) {
    assert.ok(text(g.label), id);
    assert.ok(Array.isArray(g.options) && g.options.length > 0, id);
    assert.equal(new Set(g.options).size, g.options.length, id);
    for (const code of g.options) assert.ok(hasCourse(code), id + ": " + code);
  }

  assert.ok(Array.isArray(programs) && programs.length > 0);
  assert.equal(new Set(programs.map((p) => p.id)).size, programs.length, "duplicate program id");
  for (const p of programs) {
    assert.ok(text(p.id) && text(p.name), p.id);
    assert.ok(["Associate", "Bachelor"].includes(p.degree), p.id + " degree");
    assert.ok(Number.isInteger(p.totalCredits) && p.totalCredits > 0, p.id + " totalCredits");
    assert.ok(Array.isArray(p.pathway), p.id);
    assert.equal(p.pathway.length, p.courses, p.id + " pathway length");
    assert.ok(Array.isArray(p.majorElectives), p.id + " majorElectives");
    for (const code of p.majorElectives) assert.ok(hasCourse(code), p.id + ": unknown elective " + code);

    const fixed = [];
    for (const slot of p.pathway) {
      assert.ok(isObject(slot), p.id);
      if ("course" in slot) {
        assert.deepEqual(Object.keys(slot), ["course"], p.id);
        assert.ok(hasCourse(slot.course), p.id + ": unknown course " + slot.course);
        fixed.push(slot.course);
      } else {
        for (const key of Object.keys(slot)) assert.ok(["group", "prefer"].includes(key), p.id + ": " + key);
        assert.ok(["major", "general", "anygened"].includes(slot.group) || Object.hasOwn(genEd.groups, slot.group), p.id + ": unknown group " + slot.group);
        if (slot.group === "major") assert.ok(p.majorElectives.length > 0, p.id + ": major elective slot without options");
        if ("prefer" in slot) {
          assert.ok(hasCourse(slot.prefer), p.id + ": " + slot.prefer);
          assert.ok(genEd.groups[slot.group]?.options.includes(slot.prefer), p.id + ": preferred course outside " + slot.group);
        }
      }
    }
    assert.equal(new Set(fixed).size, fixed.length, p.id + ": repeated course in pathway");

    if ("prereqOverrides" in p) {
      assert.ok(isObject(p.prereqOverrides), p.id);
      for (const [code, list] of Object.entries(p.prereqOverrides)) {
        assert.ok(hasCourse(code), p.id + ": override for unknown course " + code);
        assertPrereqs(code, list, p.id + " " + code);
      }
    }
  }
});

test("prerequisites contain no cycles in the base data or any program", () => {
  const graphs = [["courses", courses], ...programs.map((p) => [p.id, programCourses(courses, p)])];
  for (const [name, graph] of graphs) {
    const done = new Set();
    const path = [];
    const visit = (code) => {
      assert.ok(!path.includes(code), name + ": cycle " + [...path, code].join(" -> "));
      if (done.has(code)) return;
      assert.ok(Object.hasOwn(graph, code), name + ": unknown course " + code);
      path.push(code);
      for (const pre of graph[code].prereqs) visit(pre);
      path.pop();
      done.add(code);
    };
    Object.keys(graph).forEach(visit);
  }
});

test("calendar terms use real dates in chronological order", () => {
  assert.match(calendar.academicYear, /^\d{4}-\d{4}$/);
  const [first, second] = calendar.academicYear.split("-").map(Number);
  assert.equal(second, first + 1);
  assert.equal(calendar.termWeeks, 9);
  assert.ok(Array.isArray(calendar.terms) && calendar.terms.length > 0);

  const order = ["regOpens", "regCloses", "lateRegOpens", "lateRegCloses", "start", "lastDrop", "lastWithdraw", "gradesBy"];
  calendar.terms.forEach((t, i) => {
    const label = "term at index " + i;
    assert.ok(Number.isInteger(t.term) && t.term >= 1 && t.term <= 5, label);
    assert.deepEqual(Object.keys(t).filter((k) => k !== "term").sort(), [...order].sort(), label);
    for (const key of order) assertDate(t[key], label + " " + key);
    for (let j = 1; j < order.length; j++) {
      assert.ok(t[order[j - 1]] < t[order[j]], label + ": " + order[j - 1] + " must be before " + order[j]);
    }
    if (i > 0) {
      const prev = calendar.terms[i - 1];
      assert.equal(t.term, (prev.term % 5) + 1, label + " sequence");
      assert.ok(prev.start < t.start, label + " starts before previous term");
      assert.ok(prev.lastWithdraw < t.start, label + " overlaps previous term");
    }
  });
});
