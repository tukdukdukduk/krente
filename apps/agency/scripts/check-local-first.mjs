import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../src/lib/apiClient.ts", import.meta.url), "utf8");
assert.equal(
  source.match(/await queued;\n  let response = await fetch/g)?.length,
  3,
  "POST, PATCH, and DELETE must persist to the outbox before starting fetch"
);
