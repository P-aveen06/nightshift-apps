// Stands in for each app's own server/test/support.js, so its tests run on the browser version of the server.
import { createApp } from "../src/app.js";
import { openDatabase } from "../src/db.js";

export async function startApp(t, options = {}) {
    const db = openDatabase(":memory:");
    const app = createApp({ db, log: () => {}, ...options });
    t.after(() => db.close());

    const request = async (method, path, body) => {
        const text = typeof body === "string" ? body : JSON.stringify(body);
        const reply = await app.handle({ method, path, text });
        if (reply.text === "") {
            return { status: reply.status, body: undefined };
        }
        return { status: reply.status, body: reply.isJson ? JSON.parse(reply.text) : reply.text };
    };
    request.db = db;
    return request;
}
