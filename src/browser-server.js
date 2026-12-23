// Runs an app's own server code in the page and answers its /api requests, in place of a real server.
import { DatabaseSync } from "node:sqlite";
import { carryOver } from "./carry-over.js";
import { openStore } from "./store.js";

const RELOAD_REPLY = {
    status: 409,
    text: JSON.stringify({ error: "This app was updated in another tab. Reload the page to go on." }),
};

function openEmptyDatabase() {
    const db = new DatabaseSync();
    db.exec("PRAGMA foreign_keys = ON");
    return db;
}

function openCopy(bytes) {
    const db = new DatabaseSync();
    db.loadBytes(bytes);
    db.exec("PRAGMA foreign_keys = ON");
    return db;
}

export async function startBrowserServer({ appName, createApp, modules, builtAt }) {
    const schema = modules.map((module) => module.tables).filter(Boolean);
    const store = await openStore(appName);
    const lockName = `nightshift-${appName}`;
    let current;

    const hasSameTables = (copy) => copy.schema.every((tables) => schema.includes(tables));

    function startEmpty(version, lostData = false) {
        const db = openEmptyDatabase();
        return { db, app: createApp({ db, modules }), version, hasData: false, lostData };
    }

    function startWithOlderTables(copy) {
        const started = startEmpty(copy.version);
        const old = openCopy(copy.bytes);
        try {
            carryOver(old, started.db);
            return { ...started, hasData: true };
        } catch (error) {
            console.warn("The saved data doesn't fit the new tables", error);
            started.db.close();
            return startEmpty(copy.version, true);
        } finally {
            old.close();
        }
    }

    function startWith(copy) {
        if (copy === undefined) {
            return startEmpty(undefined);
        }
        if (!hasSameTables(copy)) {
            return startWithOlderTables(copy);
        }
        const db = openCopy(copy.bytes);
        return { db, app: createApp({ db, modules }), version: copy.version, hasData: true, lostData: false };
    }

    async function loadNewestCopy() {
        const copy = await store.read();
        if (copy !== undefined && copy.builtAt > builtAt && !hasSameTables(copy)) {
            return false;
        }
        if (current === undefined || current.version !== copy?.version) {
            current?.db.close();
            current = startWith(copy);
        }
        return true;
    }

    // One request at a time across all open tabs, so that two tabs never overwrite each other's work.
    function handle(request) {
        return navigator.locks.request(lockName, async () => {
            if (!await loadNewestCopy()) {
                return RELOAD_REPLY;
            }
            const before = current.db.totalChanges();
            const reply = await current.app.handle(request);
            if (current.db.totalChanges() !== before) {
                const version = crypto.randomUUID();
                await store.save({ version, schema, builtAt, bytes: current.db.toBytes() });
                current = { ...current, version, hasData: true };
            }
            return reply;
        });
    }

    // Some app pages also remember things in localStorage, under keys such as "deskline.article-ids".
    async function reset() {
        await navigator.locks.request(lockName, () => store.clear());
        for (const key of Object.keys(localStorage).filter((name) => name.startsWith(`${appName}.`))) {
            localStorage.removeItem(key);
        }
    }

    await navigator.locks.request(lockName, loadNewestCopy);
    return {
        handle,
        reset,
        hasData: current?.hasData ?? false,
        lostData: current?.lostData ?? false,
    };
}

export function answerApiRequests(server) {
    const networkFetch = globalThis.fetch.bind(globalThis);
    globalThis.fetch = async (resource, options = {}) => {
        if (typeof resource !== "string" || !resource.startsWith("/api/")) {
            return networkFetch(resource, options);
        }
        const { status, text } = await server.handle({
            method: options.method ?? "GET",
            path: resource,
            text: options.body,
        });
        return new Response(text === "" ? null : text, { status, headers: { "Content-Type": "application/json" } });
    };
}
