const { app } = require("@azure/functions");
const { getTableClient } = require("../lib/tableClient");
const { resolveList } = require("../lib/store");

app.http("saveState", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "state",
  handler: async (request, context) => {
    const list = resolveList(request);
    if (!list) return { status: 401, jsonBody: { error: "Invalid or missing PIN or family code." } };
    let body;
    try { body = await request.json(); } catch { return { status: 400, jsonBody: { error: "Body must be JSON." } }; }
    if (!body || typeof body.state !== "object" || body.state === null) {
      return { status: 400, jsonBody: { error: '"state" is required.' } };
    }
    const client = getTableClient();
    const entity = { partitionKey: list.pk, rowKey: list.rk, stateJson: JSON.stringify(body.state) };
    try {
      if (body.version) {
        await client.updateEntity(entity, "Replace", { etag: body.version });
      } else if (list.legacy) {
        await client.upsertEntity(entity, "Replace");
      } else {
        await client.updateEntity(entity, "Replace"); // family lists are never created by a save
      }
    } catch (err) {
      if (err.statusCode === 404) {
        if (list.legacy) await client.upsertEntity(entity, "Replace");
        else return { status: 404, jsonBody: { error: "Family list not found." } };
      } else if (err.statusCode === 412 || err.statusCode === 409) {
        try {
          const cur = await client.getEntity(list.pk, list.rk);
          return { status: 409, jsonBody: { state: JSON.parse(cur.stateJson), version: cur.etag } };
        } catch (inner) { context.error("conflict re-read failed", inner); }
        return { status: 409, jsonBody: { error: "Conflict; refetch and retry." } };
      } else {
        context.error("saveState failed", err);
        return { status: 500, jsonBody: { error: "Could not save state." } };
      }
    }
    const saved = await client.getEntity(list.pk, list.rk);
    return { status: 200, jsonBody: { state: JSON.parse(saved.stateJson), version: saved.etag } };
  },
});
