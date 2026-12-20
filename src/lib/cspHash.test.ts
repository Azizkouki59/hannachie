// Das Inline-Skript in index.html (Dunkelmodus + Hero-Foto vorladen) ist per
// SHA-256-Hash in der Content-Security-Policy erlaubt. Ändert sich das Skript,
// muss der Hash an allen drei Stellen mitgeändert werden – sonst blockiert der
// Browser es still (Dunkelmodus blitzt hell auf, Hero-Foto lädt später).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

test("CSP erlaubt genau das Inline-Skript aus index.html", () => {
  const scripts = [...read("index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(scripts.length, 1, "genau ein ausführbares Inline-Skript erwartet");
  const hash = `'sha256-${createHash("sha256").update(scripts[0]).digest("base64")}'`;
  for (const file of ["public/_headers", "server.ts", "src/server/repairApiEdge.ts"]) {
    assert.ok(read(file).includes(hash), `${file}: CSP-Hash ${hash} fehlt`);
  }
});
