import { test } from "node:test";
import assert from "node:assert/strict";
import { GET, POST } from "../app/api/match/route";
import { match, guides } from "../app/data";

function send(query = "I keep tossing and turning", consent = true) {
  return POST(
    new Request("http://localhost/api/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, consent }),
    }),
  );
}
test("local library deduplicates shared points, denies invented IDs and applies safety first", () => {
  assert.deepEqual(match("example", ["nausea", "stress", "fake"]).codes, [
    "HT7",
    "PC6",
  ]);
  assert.deepEqual(match("sleep", []).codes, []);
  assert.deepEqual(match("chest pain", ["sleep"]).codes, []);
});
test("server restricts provider output and caps calls", async (t) => {
  const old = process.env.OPENAI_API_KEY;
  t.after(() => {
    if (old === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = old;
  });
  delete process.env.OPENAI_API_KEY;
  const calls: RequestInit[] = [];
  let output = ["sleep", "sleep", "stress"];
  let status = 200;
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, init: RequestInit) => {
      calls.push(init);
      return Response.json(
        {
          status: "completed",
          output: [
            {
              type: "message",
              content: [
                { type: "output_text", text: JSON.stringify({ ids: output }) },
              ],
            },
          ],
        },
        { status },
      );
    },
  );
  assert.deepEqual(await GET().json(), { enabled: false });
  assert.deepEqual(await (await send()).json(), { ids: null });
  process.env.OPENAI_API_KEY = "test-only";
  assert.deepEqual(await GET().json(), { enabled: true });
  assert.equal((await send("a".repeat(401))).status, 400);
  assert.equal((await send("sleep", false)).status, 400);
  assert.deepEqual(await (await send("pregnant and worried")).json(), {
    ids: [],
  });
  assert.equal(calls.length, 0);
  assert.deepEqual(await (await send()).json(), { ids: ["stress", "sleep"] });
  const body = JSON.parse(String(calls[0].body));
  assert.equal(body.store, false);
  assert.equal(body.max_output_tokens, 128);
  assert.deepEqual(
    body.text.format.schema.properties.ids.items.enum,
    guides.map((g) => g.id),
  );
  output = ["sleep", "LI99"];
  assert.deepEqual(await (await send()).json(), { ids: [] });
  status = 429;
  assert.deepEqual(await (await send()).json(), { ids: null });
  t.mock.method(Date, "now", () => Date.UTC(2030, 1, 1));
  for (let minute = 0; minute < 10; minute++) {
    t.mock.method(Date, "now", () => Date.UTC(2030, 1, 1, 0, minute));
    for (let i = 0; i < 10; i++) assert.equal((await send()).status, 200);
    assert.equal((await send()).status, 429);
  }
  t.mock.method(Date, "now", () => Date.UTC(2030, 1, 1, 1));
  assert.equal((await send()).status, 429);
  assert.equal(calls.length, 103);
});
