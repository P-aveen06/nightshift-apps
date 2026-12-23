// The folder this app is published in, such as /nightshift-apps/shelfwise. Built files are in its assets folder.
export const basename = new URL(/* @vite-ignore */ "..", import.meta.url).pathname.replace(/\/$/, "");

// 404.html sends a deep link here as ?route=/products/1. Put the real address back before the app starts.
export function restoreDeepLink() {
    const route = new URLSearchParams(location.search).get("route");
    if (route?.startsWith("/")) {
        history.replaceState(null, "", `${basename}${route}`);
    }
}
