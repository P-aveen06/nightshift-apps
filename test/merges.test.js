import assert from "node:assert/strict";
import test from "node:test";
import { needsUpdate } from "../scripts/merges.js";

const online = {
    siteCommit: "site1",
    apps: { shelfwise: { commit: "s1" }, chairtime: { commit: "c1" }, deskline: { commit: "d1", failedCommit: "d2" } },
};
const same = { shelfwise: "s1", chairtime: "c1", deskline: "d1" };

test("updates when nothing is online yet", () => {
    assert.equal(needsUpdate(null, same, "site1"), true);
});

test("does nothing when every app is at its newest merge", () => {
    assert.equal(needsUpdate(online, same, "site1"), false);
});

test("updates after a merge in one app", () => {
    assert.equal(needsUpdate(online, { ...same, chairtime: "c2" }, "site1"), true);
});

test("doesn't try a merge again that already failed its checks", () => {
    assert.equal(needsUpdate(online, { ...same, deskline: "d2" }, "site1"), false);
    assert.equal(needsUpdate(online, { ...same, deskline: "d3" }, "site1"), true);
});

test("updates when the site's own code changed", () => {
    assert.equal(needsUpdate(online, same, "site2"), true);
});
