import { startPreview } from "./preview-server.js";

const { url } = await startPreview(Number(process.env.PORT || 4173));
console.log(url);
