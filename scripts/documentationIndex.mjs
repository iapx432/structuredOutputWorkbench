import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
export function documents() {
    // Only tracked paths belong in the public catalogue. Never publish local notes.
    const paths = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" });
    return paths.split("\0").filter(path => /\.(md|txt)$|(^|\/)LICENSE$/i.test(path)).sort()
        .map(path => {
            const raw = readFileSync(resolve(fileURLToPath(root), path), "utf8");
            const heading = raw.match(/^#\s+(.+)$/m)?.[1].trim();
            const title = /\.md$/i.test(path) ? heading || path.split("/").pop().slice(0, -3)
                : "Licence · " + (path === "LICENSE" ? "Workbench" : path.split("/").at(-2));
            return { path, title };
        });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    writeFileSync(new URL("documentation.json", root), JSON.stringify(documents(), null, 2) + "\n");
}
