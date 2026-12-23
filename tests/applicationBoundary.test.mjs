import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const a3Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("A3 has its own page entry point and does not load the A2 application entry point", async () => {
    const html = await readFile(path.join(a3Root, "index.html"), "utf8");
    assert.match(html, /<script type="module" src="\.\/js\/app\.js"><\/script>/);
    assert.doesNotMatch(html, /\.\.\/js\/app\.js/);
});

test("A3 application imports remain inside the A3 directory", async () => {
    const app = await readFile(path.join(a3Root, "js/app.js"), "utf8");
    const imports = [...app.matchAll(/from\s+["'](\.[^"']+)["']/g)].map(match => match[1]);

    assert.ok(imports.length > 0);
    for (const specifier of imports) {
        assert.ok(specifier.startsWith("./"), `Unexpected non-local A3 import: ${specifier}`);
        const target = path.resolve(a3Root, "js", specifier);
        assert.ok(target.startsWith(`${a3Root}${path.sep}`), `Import escapes A3: ${specifier}`);
    }
});
