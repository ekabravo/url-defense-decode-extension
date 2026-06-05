const assert = require("node:assert/strict");

const { decodeUrlDefenseHref, isUrlDefenseHost } = require("../decoder.js");

assert.equal(isUrlDefenseHost("urldefense.com"), true);
assert.equal(isUrlDefenseHost("urldefense.proofpoint.com"), true);
assert.equal(isUrlDefenseHost("example.com"), false);

assert.equal(
  decodeUrlDefenseHref("https://urldefense.com/v3/__https://example.com__;!!token!signature"),
  "https://example.com"
);

assert.equal(
  decodeUrlDefenseHref("https://urldefense.com/v3/__https://example.com/path*3Fq*3Done*26x*3Dtwo__;!!token!signature"),
  "https://example.com/path?q=one&x=two"
);

assert.equal(
  decodeUrlDefenseHref("https://urldefense.proofpoint.com/v2/url?u=https-3A__example.com_path-3Fq-3Done-26x-3Dtwo&d=abc"),
  "https://example.com/path?q=one&x=two"
);

assert.equal(
  decodeUrlDefenseHref("https://urldefense.proofpoint.com/v1/url?u=https%3A%2F%2Fexample.com%2Fhas_under_score&k=abc"),
  "https://example.com/has_under_score"
);

assert.equal(
  decodeUrlDefenseHref("https://example.com/v3/__https://target.example__;!!token!signature"),
  null
);

assert.equal(
  decodeUrlDefenseHref("https://urldefense.com/v3/__javascript*3Aalert(1)__;!!token!signature"),
  null
);

console.log("decoder tests passed");
