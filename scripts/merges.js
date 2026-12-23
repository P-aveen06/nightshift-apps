// Compares what is online with the newest merges in the app repos. It only reads from the app repos.
import { appNames, git, repoUrl, siteUrl } from "./apps.js";

const MERGE_BRANCH = "refs/heads/agent/integration";

// version.json is part of the published site: which commit of each app is online, and which commit failed its checks.
// GitHub Pages keeps each reply for 10 minutes, one copy per encoding. Asking for the uncompressed copy leaves the
// compressed one, which browsers get, out of it.
export async function readOnlineVersion() {
    const response = await fetch(`${siteUrl}version.json`, { headers: { "Accept-Encoding": "identity" } });
    if (response.status === 404) {
        return null;
    }
    if (!response.ok) {
        throw new Error(`Could not read what is online now: status ${response.status}`);
    }
    return response.json();
}

export function readNewestMerges() {
    return Object.fromEntries(appNames.map((name) => {
        const commit = git("ls-remote", "--exit-code", repoUrl(name), MERGE_BRANCH).split("\t")[0];
        return [name, commit];
    }));
}

export const readSiteCommit = () => git("rev-parse", "HEAD");

export function needsUpdate(online, newest, siteCommit) {
    if (online === null || online.siteCommit !== siteCommit) {
        return true;
    }
    return appNames.some((name) => {
        const app = online.apps[name];
        return newest[name] !== app.commit && newest[name] !== app.failedCommit;
    });
}
