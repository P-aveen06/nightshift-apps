function columnsOf(db, table) {
    return db.prepare("SELECT name FROM pragma_table_info(?)").all(table).map((column) => column.name);
}

function tablesOf(db) {
    return db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map((table) => table.name);
}

// Copies the rows of an older version's database into an empty one whose tables may have more or fewer columns.
export function carryOver(from, to) {
    const oldTables = tablesOf(from);
    to.exec("PRAGMA foreign_keys = OFF");
    for (const table of tablesOf(to).filter((name) => oldTables.includes(name))) {
        const newColumns = columnsOf(to, table);
        const columns = columnsOf(from, table).filter((column) => newColumns.includes(column));
        const names = columns.map((column) => `"${column}"`).join(", ");
        const places = columns.map(() => "?").join(", ");
        const insert = to.prepare(`INSERT INTO "${table}" (${names}) VALUES (${places})`);
        for (const row of from.prepare(`SELECT ${names} FROM "${table}"`).all()) {
            insert.run(...columns.map((column) => row[column]));
        }
    }
    to.exec("PRAGMA foreign_keys = ON");
}
