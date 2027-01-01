/* lilimind.com: the site's only script (2026-11-28). Our own code, no third parties, no cookies,
   no storage, no tracking. Every page works without it; it only adds:
     1. the phone menu closes on Escape, on a tap outside it, or after choosing a link
     2. the partner leaderboard, read from the partner service's public JSON (nicknames and counts only)
     3. "Copy" buttons on the caption templates of the how-to page */
(function () {
  "use strict";
  var zh = /^zh/i.test(document.documentElement.lang || "");

  // 1. phone menu
  var menus = document.querySelectorAll("details.menu");
  function closeMenus(except) {
    for (var i = 0; i < menus.length; i++) if (menus[i] !== except) menus[i].removeAttribute("open");
  }
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeMenus(null);
  });
  document.addEventListener("click", function (ev) {
    for (var i = 0; i < menus.length; i++) {
      var m = menus[i];
      if (!m.hasAttribute("open")) continue;
      if (!m.contains(ev.target)) m.removeAttribute("open");
      else if (ev.target.closest && ev.target.closest(".menu-panel a")) m.removeAttribute("open");
    }
  });
  if (window.matchMedia) {
    var wide = window.matchMedia("(min-width: 46rem)");
    var onWide = function () { if (wide.matches) closeMenus(null); };
    if (wide.addEventListener) wide.addEventListener("change", onWide);
  }

  // 2. leaderboard
  function cell(cls, text) {
    var s = document.createElement("span");
    s.className = cls;
    s.textContent = text;
    return s;
  }
  function fmt(n) {
    var x = Number(n);
    if (!isFinite(x)) return "0";
    try { return x.toLocaleString(zh ? "zh-CN" : "en-GB"); } catch (e) { return String(x); }
  }
  function loadBoard(board) {
    var src = board.getAttribute("data-src");
    var list = board.querySelector(".board-list");
    if (!src || !list || !window.fetch) return;
    board.setAttribute("data-state", "loading");
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 8000);
    fetch(src, { method: "GET", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      })
      .then(function (data) {
        clearTimeout(timer);
        var rows = data && Array.isArray(data.rows) ? data.rows.slice(0, Number(board.getAttribute("data-limit")) || 10) : null;
        if (!rows) throw new Error("bad data");
        if (!rows.length) { board.setAttribute("data-state", "empty"); return; }
        while (list.firstChild) list.removeChild(list.firstChild);
        rows.forEach(function (row, i) {
          var li = document.createElement("li");
          li.className = "board-row";
          li.appendChild(cell("rank", String(row.rank || i + 1)));
          li.appendChild(cell("nick", String(row.nickname || "")));
          li.appendChild(cell("comments", fmt(row.comments)));
          li.appendChild(cell("earned", "¥" + String(row.earned_cny || "0")));
          list.appendChild(li);
        });
        board.setAttribute("data-state", "rows");
      })
      .catch(function () {
        clearTimeout(timer);
        board.setAttribute("data-state", "error");
      });
  }
  var boards = document.querySelectorAll(".board[data-src]");
  for (var b = 0; b < boards.length; b++) loadBoard(boards[b]);

  // 3. copy buttons on templates
  var boxes = document.querySelectorAll(".tpl-box");
  for (var t = 0; t < boxes.length; t++) {
    (function (box) {
      var pre = box.querySelector(".tpl");
      var label = box.querySelector(".tpl-label");
      if (!pre || !label || !navigator.clipboard) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = zh ? "复制" : "Copy";
      btn.addEventListener("click", function () {
        navigator.clipboard.writeText(pre.textContent).then(function () {
          btn.textContent = zh ? "已复制" : "Copied";
          btn.classList.add("done");
          setTimeout(function () {
            btn.textContent = zh ? "复制" : "Copy";
            btn.classList.remove("done");
          }, 1800);
        });
      });
      label.appendChild(btn);
    })(boxes[t]);
  }
})();
