// Opens a built app in Chrome, goes through its menu, and fails when a page crashes.
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { startPreview } from "./preview-server.js";

const chrome = process.env.CHROME_PATH || "/usr/bin/google-chrome";

async function visitMenuPages(page, url) {
    const menu = page.getByRole("navigation", { name: "Main" });
    const links = menu.getByRole("link");
    await page.goto(url);
    await links.first().waitFor();
    for (let index = 0; index < await links.count(); index += 1) {
        await links.nth(index).click();
        await page.locator("main h1, main h2").first().waitFor();
        await page.waitForLoadState("networkidle");
    }
    await menu.waitFor();
}

export async function openApp(name) {
    if (!existsSync(chrome) && !process.env.CI) {
        console.log(`Skipped opening ${name}: set CHROME_PATH to check it in Chrome.`);
        return;
    }
    const preview = await startPreview(0);
    const browser = await chromium.launch({ executablePath: chrome });
    try {
        const page = await browser.newPage();
        const crashes = [];
        page.setDefaultTimeout(15_000);
        page.on("pageerror", (error) => crashes.push(error.message));
        const visit = await visitMenuPages(page, `${preview.url}${name}/`).catch((error) => error);
        if (crashes.length > 0 || visit instanceof Error) {
            throw new Error(`${name} doesn't work in Chrome: ${crashes[0] ?? visit.message}`);
        }
    } finally {
        await browser.close();
        preview.close();
    }
}
