// Builds one app from .apps/ into site/, the folder that is published.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { build } from "vite";
import { appDir, rootDir, siteDir } from "./apps.js";

function replaceOnce(text, wanted, replacement, file) {
    if (text.split(wanted).length !== 2) {
        throw new Error(`Expected exactly one ${wanted} in ${file}`);
    }
    return text.replace(wanted, replacement);
}

// Two small changes to the app's code while it is bundled. The files in .apps/ stay as they are.
function runInBrowser(name) {
    const loadModulesFile = `${appDir(name)}/server/src/load-modules.js`;
    const appFile = `${appDir(name)}/web/src/App.jsx`;
    return {
        name: "run-in-browser",
        enforce: "pre",
        transform(code, id) {
            if (id === loadModulesFile) {
                return `const found = import.meta.glob("./modules/*/index.js", { eager: true });
                    export async function loadModules() {
                        return Object.keys(found).sort((a, b) => a.localeCompare(b)).map((path) => found[path]);
                    }`;
            }
            if (id === appFile) {
                const withBase = replaceOnce(code, "<BrowserRouter>", "<BrowserRouter basename={basename}>", id);
                return `import { basename } from "${rootDir}src/page-address.js";\n${withBase}`;
            }
            return undefined;
        },
    };
}

function writeEntry(name, source, builtAt) {
    const entryDir = `${rootDir}.build/${name}`;
    const html = readFileSync(`${appDir(name)}/web/index.html`, "utf8");
    rmSync(entryDir, { recursive: true, force: true });
    mkdirSync(entryDir, { recursive: true });
    writeFileSync(`${entryDir}/index.html`, replaceOnce(html, "/src/main.jsx", "./entry.js", "index.html"));
    writeFileSync(`${entryDir}/entry.js`, `
        import { startApp } from "${rootDir}src/start-app.js";
        import addSamples from "${rootDir}src/samples/${name}.js";
        import { createApp } from "${appDir(name)}/server/src/app.js";
        import { loadModules } from "${appDir(name)}/server/src/load-modules.js";
        await startApp({
            appName: "${name}", createApp, loadModules, addSamples,
            source: ${JSON.stringify(source)}, builtAt: "${builtAt}",
        });
        await import("${appDir(name)}/web/src/main.jsx");
    `);
    return entryDir;
}

export async function buildApp(name, source, builtAt) {
    await build({
        root: writeEntry(name, source, builtAt),
        configFile: false,
        logLevel: "warn",
        base: "./",
        plugins: [runInBrowser(name), react()],
        resolve: {
            alias: {
                express: `${rootDir}src/express.js`,
                "node:sqlite": `${rootDir}src/node-sqlite.js`,
                "node:path": `${rootDir}src/node-path.js`,
            },
        },
        build: { outDir: `${siteDir}/${name}`, emptyOutDir: true, target: "es2022" },
    });
}
