// What the sample files use: requests to the app's own API, and dates around today.
export function createSampleTools(server) {
    async function send(method, path, body) {
        const { status, text } = await server.handle({ method, path: `/api${path}`, text: JSON.stringify(body) });
        const reply = text === "" ? undefined : JSON.parse(text);
        if (status >= 400) {
            throw new Error(`${method} ${path}: ${reply?.error}`);
        }
        return reply;
    }

    function day(offset) {
        const date = new Date();
        date.setDate(date.getDate() + offset);
        const month = String(date.getMonth() + 1).padStart(2, "0");
        return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, "0")}`;
    }

    return { send, day };
}
