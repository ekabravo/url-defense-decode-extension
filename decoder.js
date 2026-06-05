(function attachUrlDefenseDecoder(globalScope) {
  "use strict";

  var ALLOWED_DESTINATION_PROTOCOLS = new Set([
    "http:",
    "https:",
    "mailto:",
    "ftp:",
    "tel:"
  ]);

  function isUrlDefenseHost(hostname) {
    var host = String(hostname || "").toLowerCase();

    return (
      host === "urldefense.com" ||
      host.endsWith(".urldefense.com") ||
      host === "urldefense.proofpoint.com" ||
      host.endsWith(".urldefense.proofpoint.com")
    );
  }

  function decodeByteEscapeSequence(sequence, marker) {
    var percentEncoded = sequence.split(marker).join("%");

    try {
      return decodeURIComponent(percentEncoded);
    } catch (error) {
      return sequence.replace(new RegExp("\\" + marker + "([0-9A-Fa-f]{2})", "g"), function replaceByte(_, hex) {
        return String.fromCharCode(parseInt(hex, 16));
      });
    }
  }

  function decodeProofpointV3Payload(payload) {
    return payload.replace(/(?:\*[0-9A-Fa-f]{2})+/g, function replaceStarEscapes(sequence) {
      return decodeByteEscapeSequence(sequence, "*");
    });
  }

  function decodeProofpointQueryPayload(payload) {
    if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(payload)) {
      return payload;
    }

    return payload
      .replace(/_/g, "/")
      .replace(/(?:-[0-9A-Fa-f]{2})+/g, function replaceDashEscapes(sequence) {
        return decodeByteEscapeSequence(sequence, "-");
      });
  }

  function normalizeDestination(destination) {
    var trimmed = String(destination || "").trim();
    var parsed;

    if (!trimmed) {
      return null;
    }

    try {
      parsed = new URL(trimmed);
    } catch (error) {
      return null;
    }

    if (!ALLOWED_DESTINATION_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return null;
    }

    return trimmed;
  }

  function decodeUrlDefenseHref(href) {
    var wrapperUrl;
    var v3Match;
    var queryPayload;
    var decoded;

    try {
      wrapperUrl = new URL(href);
    } catch (error) {
      return null;
    }

    if (!isUrlDefenseHost(wrapperUrl.hostname)) {
      return null;
    }

    v3Match = String(href).match(/^https?:\/\/[^/?#]+\/v3\/__(.+?)__(?:;|$)/i);

    if (v3Match) {
      decoded = decodeProofpointV3Payload(v3Match[1]);
      return normalizeDestination(decoded);
    }

    queryPayload = wrapperUrl.searchParams.get("u") || wrapperUrl.searchParams.get("url");

    if (queryPayload) {
      decoded = decodeProofpointQueryPayload(queryPayload);
      return normalizeDestination(decoded);
    }

    return null;
  }

  var api = {
    decodeUrlDefenseHref: decodeUrlDefenseHref,
    isUrlDefenseHost: isUrlDefenseHost
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    globalScope.UrlDefenseDecodeExtension = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
