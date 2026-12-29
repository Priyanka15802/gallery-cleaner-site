// C41 draft 3, second round: one morning, one phone. Our own code, no library.
// The story's one progress number moves the light, the phone, its screens and the words.
(function () {
  "use strict";
  if (!window.Story) return;

  function $(id) { return document.getElementById(id); }
  var stage = document.querySelector(".stage");
  var phone = $("phone"), ui = $("ui"), lock = $("lock"), shelves = $("shelves"), review = $("review"), done = $("done");
  var notesBox = $("notes"), sheet = $("sheet"), scrim = $("scrim"), tap = $("tap");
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
    return { el: el, at: 0.21 + i * 0.013, last: "" };
  });
  var sys = document.createElement("div");
  sys.className = "note sys";
  sys.innerHTML = '<span class="av">!</span><span><b>Storage almost full</b><span>Free up space to keep taking photos.</span></span>';
  notesBox.appendChild(sys);
  var more = document.createElement("div");
  more.className = "more";
  notesBox.appendChild(more);

  var scale = 0.73, last = {};
  function layout() {
    var h = stage.getBoundingClientRect().height, w = stage.getBoundingClientRect().width;
    var wide = w > h * 1.25;
    var pw = wide ? Math.min(w * 0.3, h * 0.84 * 380 / 800, 360) : Math.min(w * 0.6, h * 0.56 * 380 / 800, 330);
    phone.style.setProperty("--pw", pw + "px");
    // The screen's own width, after the phone's frame, sets the scale of the app inside it.
    scale = (phone.querySelector(".screen").clientWidth || pw * 0.948) / 360;
    ui.style.setProperty("--s", scale.toFixed(4));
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

  // Minutes after 5 am, at points of the story.
  var CLOCK = [[0.12, 0], [0.37, 150], [0.45, 155], [0.55, 160], [0.7, 161], [0.86, 165]];
  function clockAt(p) {
    var min = 0;
    for (var i = 0; i < CLOCK.length; i++) {
      if (p >= CLOCK[i][0]) min = CLOCK[i][1];
      if (i && p > CLOCK[i - 1][0] && p < CLOCK[i][0]) min = lerp(CLOCK[i - 1][1], CLOCK[i][1], seg(p, CLOCK[i - 1][0], CLOCK[i][0]));
    }
    min = Math.round(min);
    var h = 5 + Math.floor(min / 60), m = min % 60;
    return h + ":" + (m < 10 ? "0" : "") + m;
  }

  // Where the finger taps, in the screen's own 360 x 780 points, and when.
  var TAPS = [[0.6, 180, 420], [0.69, 180, 700], [0.745, 180, 650], [0.88, 180, 560]];

  function render(p, dt, now) {

    // Light through the window.
    set(dawn, "dawn", "opacity", seg(p, 0.15, 0.45).toFixed(3));
    set(day, "day", "opacity", ease(seg(p, 0.45, 0.85)).toFixed(3));
    var t = clockAt(p);
    set(lockTime, "lt", "text", t);
    for (var s = 0; s < stTimes.length; s++) set(stTimes[s], "st" + s, "text", t);
    var light = p > 0.56;
    if (light !== last.light) { last.light = light; stage.classList.toggle("daylight", light); }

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
      set(n.el, "n" + i, "transform", "translateY(" + (y + 76 * ease(seg(p, 0.385, 0.405))).toFixed(1) + "px) scale(" + sc.toFixed(3) + ")");
      set(n.el, "n" + i, "opacity", op.toFixed(2));
    }
    var su = seg(p, 0.385, 0.405);
    set(sys, "sys", "opacity", su.toFixed(2));
    set(sys, "sys", "transform", "translateY(" + ((1 - back(su)) * -60).toFixed(1) + "px)");
    var extra = Math.max(0, shown - 4);
    set(more, "more", "text", extra ? "+" + (extra * 23 + 4) + " more photos" : "");
    set(more, "more", "opacity", extra ? "0.85" : "0");
    set(more, "more", "transform", "translateY(" + (4 * 66 + 76 + 8) + "px)");

    // Storage fills with every card, then drops when the bin is emptied.
    var full = lerp(82, 97, seg(p, 0.2, 0.4));
    full = lerp(full, 91, ease(seg(p, 0.885, 0.93)));
    set(fill, "fill", "transform", "scaleX(" + (full / 82).toFixed(3) + ")");
    set(pct, "pct", "text", Math.round(full) + "%");

    // The phone buzzes as the cards arrive, and lifts a little when picked up.
    // Lying back on the table at first, picked up when it is time to look.
    var lift = ease(seg(p, 0.48, 0.55));
    var jig = buzz > 0 && p < 0.41 ? Math.sin(now / 18) * 1.6 * buzz : 0;
    set(phone, "ph", "transform", "translateX(-50%) translateX(" + jig.toFixed(1) + "px) translateY(" + (-lift * 18).toFixed(1) + "px) perspective(900px) rotateX(" + lerp(24, 0, lift).toFixed(2) + "deg) rotate(" + (jig * 0.4).toFixed(2) + "deg) scale(" + lerp(0.94, 1, lift).toFixed(3) + ")");

    // Screens: lock, then the shelves, the review, the sheet and Done.
    var toApp = ease(seg(p, 0.5, 0.555));
    set(lock, "lock", "transform", "translateY(" + (-toApp * 100).toFixed(2) + "%)");
    set(lock, "lock", "opacity", (1 - toApp * 0.4).toFixed(2));
    var toReview = ease(seg(p, 0.61, 0.66));
    set(shelves, "sh", "opacity", (toApp > 0 ? 1 : 0).toString());
    set(shelves, "sh", "transform", "translateY(" + ((1 - toApp) * 12).toFixed(2) + "%) translateX(" + (-toReview * 30).toFixed(2) + "%)");
    set(review, "rv", "opacity", (toReview > 0 ? 1 : 0).toString());
    set(review, "rv", "transform", "translateX(" + ((1 - toReview) * 100).toFixed(2) + "%)");

    // Ticks come on one by one.
    for (i = 0; i < gridTiles.length; i++) {
      var tile = gridTiles[i];
      var picked = tile.classList.contains("picked");
      var lifted = picked ? ease(seg(p, 0.765 + i * 0.003, 0.795 + i * 0.003)) : 0;
      set(tile, "g" + i, "transform", lifted ? "translateY(" + (-lifted * 300).toFixed(1) + "px) scale(" + (1 - lifted * 0.7).toFixed(3) + ") rotate(" + ((i % 2 ? 1 : -1) * lifted * 14).toFixed(1) + "deg)" : "none");
      set(tile, "g" + i, "opacity", (1 - lifted).toFixed(2));
    }
    var sheetIn = ease(seg(p, 0.7, 0.73)) * (1 - ease(seg(p, 0.752, 0.77)));
    set(sheet, "sheet", "transform", "translateY(" + ((1 - sheetIn) * 105).toFixed(1) + "%)");
    set(scrim, "scrim", "opacity", sheetIn.toFixed(2));

    var toDone = ease(seg(p, 0.795, 0.83));
    set(done, "done", "opacity", (toDone > 0 ? 1 : 0).toString());
    set(done, "done", "transform", "translateY(" + ((1 - toDone) * 100).toFixed(2) + "%)");
    var freed = p >= 0.885;
    set(msgBin, "mb", "display", freed ? "none" : "block");
    set(msgFree, "mf", "display", freed ? "block" : "none");
    set(freeBtn, "fb", "display", freed ? "none" : "block");

    // The finger.
    var best = 0, tx = 0, ty = 0;
    for (i = 0; i < TAPS.length; i++) {
      var d = Math.abs(p - TAPS[i][0]);
      var k = Math.max(0, 1 - d / 0.01);
      if (k > best) { best = k; tx = TAPS[i][1]; ty = TAPS[i][2]; }
    }
    set(tap, "tap", "opacity", (best * 0.95).toFixed(2));
    set(tap, "tap", "transform", "translate(" + tx + "px," + ty + "px) scale(" + (0.7 + best * 0.4).toFixed(2) + ")");
  }

  addEventListener("resize", layout);
  layout();
  window.Story(render);
})();
