const tickets = [
    ["Can't sign in after password reset", "Asha Rao", -13, "high", "The reset link works, but the new password is refused.", "solved", -11],
    ["Invoice shows the wrong address", "Tom Becker", -12, "normal", "We moved in October.", "solved", -9],
    ["Export to CSV is empty", "Lina Haddad", -10, "normal", "The file has headers and no rows.", "solved", -8],
    ["Add a second user to our plan", "Marcus Reid", -9, "low", null, "solved", -8],
    ["App is slow on Monday mornings", "Asha Rao", -8, "normal", "Pages take about 10 seconds.", "pending"],
    ["Charged twice this month", "Nora Lind", -6, "urgent", "Two card payments on the same day.", "solved", -5],
    ["Dark mode for the dashboard", "Tom Becker", -5, "low", "Would be easier on night shifts.", "open"],
    ["Email notifications stopped", "Lina Haddad", -4, "high", "Nothing has arrived since Friday.", "pending"],
    ["How do I archive a project?", "Omar Said", -3, "low", null, "open"],
    ["Error 500 when uploading a photo", "Marcus Reid", -2, "urgent", "Happens with every photo over 5 MB.", "open"],
    ["Change the account owner", "Nora Lind", -1, "normal", null, "open"],
    ["Report totals don't match", "Asha Rao", 0, "high", "The weekly total is lower than the sum of the days.", "open"],
];

export default async function addSamples({ send, day }) {
    const agents = [];
    for (const [name, email] of [
        ["Jonas Weber", "jonas@example.com"],
        ["Fatima Khan", "fatima@example.com"],
        ["Ellie Brooks", "ellie@example.com"],
    ]) {
        agents.push(await send("POST", "/agents", { name, email }));
    }
    const billing = await send("POST", "/teams", { name: "Billing" });
    const technical = await send("POST", "/teams", { name: "Technical" });
    await send("PUT", `/teams/${billing.id}/agents`, { agentIds: [agents[0].id] });
    await send("PUT", `/teams/${technical.id}/agents`, { agentIds: [agents[1].id, agents[2].id] });

    for (const [index, [subject, requester, opened, priority, description, status, solved]] of tickets.entries()) {
        const ticket = await send("POST", "/tickets", { subject, requester, openedOn: day(opened), priority, description });
        if (status === "solved") {
            await send("POST", `/tickets/${ticket.id}/status`, { status, date: day(solved) });
        } else if (status === "pending") {
            await send("POST", `/tickets/${ticket.id}/status`, { status });
        }
        if (index < 9) {
            await send("PUT", `/tickets/${ticket.id}/assignment`, { agentId: agents[index % agents.length].id });
        }
    }

    for (const [title, text] of [
        ["Ask for a screenshot", "Thanks for writing in. Could you send a screenshot of what you see?"],
        ["Refund on its way", "Your refund is on its way and should arrive within 5 working days."],
    ]) {
        await send("POST", "/saved-replies", { title, text });
    }

    for (const [title, body] of [
        ["Reset your password", "Choose Forgot password on the sign-in page and follow the link in the email."],
        ["Export your data", "Open Reports, choose the dates and press Export. The file opens in any spreadsheet app."],
    ]) {
        const article = await send("POST", "/articles", { title, body });
        await send("PATCH", `/articles/${article.id}`, { status: "published" });
    }

    await send("POST", "/incidents", { title: "Photo uploads fail", impact: "major", startedOn: day(-2), startedAt: "08:40" });
}
