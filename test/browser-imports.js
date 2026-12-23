// Points the apps' imports of Express and node:sqlite at the browser versions while their tests run.
import { registerHooks } from "node:module";

const replacements = {
    express: new URL("../src/express.js", import.meta.url).href,
    "node:sqlite": new URL("../src/node-sqlite.js", import.meta.url).href,
};

registerHooks({
    resolve(specifier, context, nextResolve) {
        const url = replacements[specifier];
        return url === undefined ? nextResolve(specifier, context) : { url, shortCircuit: true };
    },
});
