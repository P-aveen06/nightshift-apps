const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function mergeText(app) {
    const link = document.createElement("a");
    link.href = app.url;
    link.textContent = app.title;
    const parts = ["Latest merge: ", link, `, ${dateTime.format(new Date(app.mergedAt))}.`];
    if (app.failedCommit) {
        parts.push(" A newer merge didn't pass its checks here, so this version stays online.");
    }
    return parts;
}

const response = await fetch(`./version.json?time=${Date.now()}`, { cache: "no-store" });
if (response.ok) {
    const { builtAt, apps } = await response.json();
    for (const element of document.querySelectorAll("[data-app]")) {
        element.append(...mergeText(apps[element.dataset.app]));
    }
    document.querySelector("#updated").textContent = `Site updated ${dateTime.format(new Date(builtAt))}.`;
}
