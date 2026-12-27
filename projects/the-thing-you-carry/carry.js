/* the thing you carry
   one pocket, kept in localStorage, shared by every room in the house.

   the whole store is one object under one key:
     held   - things in your pocket right now
     spent  - things used, and where they were used (the ledger)
     flags  - the changes a room remembers ("lamp-lit", "drawer-open")

   a page promises only three things to this file:
     window.useInventoryItem(item)  -> contract stated below
     window.onCarryChange()         -> redraw yourself from Carry.flag()
   and marks its pickups with data-carry-id / -name / -note. */

(function () {
  "use strict";

  var KEY = "lulu-carry-v1";

  function blank() {
    return { held: [], spent: [], flags: {} };
  }

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!data || typeof data !== "object") return blank();
      return {
        held: Array.isArray(data.held) ? data.held : [],
        spent: Array.isArray(data.spent) ? data.spent : [],
        flags: data.flags && typeof data.flags === "object" ? data.flags : {}
      };
    } catch (err) {
      return blank();
    }
  }

  var store = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(store));
    } catch (err) {
      /* private mode, or the quota is gone: the pocket still works for this page */
    }
  }

  function isHeld(id) {
    for (var i = 0; i < store.held.length; i++) if (store.held[i].id === id) return true;
    return false;
  }

  function wasSpent(id) {
    for (var i = 0; i < store.spent.length; i++) if (store.spent[i].id === id) return true;
    return false;
  }

  /* ever had = held or already spent: a pickup you used is gone for good */
  function ever(id) {
    return isHeld(id) || wasSpent(id);
  }

  function flag(name) {
    return store.flags[name] === true;
  }

  function setFlag(name) {
    store.flags[name] = true;
    save();
    paint();
    announceChange();
  }

  function take(item) {
    if (!item || !item.id || ever(item.id)) return false;
    store.held.push(item);
    save();
    paint();
    announceChange();
    return true;
  }

  /* send it out of the pocket and into the ledger */
  function spend(id, line) {
    var i, item = null;
    for (i = 0; i < store.held.length; i++) {
      if (store.held[i].id === id) { item = store.held.splice(i, 1)[0]; break; }
    }
    if (!item) return false;
    store.spent.push({
      id: item.id,
      name: item.name,
      line: line || "spent",
      when: new Date().toISOString()
    });
    save();
    paint();
    announceChange();
    return true;
  }

  function reset() {
    try {
      localStorage.removeItem(KEY);
    } catch (err) {}
    store = blank();
    paint();
    announceChange();
  }

  function announceChange() {
    if (typeof window.onCarryChange === "function") {
      try { window.onCarryChange(); } catch (err) { if (window.console) console.error(err); }
    }
  }

  /* ---------- the pocket itself ---------- */

  var tab, panel, heldList, spentList, sayLine, emptyLine;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function buildPocket() {
    if (document.querySelector(".pocket-tab")) { return; }

    tab = el("button", "pocket-tab");
    tab.type = "button";
    tab.setAttribute("popovertarget", "pocket");
    tab.setAttribute("aria-label", "open your pocket");
    tab.innerHTML = '<span class="pocket-word">pocket</span> <span class="pocket-count">0</span>';

    panel = el("div", "pocket");
    panel.id = "pocket";
    panel.setAttribute("popover", "");

    panel.appendChild(el("h2", "pocket-title", "what you carry"));

    emptyLine = el("p", "pocket-empty", "Empty. Whatever you find in a room, take it and it will be in here on every other page of this house.");
    panel.appendChild(emptyLine);

    heldList = el("ul", "pocket-held");
    panel.appendChild(heldList);

    sayLine = el("p", "pocket-say");
    sayLine.setAttribute("role", "status");
    sayLine.setAttribute("aria-live", "polite");
    panel.appendChild(sayLine);

    var spentWrap = el("div", "pocket-ledger");
    spentWrap.appendChild(el("h3", "pocket-sub", "spent"));
    spentList = el("ul", "pocket-spent");
    spentWrap.appendChild(spentList);
    panel.appendChild(spentWrap);

    var clear = el("button", "pocket-reset", "empty it and leave the house as you found it");
    clear.type = "button";
    clear.addEventListener("click", function () {
      reset();
      sayLine.textContent = "The house forgets you. The key is back in the saucer.";
      setTimeout(function () { if (panel && panel.hidePopover) { try { panel.hidePopover(); } catch (e) {} } }, 1600);
    });
    panel.appendChild(clear);

    document.body.appendChild(tab);
    document.body.appendChild(panel);

    tab.addEventListener("click", function () {
      sayLine.textContent = "";
    });
  }

  function when(iso) {
    try {
      var d = new Date(iso);
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      return d.getDate() + " " + d.toLocaleString(undefined, { month: "short" }) + ", " + hh + ":" + mm;
    } catch (err) {
      return "";
    }
  }

  function say(text) {
    if (sayLine) sayLine.textContent = text;
  }

  function paintPocket() {
    if (!heldList) return;

    tab.querySelector(".pocket-count").textContent = String(store.held.length);

    heldList.innerHTML = "";
    emptyLine.hidden = store.held.length > 0;

    store.held.forEach(function (item) {
      var li = el("li", "pocket-item");
      var btn = el("button", "pocket-use");
      btn.type = "button";
      btn.appendChild(el("span", "pocket-name", item.name || item.id));
      if (item.note) btn.appendChild(el("span", "pocket-note", item.note));
      btn.addEventListener("click", function () {
        if (typeof window.useInventoryItem !== "function") {
          say("Nothing in this room wants that.");
          return;
        }
        var used = false;
        try { used = window.useInventoryItem(item); } catch (err) { if (window.console) console.error(err); }
        if (!used) {
          say("This room has no use for " + (item.name || "that") + ".");
        } else {
          say("");
        }
      });
      li.appendChild(btn);
      heldList.appendChild(li);
    });

    spentList.innerHTML = "";
    if (store.spent.length === 0) {
      spentList.appendChild(el("li", "pocket-row pocket-none", "nothing yet"));
    } else {
      store.spent.forEach(function (row) {
        var li = el("li", "pocket-row");
        li.appendChild(el("span", "pocket-row-name", row.name || row.id));
        li.appendChild(el("span", "pocket-row-line", " - " + row.line + ", " + when(row.when)));
        spentList.appendChild(li);
      });
    }
  }

  /* the pickups sitting in a room */
  function paintCollectibles() {
    var nodes = document.querySelectorAll("[data-carry-id]");
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.getAttribute("data-carry-done") === "1") continue;
      if (node.classList.contains("taking")) continue;
      if (ever(node.getAttribute("data-carry-id"))) {
        node.hidden = true;
        node.setAttribute("data-carry-done", "1");
      }
    }
  }

  function paint() {
    paintCollectibles();
    paintPocket();
  }

  function wireCollectibles() {
    document.addEventListener("click", function (ev) {
      var node = ev.target.closest ? ev.target.closest("[data-carry-id]") : null;
      if (!node) return;
      var id = node.getAttribute("data-carry-id");
      if (ever(id)) return;
      var item = {
        id: id,
        name: node.getAttribute("data-carry-name") || id,
        note: node.getAttribute("data-carry-note") || ""
      };
      if (take(item)) {
        node.classList.add("taking");
        say("In your pocket: " + item.name + ".");
        setTimeout(function () { node.hidden = true; }, 420);
      }
    });
  }

  window.Carry = {
    has: isHeld,
    ever: ever,
    flag: flag,
    setFlag: setFlag,
    take: take,
    spend: spend,
    reset: reset,
    reprocess: function () { paint(); }
  };

  function start() {
    buildPocket();
    wireCollectibles();
    paint();
    announceChange();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
