import { test } from "node:test";

test("temporary check for main branch protection", () => {
  throw new Error("Intentional failure to verify GitHub blocks merging");
});
