/* A tap outside an action popover dismisses it; it never activates what is behind it. */
(() => {
  const selector = "details.gy-compact-menu[open],details.gy-detail-menu[open],details.gy-group-replace-menu[open]";
  let pending = null, swallowed = null;
  const contains = (element, event) => event.composedPath().includes(element);
  function activeMenu() {
    const modal = [...document.querySelectorAll("dialog[open]")].at(-1);
    return [...document.querySelectorAll(selector)].filter(menu =>
      menu.getClientRects().length > 0 && (!modal || modal.contains(menu))
    ).at(-1) || null;
  }
  function consume(event) {
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  }
  function close(menu) {
    if (menu?.open) menu.open = false;
  }
  const opts = {capture: true, passive: false};

  // Block pointer activation/focus before the app sees it, then close only on
  // a tap (not a scrolling gesture). The matching generated click is consumed.
  window.addEventListener("pointerdown", event => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    pending = null;
    swallowed = null;
    const menu = activeMenu();
    if (!menu || contains(menu, event)) return;
    pending = {menu, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false};
    consume(event);
  }, opts);
  window.addEventListener("pointermove", event => {
    if (pending?.id === event.pointerId &&
        Math.hypot(event.clientX - pending.x, event.clientY - pending.y) > 12) pending.moved = true;
  }, {capture: true, passive: true});
  window.addEventListener("pointercancel", event => {
    if (pending?.id === event.pointerId) pending = null;
  }, true);
  window.addEventListener("pointerup", event => {
    if (pending?.id !== event.pointerId) return;
    const current = pending;
    pending = null;
    swallowed = {x: event.clientX, y: event.clientY, until: performance.now() + 750};
    if (!current.moved &&
        Math.hypot(event.clientX - current.x, event.clientY - current.y) <= 12 &&
        !contains(current.menu, event)) close(current.menu);
    consume(event);
  }, opts);

  // Covers compatibility clicks, keyboard activation, and browsers with
  // nonstandard pointer-event delivery. A new pointerdown clears the latch,
  // so a deliberate second tap can immediately activate the background.
  window.addEventListener("click", event => {
    if (swallowed && performance.now() <= swallowed.until &&
        Math.hypot(event.clientX - swallowed.x, event.clientY - swallowed.y) <= 24) {
      swallowed = null;
      consume(event);
      return;
    }
    swallowed = null;
    const menu = activeMenu();
    if (!menu || contains(menu, event)) return;
    close(menu);
    consume(event);
  }, opts);

  window.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const menu = activeMenu();
    if (!menu) return;
    close(menu);
    menu.querySelector(":scope > summary")?.focus({preventScroll: true});
    consume(event);
  }, true);

  // A menu action can open a real modal. Close the popover behind that modal,
  // so closing its settings sheet does not expose a stale open menu.
  new MutationObserver(records => {
    for (const {target} of records) {
      if (!(target instanceof HTMLDialogElement) || !target.open) continue;
      for (const menu of document.querySelectorAll(selector)) {
        if (!menu.contains(target) && !target.contains(menu)) close(menu);
      }
    }
  }).observe(document.documentElement, {subtree: true, attributes: true, attributeFilter: ["open"]});
})();
