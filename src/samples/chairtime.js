export default async function addSamples({ send, day }) {
    const staff = [];
    for (const [name, title, start, end] of [
        ["Maya Lopez", "Senior stylist", "09:00", "17:00"],
        ["Daniel Kim", "Barber", "10:00", "18:00"],
        ["Priya Nair", "Colour specialist", "11:00", "19:00"],
    ]) {
        const member = await send("POST", "/staff", { name, title });
        const hours = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, start, end }));
        await send("PUT", `/staff/${member.id}/hours`, { hours });
        staff.push(member);
    }
    const [maya, daniel, priya] = staff;
    await send("POST", `/staff/${daniel.id}/days-off`, { date: day(3) });

    const services = [];
    for (const [name, minutes, priceCents] of [
        ["Haircut", 45, 3500],
        ["Beard trim", 20, 1500],
        ["Full colour", 120, 9500],
        ["Blow dry", 30, 2500],
    ]) {
        services.push(await send("POST", "/services", { name, minutes, priceCents }));
    }
    const [haircut, beard, colour, blowDry] = services;

    const clients = [];
    for (const [name, phone, email] of [
        ["Asha Rao", "555 0140", "asha@example.com"],
        ["Tom Becker", "555 0141", null],
        ["Lina Haddad", "555 0142", "lina@example.com"],
        ["Marcus Reid", "555 0143", "marcus@example.com"],
    ]) {
        clients.push(await send("POST", "/clients", { name, phone, email }));
    }
    const [asha, tom, lina, marcus] = clients;
    await send("POST", `/clients/${asha.id}/notes`, { date: day(-10), text: "Allergic to ammonia, use the gentle colour" });
    await send("POST", `/clients/${tom.id}/notes`, { date: day(-4), text: "Likes it short at the sides" });

    const book = (client, member, service, offset, start) => send("POST", "/bookings", {
        clientId: client.id, staffId: member.id, serviceId: service.id, date: day(offset), start,
    });
    const paid = await book(tom, daniel, beard, -1, "10:30");
    await send("POST", `/bookings/${paid.id}/payment`, { method: "card", tipCents: 300 });
    await book(asha, priya, colour, 0, "11:00");
    const paidToday = await book(tom, daniel, haircut, 0, "10:00");
    await send("POST", `/bookings/${paidToday.id}/payment`, { method: "cash", tipCents: 500 });
    await book(lina, maya, blowDry, 0, "09:30");
    const cancelled = await book(marcus, maya, haircut, 0, "14:00");
    await send("POST", `/bookings/${cancelled.id}/cancel`);
    await book(marcus, daniel, haircut, 1, "12:00");
    await book(lina, maya, haircut, 1, "15:15");

    for (const [name, phone, wants, offset] of [
        ["Nora Lind", "555 0150", "Full colour on a weekday morning", -2],
        ["Omar Said", "555 0151", "Haircut with Daniel, any evening", -1],
    ]) {
        await send("POST", "/waiting-list", { name, phone, wants, askedOn: day(offset) });
    }
}
