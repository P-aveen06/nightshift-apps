// Serves site/ the way GitHub Pages does: under a folder, and with 404.html for unknown addresses.
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { siteDir } from "./apps.js";

const base = "/nightshift-apps/";
const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".json": "application/json",
    ".css": "text/css",
    ".wasm": "application/wasm",
};

async function find(pathname) {
    if (!pathname.startsWith(base)) {
        return null;
    }
    const path = normalize(pathname.slice(base.length - 1));
    const file = join(siteDir, path.endsWith("/") ? `${path}index.html` : path);
    return readFile(file).then((body) => ({ body, type: types[extname(file)] ?? "application/octet-stream" }), () => null);
}

async function answer(request, response) {
    const { pathname } = new URL(request.url, "http://localhost");
    const found = await find(pathname);
    if (found) {
        response.writeHead(200, { "Content-Type": found.type }).end(found.body);
        return;
    }
    const page = await readFile(join(siteDir, "404.html")).catch(() => "Not found");
    response.writeHead(404, { "Content-Type": types[".html"] }).end(page);
}

export async function startPreview(port) {
    const server = createServer(answer).listen(port, "127.0.0.1");
    await once(server, "listening");
    return {
        url: `http://127.0.0.1:${server.address().port}${base}`,
        close: () => {
            server.close();
            server.closeAllConnections();
        },
    };
}
