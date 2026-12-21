const { app } = require("@azure/functions");
const crypto = require("crypto");
const { getTableClient } = require("../lib/tableClient");
const { newCode } = require("../lib/store");

app.http("createFamily", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "family",
  handler: async (request, context) => {
    try {
      const code = newCode();
      await getTableClient().createEntity({
        partitionKey: "family",
        rowKey: crypto.createHash("sha256").update(code).digest("hex"),
        stateJson: JSON.stringify({ items: {} }),
      });
      return { status: 201, jsonBody: { code } };
    } catch (err) {
      context.error("createFamily failed", err);
      return { status: 500, jsonBody: { error: "Could not create list." } };
    }
  },
});
