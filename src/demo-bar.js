import "./demo-bar.css";

const CHECK_EVERY_MS = 60_000;

function button(label, onClick) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.addEventListener("click", onClick);
    return element;
}

function link(label, href) {
    const element = document.createElement("a");
    element.href = href;
    element.textContent = label;
    return element;
}

// Offers a reload when a newer version of this app is online than the one in this tab.
function watchForNewVersion({ appName, allAppsUrl, builtCommit, bar }) {
    const check = async () => {
        if (document.hidden) {
            return;
        }
        const response = await fetch(`${allAppsUrl}version.json?time=${Date.now()}`, { cache: "no-store" }).catch(() => null);
        const online = response?.ok ? await response.json() : null;
        if (online && online.apps[appName].commit !== builtCommit) {
            clearInterval(timer);
            bar.append(button("New version online: reload", () => location.reload()));
        }
    };
    const timer = setInterval(check, CHECK_EVERY_MS);
}

export function showDemoBar({ appName, server, addSampleData, allAppsUrl, source }) {
    const bar = document.createElement("aside");
    bar.className = "demo-bar";
    bar.setAttribute("aria-label", "About this demo");
    const text = document.createElement("p");
    text.textContent = server.lostData
        ? "An update changed this app's tables, and your earlier data could not be kept."
        : "Browser demo: there is no real server. What you enter is saved only in this browser.";

    const working = async (element, message, work) => {
        element.disabled = true;
        text.textContent = message;
        try {
            await work();
            location.reload();
        } catch (error) {
            text.textContent = `That did not work: ${error.message}`;
            element.disabled = false;
        }
    };

    const action = server.hasData
        ? button("Clear all data", (event) => {
            if (confirm("Delete everything entered in this demo?")) {
                working(event.currentTarget, "Clearing…", server.reset);
            }
        })
        : button("Add sample data", (event) => working(event.currentTarget, "Adding sample data…", addSampleData));

    bar.append(text, action, link("All apps", allAppsUrl), link(`Merge ${source.commit.slice(0, 7)}`, source.url));
    document.body.prepend(bar);
    watchForNewVersion({ appName, allAppsUrl, builtCommit: source.commit, bar });
}
