import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const rootDir = fileURLToPath(new URL("../", import.meta.url));
export const siteDir = `${rootDir}site`;
export const siteUrl = process.env.SITE_URL || "https://p-aveen06.github.io/nightshift-apps/";
export const appNames = ["shelfwise", "chairtime", "deskline"];
export const appDir = (name) => `${rootDir}.apps/${name}`;
export const repoUrl = (name) => `https://github.com/P-aveen06/${name}`;

export function git(...args) {
    return execFileSync("/usr/bin/git", args, { encoding: "utf8" }).trim();
}
