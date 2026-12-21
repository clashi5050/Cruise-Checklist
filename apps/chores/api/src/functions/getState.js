const { app } = require("@azure/functions");
const { getTableClient } = require("../lib/tableClient");
const { resolveList } = require("../lib/store");

app.http("getState", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "state",
  handler: async (request, context) => {
    const list = resolveList(request);
    if (!list) return { status: 401, jsonBody: { error: "Invalid or missing PIN or family code." } };
    try {
      const e = await getTableClient().getEntity(list.pk, list.rk);
      return { status: 200, jsonBody: { state: JSON.parse(e.stateJson), version: e.etag } };
    } catch (err) {
      if (err.statusCode === 404) {
        // Original list may be empty on first use; an unknown family code is rejected.
        return list.legacy
          ? { status: 200, jsonBody: { state: null, version: null } }
          : { status: 404, jsonBody: { error: "Family list not found." } };
      }
      context.error("getState failed", err);
      return { status: 500, jsonBody: { error: "Could not read state." } };
    }
  },
});
