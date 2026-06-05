(function rewriteUrlDefenseLinks() {
  "use strict";

  var decoder = globalThis.UrlDefenseDecodeExtension;
  var HREF_SELECTOR = "[href]";
  var pendingRewriteRoots = [];
  var pendingRewriteRootSet = new WeakSet();
  var rewriteScheduled = false;

  if (!decoder || typeof decoder.decodeUrlDefenseHref !== "function") {
    return;
  }

  function hasSingleTextChild(element) {
    return (
      element.tagName === "A" &&
      element.childNodes.length === 1 &&
      element.firstChild &&
      element.firstChild.nodeType === Node.TEXT_NODE
    );
  }

  function getHrefValue(element) {
    if (!element) {
      return "";
    }

    if (typeof element.href === "string") {
      return element.href;
    }

    if (element.href && typeof element.href.baseVal === "string") {
      return element.href.baseVal;
    }

    return "";
  }

  function getDecodedHref(element, includeStoredOriginal) {
    var originalAttribute;
    var originalHref;
    var storedOriginalHref;

    originalAttribute = element.getAttribute("href");
    originalHref = getHrefValue(element) || originalAttribute;
    storedOriginalHref = includeStoredOriginal ?
      element.getAttribute("data-url-defense-original-href") :
      null;

    return {
      decodedHref: decoder.decodeUrlDefenseHref(originalHref) ||
        decoder.decodeUrlDefenseHref(originalAttribute) ||
        decoder.decodeUrlDefenseHref(storedOriginalHref),
      originalAttribute: originalAttribute,
      originalHref: storedOriginalHref || originalHref
    };
  }

  function updateVisibleLinkText(element, originalHref, originalAttribute, decodedHref) {
    var text;

    if (!hasSingleTextChild(element)) {
      return;
    }

    text = element.textContent.trim();

    if (text === originalHref || text === originalAttribute) {
      element.textContent = decodedHref;
    }
  }

  function rewriteLink(element) {
    var decoded;

    if (!element || !element.matches || !element.matches(HREF_SELECTOR)) {
      return;
    }

    decoded = getDecodedHref(element, false);

    if (!decoded.decodedHref) {
      return;
    }

    updateVisibleLinkText(
      element,
      decoded.originalHref,
      decoded.originalAttribute,
      decoded.decodedHref
    );

    if (element.getAttribute("data-url-defense-original-href") !== decoded.originalHref) {
      element.setAttribute("data-url-defense-original-href", decoded.originalHref);
    }

    if (element.getAttribute("href") !== decoded.decodedHref) {
      element.setAttribute("href", decoded.decodedHref);
    }
  }

  function rewriteLinksInside(root) {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) {
      return;
    }

    if (root.matches && root.matches(HREF_SELECTOR)) {
      rewriteLink(root);
    }

    if (root.querySelectorAll) {
      root.querySelectorAll(HREF_SELECTOR).forEach(rewriteLink);
    }
  }

  function flushRewriteQueue() {
    var roots;

    rewriteScheduled = false;
    roots = pendingRewriteRoots.splice(0);

    roots.forEach(function rewriteRoot(root) {
      pendingRewriteRootSet.delete(root);
      rewriteLinksInside(root);
    });
  }

  function scheduleRewriteInside(root) {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) {
      return;
    }

    if (!pendingRewriteRootSet.has(root)) {
      pendingRewriteRootSet.add(root);
      pendingRewriteRoots.push(root);
    }

    if (!rewriteScheduled) {
      rewriteScheduled = true;
      setTimeout(flushRewriteQueue, 0);
    }
  }

  function observeLinkChanges() {
    var observer = new MutationObserver(function handleMutations(mutations) {
      mutations.forEach(function handleMutation(mutation) {
        if (mutation.type === "attributes") {
          scheduleRewriteInside(mutation.target);
          return;
        }

        mutation.addedNodes.forEach(scheduleRewriteInside);
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["href"],
      childList: true,
      subtree: true
    });
  }

  function findHrefElementFromClick(event) {
    var path;
    var i;
    var candidate;

    if (typeof event.composedPath === "function") {
      path = event.composedPath();

      for (i = 0; i < path.length; i += 1) {
        candidate = path[i];

        if (candidate && candidate.matches && candidate.matches(HREF_SELECTOR)) {
          return candidate;
        }
      }
    }

    if (event.target && event.target.closest) {
      return event.target.closest(HREF_SELECTOR);
    }

    return null;
  }

  function openDecodedHref(decodedHref) {
    var opened;
    var link;

    opened = window.open(decodedHref, "_blank");

    if (opened) {
      opened.opener = null;
      return;
    }

    link = document.createElement("a");
    link.href = decodedHref;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.style.display = "none";
    document.documentElement.appendChild(link);
    link.click();
    link.remove();
  }

  function shouldHandleClick(event) {
    if (event.type === "auxclick") {
      return event.button === 1;
    }

    return typeof event.button !== "number" || event.button === 0;
  }

  function handleClick(event) {
    var element;
    var decoded;

    if (!shouldHandleClick(event)) {
      return;
    }

    element = findHrefElementFromClick(event);

    if (!element) {
      return;
    }

    decoded = getDecodedHref(element, true);

    if (!decoded.decodedHref) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    rewriteLink(element);
    openDecodedHref(decoded.decodedHref);
  }

  function start() {
    window.addEventListener("click", handleClick, true);
    window.addEventListener("auxclick", handleClick, true);
    document.addEventListener("click", handleClick, true);
    document.addEventListener("auxclick", handleClick, true);

    if (document.documentElement) {
      scheduleRewriteInside(document.documentElement);
      observeLinkChanges();
      return;
    }

    document.addEventListener("DOMContentLoaded", function handleReady() {
      scheduleRewriteInside(document.documentElement);
      observeLinkChanges();
    }, { once: true });
  }

  start();
})();
