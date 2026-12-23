export default async function addSamples({ send, day }) {
    const suppliers = [];
    for (const [name, email, phone] of [
        ["Green Valley Foods", "orders@greenvalley.example", "555 0110"],
        ["Northside Paper Co", "sales@northside.example", "555 0111"],
        ["Bright Home Supplies", null, "555 0112"],
    ]) {
        suppliers.push(await send("POST", "/suppliers", { name, email, phone }));
    }

    const products = [];
    for (const [name, sku, priceCents, reorderLevel, onHand] of [
        ["Basmati rice 1 kg", "RICE-01", 349, 20, 64],
        ["Olive oil 500 ml", "OIL-05", 799, 10, 8],
        ["Ground coffee 250 g", "COF-25", 599, 12, 30],
        ["Notebook A5", "NOTE-A5", 250, 25, 12],
        ["Ballpoint pens, 10 pack", "PEN-10", 425, 15, 40],
        ["Dish soap", "SOAP-01", 199, 10, 26],
    ]) {
        const product = await send("POST", "/products", { name, sku, priceCents, reorderLevel });
        await send("POST", `/products/${product.id}/movements`, { type: "in", quantity: onHand, note: "Opening stock" });
        products.push(product);
    }
    const [rice, oil, coffee, notebook, pens, soap] = products;

    const order = (supplier, lines) => send("POST", "/purchase-orders", {
        supplierId: supplier.id,
        lines: lines.map(([product, quantity, costCents]) => ({ productId: product.id, quantity, costCents })),
    });
    const received = await order(suppliers[0], [[rice, 20, 210], [coffee, 12, 380]]);
    await send("POST", `/purchase-orders/${received.id}/send`);
    await send("POST", `/purchase-orders/${received.id}/receive`);
    const sent = await order(suppliers[1], [[notebook, 50, 120], [pens, 20, 230]]);
    await send("POST", `/purchase-orders/${sent.id}/send`);
    await order(suppliers[0], [[oil, 24, 510]]);

    for (const [offset, lines] of [
        [-6, [[rice, 3], [oil, 1]]],
        [-4, [[coffee, 2], [notebook, 4]]],
        [-2, [[pens, 5]]],
        [-1, [[soap, 3], [rice, 2]]],
        [0, [[coffee, 1], [pens, 1], [notebook, 2]]],
    ]) {
        await send("POST", "/sales", {
            soldOn: day(offset),
            lines: lines.map(([product, quantity]) => ({ productId: product.id, quantity })),
        });
    }

    for (const [name, phone, email, note] of [
        ["Asha Rao", "555 0140", "asha@example.com", "Prefers delivery after 5 pm"],
        ["Tom Becker", "555 0141", null, null],
        ["Lina Haddad", "555 0142", "lina@example.com", "Buys coffee every two weeks"],
    ]) {
        const customer = await send("POST", "/customers", { name, phone, email });
        if (note) {
            await send("POST", `/customers/${customer.id}/notes`, { date: day(-3), text: note });
        }
    }

    await send("POST", "/discounts", { code: "WELCOME10", kind: "percent", value: 10 });
    await send("POST", "/discounts", { code: "SAVE5", kind: "amount", value: 500, startsOn: day(-7), endsOn: day(21) });

    for (const [offset, category, amountCents, note] of [
        [-20, "rent", 120000, "Shop rent"],
        [-6, "supplies", 4350, "Paper bags and labels"],
        [-3, "marketing", 8000, "Flyers"],
        [0, "wages", 64000, "Weekend help"],
    ]) {
        await send("POST", "/expenses", { spentOn: day(offset), category, amountCents, note });
    }
}
