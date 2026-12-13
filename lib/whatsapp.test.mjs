import test from "node:test";
import assert from "node:assert/strict";
import { cleanWhatsapp } from "./whatsapp.ts";

test("cleanWhatsapp", () => {
  assert.equal(cleanWhatsapp("60123456789"), "60123456789");
  assert.equal(cleanWhatsapp("+60 12-345 6789"), "60123456789");
  assert.equal(cleanWhatsapp("012-345 6789"), "60123456789"); // local format
  assert.equal(cleanWhatsapp("(65) 9123 4567"), "6591234567"); // other country code kept
  assert.equal(cleanWhatsapp("12345"), null); // too short
  assert.equal(cleanWhatsapp("60abc123456"), null); // letters
  assert.equal(cleanWhatsapp(""), null);
});
