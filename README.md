# URL Defense Link Decoder

A small Chromium-compatible developer extension that aggressively rewrites Proofpoint URL Defense links on the current page to their original destination URLs.

Example:

```text
https://urldefense.com/v3/__https://example.com__;!!token!signature
```

becomes:

```text
https://example.com
```

## Install

1. Open `chrome://extensions` or `edge://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this directory: `/Users/ev/projects/personal/url-defense-decode-extension`.

The extension runs on all pages at `document_start`, rewrites every element with an `href` attribute when it can decode the destination, and watches for links inserted after the page loads.

It also intercepts `click` and `auxclick` events in the capture phase. If a clicked `href` points to a URL Defense wrapper, the extension blocks the page's click handling and opens the decoded destination in a new tab.
