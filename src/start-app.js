import { answerApiRequests, startBrowserServer } from "./browser-server.js";
import { showDemoBar } from "./demo-bar.js";
import { basename, restoreDeepLink } from "./page-address.js";
import { createSampleTools } from "./sample-tools.js";

export async function startApp({ appName, createApp, loadModules, addSamples, source, builtAt }) {
    restoreDeepLink();
    const server = await startBrowserServer({ appName, createApp, modules: await loadModules(), builtAt });
    answerApiRequests(server);
    showDemoBar({
        appName,
        server,
        source,
        addSampleData: () => addSamples(createSampleTools(server)),
        allAppsUrl: new URL("../", `${location.origin}${basename}/`).href,
    });
}
