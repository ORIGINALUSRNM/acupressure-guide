import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Triangle, Mesh } from "three";

import { channels, points } from "../app/data";
import source from "../public/meridians.json";

for (const model of ["male", "female"]) {
  const data = JSON.parse(readFileSync("public/" + model + ".json", "utf8"));
  test(model + " preserves each bilateral ID, channel and path", () => {
    assert.equal(data.license, "CC-BY-SA-4.0");
    assert.equal(Object.keys(data.positions).length, 618);
    assert.deepEqual(
      Object.keys(data.meridians).sort(),
      channels.map(([id]) => id).sort(),
    );
    for (const p of points) {
      const v = data.positions[p.id];
      assert.ok(v.length === 3 && v.every(Number.isFinite));
      assert.equal(Math.sign(v[0]), Math.sign(p.pos[0]));
      assert.ok(Math.abs(v[1] - p.pos[1]) < 2, p.id);
    }
    for (const [id] of channels) {
      const original = source.meridians[id as keyof typeof source.meridians];
      for (const side of ["L", "R"] as const) {
        const segments = data.meridians[id].lines[side];
        const lines = (
          original.lines as Record<
            string,
            { codes: string[]; points: number[][] }[]
          >
        )[side];
        assert.equal(segments.length, lines.length);
        for (const [i, line] of lines.entries()) {
          const mapped = segments[i];
          assert.deepEqual(mapped.codes, line.codes);
          assert.equal(mapped.points.length, line.points.length);
          assert.ok(
            mapped.points.every(
              (p: number[]) => p.length === 3 && p.every(Number.isFinite),
            ),
          );
        }
      }
    }
  });
  test(
    model + " exported mesh supports every point and path sample",
    async () => {
      const { Triangle, Vector3 } = await import("three");
      const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
      const bytes = readFileSync("public/" + model + ".glb");
      const { scene } = await new GLTFLoader().parseAsync(
        Uint8Array.from(bytes).buffer,
        "",
      );
      const mesh = scene.children[0] as Mesh;
      const geometry = mesh.geometry;
      const position = geometry.attributes.position;
      const index = geometry.index!;
      assert.equal(index.count, 50856 * 3);
      // Group triangles by height to keep the independent surface check fast.
      const bands = new Map<number, Triangle[]>();
      const vertex = (i: number) =>
        new Vector3().fromBufferAttribute(position, index.getX(i));
      for (let i = 0; i < index.count; i += 3) {
        const t = new Triangle(vertex(i), vertex(i + 1), vertex(i + 2));
        const y = [t.a.y, t.b.y, t.c.y];
        for (
          let k = Math.floor((Math.min(...y) - 2) / 10);
          k <= Math.floor((Math.max(...y) + 2) / 10);
          k++
        ) {
          if (!bands.has(k)) bands.set(k, []);
          bands.get(k)!.push(t);
        }
      }
      function check(v: number[], max: number) {
        const p = new Vector3().fromArray(v);
        const q = new Vector3();
        assert.ok(
          bands
            .get(Math.floor(p.y / 10))
            ?.some((t) => t.closestPointToPoint(p, q).distanceTo(p) <= max),
          model + " " + v.join(","),
        );
      }
      for (const p of points) check(data.positions[p.id], 0.05);
      for (const [id] of channels)
        for (const side of ["L", "R"])
          for (const line of data.meridians[id].lines[side])
            for (const sample of line.points) check(sample, 1.16);
      geometry.dispose();
    },
  );
}
