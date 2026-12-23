// Runs an app's own server tests against the browser versions of Express and node:sqlite in src/.
import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, rmSync } from "node:fs";
import { appDir, rootDir } from "./apps.js";

// These cover reading files, opening database files and starting a real server, which the browser version doesn't do.
const serverOnly = new Set(["db.test.js", "index.test.js", "load-modules.test.js", "start.test.js", "static.test.js"]);
const serverOnlyTest = "passes an error on when the reply has already started";

export function testApp(name) {
    const copy = `${rootDir}.test/${name}`;
    rmSync(copy, { recursive: true, force: true });
    cpSync(`${appDir(name)}/server`, copy, { recursive: true });
    cpSync(`${rootDir}test/app-support.js`, `${copy}/test/support.js`);
    const files = readdirSync(`${copy}/test`)
        .filter((file) => file.endsWith(".test.js") && !serverOnly.has(file))
        .map((file) => `${copy}/test/${file}`);
    execFileSync(process.execPath, [
        "--import", `${rootDir}test/browser-imports.js`,
        "--test", "--test-reporter=dot", `--test-skip-pattern=${serverOnlyTest}`, ...files,
    ], { stdio: "inherit" });
}
