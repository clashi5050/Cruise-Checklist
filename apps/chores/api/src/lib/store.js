const crypto = require("crypto");
const { checkPin } = require("./auth");

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"; // no look-alike characters
function newCode() {
  let c = "";
  for (let i = 0; i < 12; i++) c += ALPHABET[crypto.randomInt(ALPHABET.length)]; // ~69 bits
  return c;
}

// Works out which saved list a request is for.
//  - x-household-pin  -> the original list (CJ and Candice)
//  - x-family-code    -> that family's own list (must already exist)
function resolveList(request) {
  if (request.headers.get("x-household-pin")) {
    return checkPin(request) ? { pk: "chorewars", rk: "packing", legacy: true } : null;
  }
  const code = request.headers.get("x-family-code");
  if (typeof code === "string" && /^[A-Za-z0-9]{12}$/.test(code)) {
    return { pk: "family", rk: crypto.createHash("sha256").update(code).digest("hex"), legacy: false };
  }
  return null;
}

module.exports = { newCode, resolveList };
