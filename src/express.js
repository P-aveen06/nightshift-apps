// The part of Express that the apps' server code uses, working on plain objects instead of a network connection.
function httpError(status, message, type) {
    return Object.assign(new Error(message), { status, type });
}

function decodeParam(text) {
    try {
        return decodeURIComponent(text);
    } catch {
        throw httpError(400, `Failed to decode param '${text}'`);
    }
}

function splitPath(path) {
    return path.split("/").filter((part) => part !== "");
}

function matchRoute(pattern, path) {
    const wanted = splitPath(pattern);
    const given = splitPath(path);
    if (wanted.length !== given.length) {
        return null;
    }
    const params = {};
    for (const [index, part] of wanted.entries()) {
        if (part.startsWith(":")) {
            params[part.slice(1)] = decodeParam(given[index]);
        } else if (part.toLowerCase() !== given[index].toLowerCase()) {
            return null;
        }
    }
    return params;
}

function pathBelow(prefix, path) {
    if (prefix === "/") {
        return path;
    }
    return path === prefix || path.startsWith(`${prefix}/`) ? path.slice(prefix.length) || "/" : null;
}

function matchLayer(layer, request, path) {
    if (layer.method === undefined) {
        const rest = pathBelow(layer.path, path);
        return rest === null ? null : { params: {}, path: rest };
    }
    const params = layer.method === request.method ? matchRoute(layer.path, path) : null;
    return params === null ? null : { params, path };
}

async function runHandler(handler, request, response, error) {
    let outcome = { passed: false, error };
    const next = (nextError) => {
        outcome = { passed: true, error: nextError };
    };
    try {
        await (error === undefined ? handler(request, response, next) : handler(error, request, response, next));
    } catch (thrown) {
        outcome = { passed: true, error: thrown };
    }
    return outcome;
}

async function runLayer(layer, request, response, path, error) {
    if (layer.handler.layers) {
        return error === undefined ? runLayers(layer.handler.layers, request, response, path) : { passed: true, error };
    }
    const takesErrors = layer.handler.length === 4;
    if (takesErrors !== (error !== undefined)) {
        return { passed: true, error };
    }
    return runHandler(layer.handler, request, response, error);
}

async function runLayers(layers, request, response, path) {
    let error;
    for (const layer of layers) {
        let match = null;
        try {
            match = matchLayer(layer, request, path);
        } catch (thrown) {
            error = thrown;
        }
        if (match !== null) {
            request.params = match.params;
            const outcome = await runLayer(layer, request, response, match.path, error);
            if (!outcome.passed) {
                return outcome;
            }
            error = outcome.error;
        }
    }
    return { passed: true, error };
}

function readQuery(searchParams) {
    const query = Object.create(null);
    for (const name of new Set(searchParams.keys())) {
        const values = searchParams.getAll(name);
        query[name] = values.length === 1 ? values[0] : values;
    }
    return query;
}

function createResponse() {
    return {
        statusCode: 200,
        headersSent: false,
        text: "",
        isJson: false,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(value) {
            this.isJson = true;
            return this.end(JSON.stringify(value));
        },
        end(text = "") {
            this.text = text;
            this.headersSent = true;
            return this;
        },
    };
}

function createRouter() {
    const layers = [];
    const router = {
        layers,
        use(...args) {
            const [path, handler] = args.length === 1 ? ["/", args[0]] : args;
            layers.push({ path, handler });
            return router;
        },
    };
    for (const method of ["get", "post", "put", "patch", "delete"]) {
        router[method] = (path, handler) => {
            layers.push({ method: method.toUpperCase(), path, handler });
            return router;
        };
    }
    return router;
}

export default function express() {
    const app = createRouter();
    app.disable = () => app;
    app.handle = async ({ method, path, text, isJson = true }) => {
        const url = new URL(path, "https://app.invalid");
        const request = { method, path: url.pathname, query: readQuery(url.searchParams), params: {}, text, isJson };
        const response = createResponse();
        const { passed, error } = await runLayers(app.layers, request, response, url.pathname);
        if (passed) {
            throw error ?? new Error(`No reply for ${method} ${path}`);
        }
        return { status: response.statusCode, text: response.text, isJson: response.isJson };
    };
    return app;
}

express.Router = createRouter;

express.json = () => (request, _response, next) => {
    if (request.text && request.isJson) {
        try {
            request.body = JSON.parse(request.text);
        } catch (error) {
            throw httpError(400, error.message, "entity.parse.failed");
        }
        if (request.body === null || typeof request.body !== "object") {
            throw httpError(400, "Only objects and lists are accepted", "entity.parse.failed");
        }
    }
    next();
};
