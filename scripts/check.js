// Prints needed=true when there is something new to publish, in the form that GitHub Actions reads.
import { needsUpdate, readNewestMerges, readOnlineVersion, readSiteCommit } from "./merges.js";

console.log(`needed=${needsUpdate(await readOnlineVersion(), readNewestMerges(), readSiteCommit())}`);
