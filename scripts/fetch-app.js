import { mkdirSync, rmSync } from "node:fs";
import { appDir, git, repoUrl } from "./apps.js";

// Copies one commit of an app into .apps/ and returns what the landing page says about it.
export function fetchApp(name, commit) {
    const dir = appDir(name);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    git("-C", dir, "init", "--quiet");
    git("-C", dir, "fetch", "--quiet", "--depth", "1", repoUrl(name), commit);
    git("-C", dir, "checkout", "--quiet", "--detach", "FETCH_HEAD");
    const [title, mergedAt] = git("-C", dir, "log", "-1", "--format=%s%n%cI").split("\n");
    return { commit, title, mergedAt, url: `${repoUrl(name)}/commit/${commit}` };
}
