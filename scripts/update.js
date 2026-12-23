// Builds the whole site from the newest merges. An app whose newest merge fails its checks stays at the version that is
// online now. When that isn't possible either, this stops with an error, nothing is published and the site stays as it is.
import { cpSync, rmSync, writeFileSync } from "node:fs";
import { appNames, siteDir } from "./apps.js";
import { buildApp } from "./build-app.js";
import { fetchApp } from "./fetch-app.js";
import { readNewestMerges, readOnlineVersion, readSiteCommit } from "./merges.js";
import { openApp } from "./open-app.js";
import { testApp } from "./test-app.js";

const builtAt = new Date().toISOString();
const online = await readOnlineVersion();
const newest = readNewestMerges();

async function prepare(name, commit) {
    const source = fetchApp(name, commit);
    console.log(`\n${name}: ${source.title} (${commit.slice(0, 7)})`);
    testApp(name);
    await buildApp(name, source, builtAt);
    await openApp(name);
    return source;
}

async function prepareNewestThatWorks(name) {
    const newestCommit = newest[name];
    const onlineCommit = online?.apps[name].commit;
    try {
        return await prepare(name, newestCommit);
    } catch (error) {
        if (onlineCommit === undefined || onlineCommit === newestCommit) {
            throw error;
        }
        console.log(`::warning::${name}: the newest merge failed its checks, so the online version stays. ${error.message.slice(0, 160)}`);
        return { ...await prepare(name, onlineCommit), failedCommit: newestCommit };
    }
}

rmSync(siteDir, { recursive: true, force: true });
const apps = {};
for (const name of appNames) {
    apps[name] = await prepareNewestThatWorks(name);
}
cpSync(new URL("../pages", import.meta.url), siteDir, { recursive: true });
writeFileSync(`${siteDir}/version.json`, JSON.stringify({ builtAt, siteCommit: readSiteCommit(), apps }, null, 4));
