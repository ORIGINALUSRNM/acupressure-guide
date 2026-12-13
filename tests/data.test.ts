import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { channels, points, getPoint, guides, match } from "../app/data";
import { locationFor } from "../app/locations";
import manifest from "../public/manifest.json";
import paths from "../public/meridians.json";
test("model, paths and points match upstream checksums", () => {
  for (const name of ["skin.glb", "meridians.json", "points.json"]) {
    const file = manifest.files.find((f) => f.path.endsWith("/" + name))!;
    assert.equal(
      createHash("sha256")
        .update(readFileSync("public/" + name))
        .digest("hex"),
      file.sha256,
    );
  }
});
test("12 unique channels and 309 bilateral codes", () => {
  assert.equal(new Set(channels.map((c) => c[0])).size, 12);
  assert.equal(new Set(channels.map((c) => c[2])).size, 12);
  assert.equal(points.length, 618);
  assert.equal(new Set(points.map((p) => p.code)).size, 309);
  assert.equal(new Set(points.map((p) => p.id)).size, 618);
});
for (const [id] of channels)
  test(id + " matches left and right paths and location notes", () => {
    const group = paths.meridians[id as keyof typeof paths.meridians];
    for (const side of ["L", "R"] as const) {
      const members = points.filter(
        (p) => p.meridian === id && p.side === side,
      );
      assert.equal(
        members.length,
        manifest.counts.codes_per_meridian[
          id as keyof typeof manifest.counts.codes_per_meridian
        ],
      );
      const segments = (
        group.lines as Record<string, { codes: string[]; points: number[][] }[]>
      )[side];
      for (const segment of segments)
        assert.ok(
          segment.points.every(
            (v) => v.length === 3 && v.every(Number.isFinite),
          ),
        );
      for (const p of members) {
        assert.equal(p.code, id + p.index);
        assert.ok(
          segments.some((line) => line.codes.includes(p.code)),
          p.code,
        );
        assert.ok(
          locationFor(p).length > 15 && !locationFor(p).includes("undefined"),
          p.code,
        );
        assert.equal(p.pos.length, 3);
        assert.ok(p.pos.every(Number.isFinite));
        assert.ok(
          Math.abs(p.pos[0]) < 350 && p.pos[1] >= -5 && p.pos[1] < 1715,
        );
        assert.equal(p.name_pinyin, getPoint(p.code).name_pinyin);
      }
    }
  });
test("every guide resolves to an atlas entry", () => {
  for (const g of guides) {
    assert.deepEqual(match(g.label).codes, g.codes);
    for (const code of g.codes) assert.ok(getPoint(code));
  }
});
test("combined symptoms deduplicate and normalize", () => {
  assert.deepEqual(match("Anxious, NAUSEOUS & can’t sleep").codes, [
    "HT7",
    "PC6",
    "KI1",
  ]);
  assert.deepEqual(match("my head hurts").codes, ["LI4"]);
  assert.deepEqual(match("motion-sickness").codes, ["PC6"]);
});
test("safety messages take precedence", () => {
  for (const input of [
    "worst headache",
    "sudden nausea",
    "stress and chest pain",
    "can’t breathe and anxious",
    "pregnant with a migraine",
  ]) {
    const r = match(input);
    assert.equal(r.codes.length, 0);
    assert.match(r.message, /emergency|maternity/);
  }
});
test("unknown issues do not guess", () => {
  for (const input of ["", "broken arm", "distressed", "rash"])
    assert.deepEqual(match(input).codes, []);
});

test("all guides have distinct IDs, sources, technique and precautions", () => {
  assert.ok(guides.length >= 30);
  assert.equal(new Set(guides.map((g) => g.id)).size, guides.length);
  for (const g of guides) {
    assert.match(g.url, /^https:\/\//);
    assert.ok(g.tip && g.caution && g.codes.length);
    assert.equal(new Set(g.codes).size, g.codes.length);
    assert.deepEqual(
      match(g.label).sources.map((x) => x.id),
      [g.id],
    );
    assert.deepEqual(match("example", [g.id]).codes, g.codes);
  }
});
test("distinguish erection concerns from desire and preserve shared points once", () => {
  for (const q of [
    "ED",
    "E.D.",
    "I can't maintain an erection",
    "trouble staying hard",
    "difficulty getting an erection",
    "impotence",
  ]) {
    assert.deepEqual(match(q).codes, ["HT7", "LR3", "KI3", "SP6", "ST36"], q);
  }
  for (const q of [
    "my sex drive is low",
    "low libido",
    "lost interest in sex",
    "no sexual desire",
    "no ED but low libido",
  ]) {
    assert.deepEqual(match(q).codes, ["PC6", "SP6"], q);
  }
  assert.deepEqual(match("ED and low libido").codes, [
    "HT7",
    "LR3",
    "KI3",
    "SP6",
    "ST36",
    "PC6",
  ]);
  assert.deepEqual(match("my libido is high").codes, []);
  assert.deepEqual(match("no erectile dysfunction").codes, []);
});
test("specific headache and new symptoms map to the correct ordered guides", () => {
  for (const [q, id] of [
    ["one-sided headache", "one-sided-headache"],
    ["headache across my forehead", "forehead-headache"],
    ["tight shoulders", "shoulder-tension"],
    ["my lower back hurts", "lower-back-pain"],
    ["bloating", "gas-and-bloating"],
    ["period pain", "period-cramps"],
    ["hay fever", "nasal-allergies"],
  ]) {
    assert.deepEqual(
      match(q).sources.map((g) => g.id),
      [id],
      q,
    );
  }
});
test("urgent symptoms suppress recipes even if the AI chose a valid guide", () => {
  for (const q of [
    "ED and painful erection",
    "erection won't go down",
    "erection for 4 hours",
    "priapism",
    "swollen calf",
    "back pain and loss of bladder control",
    "fever and stiff neck",
  ]) {
    for (const ids of [undefined, ["erectile-dysfunction"]]) {
      const r = match(q, ids);
      assert.match(r.message, /urgent|emergency/, q);
      assert.deepEqual(r.codes, []);
    }
  }
});

test("each guide visits its ordered points once per side, left then right", () => {
  for (const { codes, steps, label } of guides) {
    assert.equal(steps.length, 2 * codes.length, label);
    assert.equal(new Set(steps).size, steps.length, label);
    steps.forEach((point, i) => {
      assert.equal(point.code, codes[i % codes.length], label);
      assert.equal(point.side, i < codes.length ? "L" : "R", label);
    });
  }
});
