// C41 draft 3: one morning, one phone. Our own code, no library.
// Every moment is a function of the scroll, so it plays backwards too.
(function () {
  "use strict";
  if (!document.documentElement.classList.contains("move")) return;

  function $(id) { return document.getElementById(id); }
  var story = document.querySelector(".story");
  var stage = document.querySelector(".stage");
  var phone = $("phone"), ui = $("ui"), lock = $("lock"), shelves = $("shelves"), review = $("review"), done = $("done");
  var notesBox = $("notes"), sheet = $("sheet"), scrim = $("scrim"), tap = $("tap"), clock = $("clock");
  var dawn = $("dawn"), day = $("day"), fill = $("fill"), pct = $("pct"), lockTime = $("lockTime");
  var msgBin = $("msgBin"), msgFree = $("msgFree"), freeBtn = $("freeBtn");
  var stTimes = [$("stTime"), $("stTime2"), $("stTime3"), $("stTime4")];
  var gridTiles = Array.prototype.slice.call($("grid").children);

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function back(t) { var c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

  // Invented senders. Nothing here is a real person.
  var NOTES = [
    ["Family group", "Masi", "Good morning ☀", "#ffd27a"],
    ["School friends", "", "Photo", "#9ccfe7"],
    ["Bua", "", "सुप्रभात 🌸", "#f6a6c1"],
    ["Society group", "Secretary", "Photo", "#b9d79f"],
    ["Cousins", "", "Good morning! Have a blessed day", "#c9a8ef"],
    ["Mama ji", "", "Photo", "#ffd27a"],
    ["Office group", "", "Photo", "#9ccfe7"],
    ["Family group", "Chacha ji", "शुभ प्रभात", "#ffd27a"],
    ["Old colony friends", "", "Photo", "#f6a6c1"],
    ["Cousins", "", "Photo", "#c9a8ef"],
    ["Family group", "Nani", "Good morning beta", "#ffd27a"],
    ["Yoga group", "", "Photo", "#b9d79f"]
  ];
  var notes = NOTES.map(function (n, i) {
    var el = document.createElement("div");
    el.className = "note";
    var av = document.createElement("span");
    av.className = "av";
    av.style.background = n[3];
    av.textContent = n[0].charAt(0);
    var tx = document.createElement("span");
    var b = document.createElement("b");
    b.textContent = n[0];
    tx.appendChild(b);
    var line = document.createElement("span");
    if (n[1]) line.appendChild(document.createTextNode(n[1] + ": "));
    if (n[2] === "Photo") { var ph = document.createElement("i"); ph.className = "ph"; line.appendChild(ph); }
    line.appendChild(document.createTextNode(n[2]));
    if (/[\u0900-\u097F]/.test(n[2])) line.lang = "hi";
    tx.appendChild(line);
    el.appendChild(av);
    el.appendChild(tx);
    notesBox.appendChild(el);
    return { el: el, at: 0.06 + i * 0.026, last: "" };
  });
  var sys = document.createElement("div");
  sys.className = "note sys";
  sys.innerHTML = '<span class="av">!</span><span><b>Storage almost full</b><span>Free up space to keep taking photos.</span></span>';
  notesBox.appendChild(sys);
  var more = document.createElement("div");
  more.className = "more";
  notesBox.appendChild(more);

  var top0 = 0, span = 1, scale = 0.73, last = {};
  function layout() {
    var h = stage.getBoundingClientRect().height, w = stage.getBoundingClientRect().width;
    var pw = Math.min(w * 0.66, h * 0.66 * 380 / 800, 340);
    phone.style.setProperty("--pw", pw + "px");
    scale = (pw * 0.948) / 360;
    ui.style.setProperty("--s", scale.toFixed(4));
    top0 = story.getBoundingClientRect().top + scrollY;
    span = Math.max(1, story.offsetHeight - innerHeight);
    last = {};
  }

  function set(el, key, prop, val) {
    var k = key + prop;
    if (last[k] === val) return;
    last[k] = val;
    if (prop === "opacity") el.style.opacity = val;
    else if (prop === "transform") el.style.transform = val;
    else if (prop === "display") el.style.display = val;
    else if (prop === "text") el.textContent = val;
  }

  function clockAt(p) {
    // 5:00 am at the top, 7:45 am at the end.
    var min = Math.round(lerp(0, 165, ease(seg(p, 0.03, 0.9))));
    var h = 5 + Math.floor(min / 60), m = min % 60;
    return h + ":" + (m < 10 ? "0" : "") + m;
  }

  // Where the finger taps, in the screen's own 360 x 780 points, and when.
  var TAPS = [[0.47, 180, 420], [0.6, 180, 700], [0.665, 180, 650], [0.8, 180, 560]];

  function frame(now) {
    var r = stage.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight) { requestAnimationFrame(frame); return; }
    var p = clamp((scrollY - top0) / span, 0, 1);

    // Light through the window.
    set(dawn, "dawn", "opacity", seg(p, 0.12, 0.42).toFixed(3));
    set(day, "day", "opacity", ease(seg(p, 0.42, 0.88)).toFixed(3));
    var t = clockAt(p);
    set(clock.firstChild, "clock", "text", t + " am");
    set(lockTime, "lt", "text", t);
    for (var s = 0; s < stTimes.length; s++) set(stTimes[s], "st" + s, "text", t);
    clock.style.color = p > 0.6 ? "#10262e" : "#e8f1f4";

    // Notifications fall in from the top; the newest is on top.
    var shown = 0;
    for (var i = 0; i < notes.length; i++) if (p >= notes[i].at) shown = i + 1;
    var buzz = 0;
    for (i = 0; i < notes.length; i++) {
      var n = notes[i];
      var u = seg(p, n.at, n.at + 0.02);
      if (u <= 0) { set(n.el, "n" + i, "opacity", "0"); continue; }
      buzz = Math.max(buzz, 1 - u);
      var place = shown - 1 - i; // 0 = newest
      var y = place * 66 - (1 - back(u)) * 60;
      var op = place > 3 ? 0 : u;
      var sc = place > 3 ? 0.9 : 1 - place * 0.015;
      set(n.el, "n" + i, "transform", "translateY(" + (y + (p > 0.36 ? 76 : 0)).toFixed(1) + "px) scale(" + sc.toFixed(3) + ")");
      set(n.el, "n" + i, "opacity", op.toFixed(2));
    }
    var su = seg(p, 0.36, 0.38);
    set(sys, "sys", "opacity", su.toFixed(2));
    set(sys, "sys", "transform", "translateY(" + ((1 - back(su)) * -60).toFixed(1) + "px)");
    var extra = Math.max(0, shown - 4);
    set(more, "more", "text", extra ? "+" + (extra * 23 + 4) + " more photos" : "");
    set(more, "more", "opacity", extra ? "0.85" : "0");
    set(more, "more", "transform", "translateY(" + (4 * 66 + 76 + 8) + "px)");

    // Storage fills with every card, then drops when the bin is emptied.
    var full = lerp(82, 97, seg(p, 0.06, 0.38));
    full = lerp(full, 91, ease(seg(p, 0.82, 0.88)));
    set(fill, "fill", "transform", "scaleX(" + (full / 82).toFixed(3) + ")");
    set(pct, "pct", "text", Math.round(full) + "%");

    // The phone buzzes as the cards arrive, and lifts a little when picked up.
    var lift = ease(seg(p, 0.4, 0.46));
    var jig = buzz > 0 && p < 0.4 ? Math.sin(now / 18) * 1.6 * buzz : 0;
    set(phone, "ph", "transform", "translateX(-50%) translateX(" + jig.toFixed(1) + "px) translateY(" + (-lift * 14).toFixed(1) + "px) rotate(" + (jig * 0.4).toFixed(2) + "deg)");

    // Screens: lock, then the shelves, the review, the sheet and Done.
    var toApp = ease(seg(p, 0.42, 0.47));
    set(lock, "lock", "transform", "translateY(" + (-toApp * 100).toFixed(2) + "%)");
    set(lock, "lock", "opacity", (1 - toApp * 0.4).toFixed(2));
    var toReview = ease(seg(p, 0.48, 0.53));
    set(shelves, "sh", "opacity", (toApp > 0 ? 1 : 0).toString());
    set(shelves, "sh", "transform", "translateY(" + ((1 - toApp) * 12).toFixed(2) + "%) translateX(" + (-toReview * 30).toFixed(2) + "%)");
    set(review, "rv", "opacity", (toReview > 0 ? 1 : 0).toString());
    set(review, "rv", "transform", "translateX(" + ((1 - toReview) * 100).toFixed(2) + "%)");

    // Ticks come on one by one.
    for (i = 0; i < gridTiles.length; i++) {
      var tile = gridTiles[i];
      var picked = tile.classList.contains("picked");
      var lifted = picked ? ease(seg(p, 0.68 + i * 0.004, 0.73 + i * 0.004)) : 0;
      set(tile, "g" + i, "transform", lifted ? "translateY(" + (-lifted * 300).toFixed(1) + "px) scale(" + (1 - lifted * 0.7).toFixed(3) + ") rotate(" + ((i % 2 ? 1 : -1) * lifted * 14).toFixed(1) + "deg)" : "none");
      set(tile, "g" + i, "opacity", (1 - lifted).toFixed(2));
    }
    var sheetIn = ease(seg(p, 0.61, 0.645)) * (1 - ease(seg(p, 0.67, 0.69)));
    set(sheet, "sheet", "transform", "translateY(" + ((1 - sheetIn) * 105).toFixed(1) + "%)");
    set(scrim, "scrim", "opacity", sheetIn.toFixed(2));

    var toDone = ease(seg(p, 0.73, 0.77));
    set(done, "done", "opacity", (toDone > 0 ? 1 : 0).toString());
    set(done, "done", "transform", "translateY(" + ((1 - toDone) * 100).toFixed(2) + "%)");
    var freed = p >= 0.82;
    set(msgBin, "mb", "display", freed ? "none" : "block");
    set(msgFree, "mf", "display", freed ? "block" : "none");
    set(freeBtn, "fb", "display", freed ? "none" : "block");

    // The finger.
    var best = 0, tx = 0, ty = 0;
    for (i = 0; i < TAPS.length; i++) {
      var d = Math.abs(p - TAPS[i][0]);
      var k = Math.max(0, 1 - d / 0.012);
      if (k > best) { best = k; tx = TAPS[i][1]; ty = TAPS[i][2]; }
    }
    set(tap, "tap", "opacity", (best * 0.95).toFixed(2));
    set(tap, "tap", "transform", "translate(" + tx + "px," + ty + "px) scale(" + (0.7 + best * 0.4).toFixed(2) + ")");

    requestAnimationFrame(frame);
  }

  addEventListener("resize", layout);
  layout();
  requestAnimationFrame(frame);
})();
