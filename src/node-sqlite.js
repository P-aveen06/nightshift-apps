// The part of node:sqlite that the apps' server code uses, on top of SQLite's official WebAssembly build.
import sqlite3InitModule from "@sqlite.org/sqlite-wasm";

const sqlite3 = await sqlite3InitModule();
const { capi, oo1, wasm } = sqlite3;

function toNodeError(error) {
    if (error instanceof sqlite3.SQLite3Error) {
        return Object.assign(new Error(error.message), { code: "ERR_SQLITE_ERROR", errcode: error.resultCode });
    }
    return error;
}

function checkValue(value, index) {
    const allowed = value === null || ["number", "bigint", "string"].includes(typeof value) || ArrayBuffer.isView(value);
    if (!allowed) {
        const message = `Provided value cannot be bound to SQLite parameter ${index + 1}.`;
        throw Object.assign(new TypeError(message), { code: "ERR_INVALID_ARG_TYPE" });
    }
}

export class DatabaseSync {
    #db = new oo1.DB(":memory:");

    exec(sql) {
        try {
            this.#db.exec(sql);
        } catch (error) {
            throw toNodeError(error);
        }
    }

    prepare(sql) {
        this.#withStatement(sql, [], () => {});
        return {
            all: (...values) => this.#withStatement(sql, values, (statement) => {
                const rows = [];
                while (statement.step()) {
                    rows.push(statement.get({}));
                }
                return rows;
            }),
            get: (...values) => this.#withStatement(sql, values, (statement) =>
                (statement.step() ? statement.get({}) : undefined)),
            run: (...values) => this.#withStatement(sql, values, (statement) => {
                while (statement.step());
                return {
                    changes: this.#db.changes(),
                    lastInsertRowid: Number(capi.sqlite3_last_insert_rowid(this.#db.pointer)),
                };
            }),
        };
    }

    totalChanges() {
        return this.#db.changes(true);
    }

    toBytes() {
        return capi.sqlite3_js_db_export(this.#db.pointer);
    }

    // Replaces everything in the database with a copy that toBytes made.
    loadBytes(bytes) {
        const pointer = wasm.allocFromTypedArray(bytes);
        const flags = capi.SQLITE_DESERIALIZE_FREEONCLOSE | capi.SQLITE_DESERIALIZE_RESIZEABLE;
        this.#db.checkRc(capi.sqlite3_deserialize(this.#db.pointer, "main", pointer, bytes.length, bytes.length, flags));
    }

    close() {
        this.#db.close();
    }

    #withStatement(sql, values, use) {
        values.forEach(checkValue);
        let statement;
        try {
            statement = this.#db.prepare(sql);
            if (values.length > 0) {
                statement.bind(values);
            }
            return use(statement);
        } catch (error) {
            throw toNodeError(error);
        } finally {
            statement?.finalize();
        }
    }
}
