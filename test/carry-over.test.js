import assert from "node:assert/strict";
import test from "node:test";
import { carryOver } from "../src/carry-over.js";
import { DatabaseSync } from "../src/node-sqlite.js";

function open(t, tables) {
    const db = new DatabaseSync();
    t.after(() => db.close());
    db.exec(`PRAGMA foreign_keys = ON; ${tables}`);
    return db;
}

const oldTables = `
    CREATE TABLE notes (id INTEGER PRIMARY KEY, personId INTEGER NOT NULL REFERENCES people(id), text TEXT);
    CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT NOT NULL, fax TEXT);
`;

test("keeps rows, ids and links when a table gains and loses a column", (t) => {
    const from = open(t, oldTables);
    from.exec("INSERT INTO people VALUES (7, 'Ann', '1'); INSERT INTO notes VALUES (3, 7, 'Hello')");
    const to = open(t, `
        CREATE TABLE notes (id INTEGER PRIMARY KEY, personId INTEGER NOT NULL REFERENCES people(id), text TEXT);
        CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1);
        CREATE TABLE teams (id INTEGER PRIMARY KEY);
    `);
    carryOver(from, to);

    assert.deepEqual({ ...to.prepare("SELECT * FROM people").get() }, { id: 7, name: "Ann", active: 1 });
    assert.deepEqual({ ...to.prepare("SELECT * FROM notes").get() }, { id: 3, personId: 7, text: "Hello" });
    assert.throws(() => to.exec("INSERT INTO notes VALUES (4, 99, 'x')"), /FOREIGN KEY/);
});

test("fails when a new column needs a value that old rows don't have", (t) => {
    const from = open(t, oldTables);
    from.exec("INSERT INTO people VALUES (7, 'Ann', '1')");
    const to = open(t, "CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL)");

    assert.throws(() => carryOver(from, to), /NOT NULL/);
});
