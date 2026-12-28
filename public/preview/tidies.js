// C41 draft 2: the pile that tidies itself. Canvas 2D, our own code, no library.
// The fall plays once when the stage comes into view; sorting follows the scroll.
(function () {
  "use strict";
  if (!document.documentElement.classList.contains("move")) return;

  var story = document.querySelector(".story");
  var stage = document.querySelector(".stage");
  var canvas = document.getElementById("scene");
  var ctx = canvas.getContext("2d");
  var labels = document.getElementById("labels").children;
  var counter = document.getElementById("counter");

  var N = 1000, PHOTOS = 10;
  var SHELF_Y = [0.17, 0.3, 0.43, 0.56]; // top of each plank, as a share of the stage height
  var TABLE_Y = 0.68;
  var SHARE = [0.4, 0.22, 0.18, 0.2];

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function gauss() { return (rnd() + rnd() + rnd() + rnd() - 2) / 2; }

  // Card looks, in the colours of the app's own pictures. [top, bottom, ink, word, shelf]
  var LOOKS = [
    ["#ffe3a8", "#f6b96a", "#3a2400", "Good\nMorning", 0, "sun"],
    ["#3b3f73", "#5a5e95", "#fff3d6", "Good\nNight", 0, "moon"],
    ["#cfeaf6", "#9ccfe7", "#2c2a4a", "सुप्रभात", 0, "flower"],
    ["#e0eecd", "#b9d79f", "#3a2400", "Good\nMorning", 0, "tea"],
    ["#5a1a4f", "#a42d5d", "#ffe7a1", "Happy\nDiwali", 1, "diya"],
    ["#fff0b8", "#e6b84a", "#5a3300", "Happy\nHoli", 1, "flower"],
    ["#1f5a46", "#2f8a64", "#fff6d0", "Eid\nMubarak", 1, "moon"],
    ["#ffd3e1", "#f28db0", "#5a0f2c", "Keep\nsmiling", 2, "rose"],
    ["#f2e6ff", "#c9a8ef", "#3a1a5a", "आज का\nविचार", 2, "flower"],
    ["#cfeaf6", "#9ccfe7", "#3a2400", "Good\nMorning", 3, "tea"],
    ["#ffe3a8", "#f6b96a", "#3a2400", "शुभ\nदिन", 3, "flower"]
  ];
  var PHOTO_SCENES = ["hills", "cake", "dog", "sea", "rangoli", "kite", "mango", "scooter", "hills2", "flowers"];

  var W = 0, H = 0, dpr = 1, cw = 40, ch = 48, sprites = [], photoSprites = [];
  var cards = [], photos = [], shelfFill = [0, 0, 0, 0];
  var startTime = 0, started = false, lastKey = "";
  var top0 = 0, span = 1;

  function drawIcon(g, kind, x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    if (kind === "sun") {
      g.strokeStyle = "#f08a12"; g.lineWidth = 2; g.lineCap = "round";
      for (var a = 0; a < 8; a++) { var t = a * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(t) * 9, Math.sin(t) * 9); g.lineTo(Math.cos(t) * 12, Math.sin(t) * 12); g.stroke(); }
      g.fillStyle = "#ffb51e"; g.beginPath(); g.arc(0, 0, 6.5, 0, 7); g.fill();
    } else if (kind === "moon") {
      g.fillStyle = "#f6e7a3"; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill();
      g.fillStyle = "#d9c57c"; g.beginPath(); g.arc(-2, -1, 1.5, 0, 7); g.arc(2, 3, 1.8, 0, 7); g.fill();
    } else if (kind === "flower") {
      g.fillStyle = "#e23a5a";
      for (var b = 0; b < 4; b++) { var u = b * Math.PI / 2; g.beginPath(); g.arc(Math.cos(u) * 5, Math.sin(u) * 5, 4.5, 0, 7); g.fill(); }
      g.fillStyle = "#f6b21a"; g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill();
    } else if (kind === "tea") {
      g.fillStyle = "#b0173f"; g.beginPath(); g.moveTo(-9, -3); g.lineTo(9, -3); g.lineTo(7, 7); g.lineTo(-7, 7); g.closePath(); g.fill();
      g.strokeStyle = "#b0173f"; g.lineWidth = 2.4; g.beginPath(); g.arc(10, 2, 3.5, -1.4, 1.4); g.stroke();
    } else if (kind === "diya") {
      g.fillStyle = "#ffd23f"; g.beginPath(); g.ellipse(0, -5, 3.5, 6, 0, 0, 7); g.fill();
      g.fillStyle = "#e2742a"; g.beginPath(); g.moveTo(-12, 2); g.quadraticCurveTo(0, 14, 12, 2); g.closePath(); g.fill();
    } else if (kind === "rose") {
      g.fillStyle = "#d81b55"; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill();
      g.fillStyle = "#a40f3d"; g.beginPath(); g.ellipse(0, -1, 5, 2.5, 0, 0, 7); g.fill();
    }
    g.restore();
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }

  function makeSprites() {
    sprites = [];
    var sw = Math.ceil(cw * dpr), sh = Math.ceil(ch * dpr);
    for (var i = 0; i < LOOKS.length; i++) {
      var L = LOOKS[i];
      var c = document.createElement("canvas");
      c.width = sw; c.height = sh;
      var g = c.getContext("2d");
      g.scale(dpr, dpr);
      var gr = g.createLinearGradient(0, 0, 0, ch);
      gr.addColorStop(0, L[0]); gr.addColorStop(1, L[1]);
      g.fillStyle = gr; roundRect(g, 0.5, 0.5, cw - 1, ch - 1, cw * 0.12); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 1; g.stroke();
      drawIcon(g, L[5], cw / 2, ch * 0.3, cw / 46);
      g.fillStyle = L[2];
      g.textAlign = "center"; g.textBaseline = "middle";
      var lines = L[3].split("\n");
      var fs = Math.max(6, cw * (lines[0].length > 6 ? 0.2 : 0.24));
      g.font = "700 " + fs + "px 'Anek Latin', 'Noto Sans Devanagari', sans-serif";
      for (var j = 0; j < lines.length; j++) g.fillText(lines[j], cw / 2, ch * 0.64 + (j - (lines.length - 1) / 2) * fs * 1.05);
      if (i % 3 === 1) { // a little glitter
        g.fillStyle = "rgba(255,255,255,0.75)";
        for (var k = 0; k < 14; k++) { g.fillRect((k * 37 % 100) / 100 * cw, (k * 53 % 100) / 100 * ch, 1, 1); }
      }
      sprites.push(c);
    }
    photoSprites = [];
    var pw = cw * 1.5, ph = cw * 1.3;
    for (i = 0; i < PHOTO_SCENES.length; i++) {
      var pc = document.createElement("canvas");
      pc.width = Math.ceil(pw * dpr); pc.height = Math.ceil(ph * dpr);
      var q = pc.getContext("2d");
      q.scale(dpr, dpr);
      q.fillStyle = "#fffdf6"; q.fillRect(0, 0, pw, ph);
      var m = pw * 0.07, iw = pw - 2 * m, ih = ph - m - pw * 0.2;
      q.save(); q.beginPath(); q.rect(m, m, iw, ih); q.clip(); q.translate(m, m);
      drawPhoto(q, PHOTO_SCENES[i], iw, ih);
      q.restore();
      q.strokeStyle = "rgba(0,0,0,0.12)"; q.strokeRect(0.5, 0.5, pw - 1, ph - 1);
      photoSprites.push(pc);
    }
  }

  function drawPhoto(q, s, w, h) {
    var sky = q.createLinearGradient(0, 0, 0, h);
    if (s === "sea") { sky.addColorStop(0, "#8fcdee"); sky.addColorStop(1, "#d8f0fa"); }
    else if (s === "cake" || s === "rangoli") { sky.addColorStop(0, "#f8d9c0"); sky.addColorStop(1, "#efc4a4"); }
    else { sky.addColorStop(0, "#9fd6f0"); sky.addColorStop(1, "#ffe2b0"); }
    q.fillStyle = sky; q.fillRect(0, 0, w, h);
    function hill(y, col, a) { q.fillStyle = col; q.beginPath(); q.moveTo(0, h); q.lineTo(0, y); q.quadraticCurveTo(w * 0.3, y - a, w * 0.55, y); q.quadraticCurveTo(w * 0.8, y + a * 0.5, w, y - a * 0.3); q.lineTo(w, h); q.fill(); }
    function circle(x, y, r, col) { q.fillStyle = col; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); }
    if (s === "hills" || s === "hills2") {
      circle(w * 0.7, h * 0.35, w * 0.1, "#ff9e2c");
      hill(h * 0.62, "#7bb08a", h * 0.2); hill(h * 0.8, s === "hills" ? "#2f6d5a" : "#4f8f6a", h * 0.12);
    } else if (s === "sea") {
      q.fillStyle = "#2c7391"; q.fillRect(0, h * 0.5, w, h * 0.25);
      q.fillStyle = "#e7c79b"; q.fillRect(0, h * 0.72, w, h);
      circle(w * 0.25, h * 0.28, w * 0.08, "#fff6c8");
    } else if (s === "cake") {
      q.fillStyle = "#7a4a32"; q.fillRect(0, h * 0.75, w, h);
      q.fillStyle = "#e07a9a"; q.fillRect(w * 0.25, h * 0.42, w * 0.5, h * 0.35);
      q.fillStyle = "#fff"; q.fillRect(w * 0.25, h * 0.42, w * 0.5, h * 0.07);
      q.fillStyle = "#5a3a10"; for (var i = 0; i < 3; i++) q.fillRect(w * (0.36 + i * 0.13), h * 0.26, 1.2, h * 0.16);
      for (i = 0; i < 3; i++) circle(w * (0.365 + i * 0.13), h * 0.23, 1.6, "#ffb51e");
    } else if (s === "dog") {
      q.fillStyle = "#b9d8b0"; q.fillRect(0, 0, w, h);
      circle(w * 0.5, h * 0.5, w * 0.22, "#c27f4c");
      q.fillStyle = "#7d4826"; q.beginPath(); q.ellipse(w * 0.3, h * 0.38, w * 0.08, h * 0.16, 0.3, 0, 7); q.ellipse(w * 0.7, h * 0.38, w * 0.08, h * 0.16, -0.3, 0, 7); q.fill();
      circle(w * 0.43, h * 0.47, 1.6, "#222"); circle(w * 0.57, h * 0.47, 1.6, "#222"); circle(w * 0.5, h * 0.58, 2.2, "#222");
    } else if (s === "rangoli") {
      var cols = ["#e23a5a", "#f6b21a", "#2f8a64", "#3b6fd6"];
      for (i = 4; i > 0; i--) circle(w / 2, h / 2, i * w * 0.09, cols[i % 4]);
    } else if (s === "kite") {
      q.fillStyle = "#e23a5a"; q.beginPath(); q.moveTo(w * 0.5, h * 0.15); q.lineTo(w * 0.7, h * 0.4); q.lineTo(w * 0.5, h * 0.65); q.lineTo(w * 0.3, h * 0.4); q.fill();
      q.strokeStyle = "#555"; q.lineWidth = 0.8; q.beginPath(); q.moveTo(w * 0.5, h * 0.65); q.quadraticCurveTo(w * 0.3, h * 0.85, w * 0.15, h); q.stroke();
    } else if (s === "mango") {
      q.fillStyle = "#6a8f3a"; q.fillRect(0, 0, w, h);
      circle(w * 0.45, h * 0.5, w * 0.18, "#f6b21a"); circle(w * 0.62, h * 0.42, w * 0.13, "#f08a12");
    } else if (s === "scooter") {
      q.fillStyle = "#d8cfc4"; q.fillRect(0, h * 0.7, w, h);
      q.fillStyle = "#2f8a8a"; q.beginPath(); q.ellipse(w * 0.5, h * 0.52, w * 0.28, h * 0.15, 0, 0, 7); q.fill();
      circle(w * 0.28, h * 0.7, w * 0.08, "#222"); circle(w * 0.72, h * 0.7, w * 0.08, "#222");
    } else {
      q.fillStyle = "#4f8f6a"; q.fillRect(0, h * 0.6, w, h);
      for (i = 0; i < 6; i++) circle(w * (0.12 + i * 0.15), h * (0.5 + (i % 2) * 0.12), w * 0.06, ["#e23a5a", "#f6b21a", "#fff"][i % 3]);
    }
  }

  function layout() {
    var r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    cw = clamp(W * 0.085, 26, 46); ch = cw * 1.18;
    top0 = story.getBoundingClientRect().top + scrollY;
    span = Math.max(1, story.offsetHeight - innerHeight);
    for (var i = 0; i < 4; i++) labels[i].style.top = (SHELF_Y[i] * 100) + "%";
    makeSprites();
    build();
    lastKey = "";
  }

  // Where every card lands, worked out once, so the fall can be drawn at any moment.
  function build() {
    seed = 7;
    cards = []; photos = [];
    var cols = 80, pileW = Math.min(W * 0.86, 560), x0 = W / 2 - pileW / 2, colW = pileW / cols;
    var heights = new Float32Array(cols);
    var tableY = H * (TABLE_Y + 0.11);
    var thick = Math.max(0.28, cw * 0.009);
    var total = N + PHOTOS, photoAt = {};
    for (var p = 0; p < PHOTOS; p++) photoAt[Math.floor(80 + p * (total - 160) / PHOTOS + rnd() * 30)] = p;
    var perShelf = [0, 0, 0, 0];
    for (var i = 0; i < total; i++) {
      var isPhoto = photoAt[i] !== undefined;
      var w = isPhoto ? cw * 1.5 : cw;
      var x = W / 2 + (rnd() - 0.5) * pileW * 0.8 * (0.35 + 0.65 * rnd()) + gauss() * pileW * 0.12;
      x = clamp(x, x0 + w / 2, x0 + pileW - w / 2);
      var c0 = Math.floor((x - w / 2 - x0) / colW), c1 = Math.ceil((x + w / 2 - x0) / colW);
      // A card lies on what is under it, on average, so the heap stays low and round.
      var top = 0, n = 0;
      for (var c = Math.max(0, c0); c < Math.min(cols, c1); c++) { top += heights[c]; n++; }
      top = n ? top / n : 0;
      top += thick * (isPhoto ? 1.4 : 1);
      for (c = Math.max(0, c0); c < Math.min(cols, c1); c++) heights[c] = top;
      var t0 = 2.6 * Math.pow(i / total, 0.85) + rnd() * 0.15;
      var item = {
        photo: isPhoto, idx: isPhoto ? photoAt[i] : i % LOOKS.length,
        lx: x, ly: tableY - top, rot: (rnd() - 0.5) * 1.4,
        sx: x + (rnd() - 0.5) * W * 0.5, sy: -ch * 2 - rnd() * H * 0.35,
        t0: t0, fall: 0, spin: (rnd() - 0.5) * 8, flips: 2 + rnd() * 3, order: i
      };
      item.fall = Math.sqrt(2 * (item.ly - item.sy) / 2600);
      if (isPhoto) photos.push(item); else {
        // Which shelf: weighted by how many of each the app finds.
        var look = LOOKS[item.idx];
        item.shelf = look[4];
        if (perShelf[item.shelf] >= SHARE[item.shelf] * N) {
          for (var s = 0; s < 4; s++) if (perShelf[s] < SHARE[s] * N) { item.shelf = s; break; }
        }
        item.slot = perShelf[item.shelf]++;
        cards.push(item);
      }
    }
    // The top of the pile leaves first.
    var byTop = cards.slice().sort(function (a, b) { return a.ly - b.ly; });
    for (i = 0; i < byTop.length; i++) byTop[i].rank = i / byTop.length;
    // Within a shelf, the first to arrive lies lowest.
    var bucket = [[], [], [], []];
    byTop.forEach(function (c) { bucket[c.shelf].push(c); });
    bucket.forEach(function (list) { list.forEach(function (c, j) { c.slot = j; }); });
    // Shelf places: six piles on each shelf, lying flat.
    cards.forEach(function (c) {
      var pile = c.slot % 6, level = Math.floor(c.slot / 6);
      var px = W * (0.12 + pile * 0.152) + Math.sin(c.slot * 12.9) * cw * 0.1;
      c.tx = px; c.ty = H * SHELF_Y[c.shelf] - level * Math.min(0.55, H * 0.0006) - ch * 0.22;
      c.trot = Math.sin(c.slot * 7.7) * 0.08;
    });
    // Photos end in a loose row at the front of the table.
    photos.forEach(function (p, j) {
      p.tx = W * (0.1 + (j % 5) * 0.2) + (j > 4 ? W * 0.05 : 0);
      p.ty = H * (TABLE_Y + 0.12 + (j > 4 ? 0.12 : 0));
      p.trot = Math.sin(j * 3.3) * 0.22;
    });
  }

  function drawWood(y, h, light) {
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, light ? "#c98a52" : "#a8693a"); g.addColorStop(1, light ? "#8c522a" : "#6e3b19");
    ctx.fillStyle = g; ctx.fillRect(0, y, W, h);
    ctx.strokeStyle = "rgba(60,25,5,0.18)"; ctx.lineWidth = 1;
    for (var i = 0; i < 6; i++) {
      var yy = y + (i + 0.5) * h / 6;
      ctx.beginPath(); ctx.moveTo(0, yy);
      ctx.bezierCurveTo(W * 0.3, yy + 3, W * 0.6, yy - 3, W, yy + 1); ctx.stroke();
    }
  }

  function drawCard(spr, x, y, w, h, rot, squash) {
    var c = Math.cos(rot), s = Math.sin(rot);
    // Rotate in the table's plane, then flatten for the view from above.
    ctx.setTransform(dpr * c, dpr * s * squash, -dpr * s, dpr * c * squash, dpr * x, dpr * y);
    ctx.drawImage(spr, -w / 2, -h / 2, w, h);
  }

  function frame(now) {
    var r = stage.getBoundingClientRect();
    var visible = r.bottom > 0 && r.top < innerHeight;
    if (!started && r.top < innerHeight * 0.12) { started = true; startTime = now; }
    var t = started ? (now - startTime) / 1000 : -1;
    var p = clamp((scrollY - top0) / span, 0, 1);
    var sortP = seg(p, 0.12, 0.72);
    var key = (t < 4.2 ? t.toFixed(3) : "f") + "|" + sortP.toFixed(4) + "|" + W;
    if (!visible || key === lastKey) { requestAnimationFrame(frame); return; }
    lastKey = key;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Wall and shelves.
    var wall = ctx.createLinearGradient(0, 0, 0, H * TABLE_Y);
    wall.addColorStop(0, "#f8eedd"); wall.addColorStop(1, "#ecd6b2");
    ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H * TABLE_Y);
    for (var s = 0; s < 4; s++) {
      var sy = H * SHELF_Y[s];
      ctx.fillStyle = "rgba(90,45,10,0.18)"; ctx.fillRect(W * 0.03, sy + 8, W * 0.94, 8);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var g = ctx.createLinearGradient(0, sy, 0, sy + 9);
      g.addColorStop(0, "#b97a44"); g.addColorStop(1, "#7a4520");
      ctx.fillStyle = g; ctx.fillRect(W * 0.03, sy, W * 0.94, 9);
    }
    drawWood(H * TABLE_Y, H * (1 - TABLE_Y), true);
    ctx.fillStyle = "rgba(60,25,5,0.25)"; ctx.fillRect(0, H * TABLE_Y, W, 3);

    var onShelf = 0, flying = [], pile = [];
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var u = smooth(seg(sortP, c.rank * 0.72, c.rank * 0.72 + 0.28));
      // Where the fall has it now.
      var ft = t - c.t0, x, y, rot, sq;
      if (ft < 0) { if (u <= 0) continue; ft = c.fall; }
      if (ft < c.fall) {
        var k = ft / c.fall;
        x = lerp(c.sx, c.lx, k); y = c.sy + (c.ly - c.sy) * k * k;
        rot = c.rot + c.spin * (1 - k);
        sq = 0.55 + 0.45 * Math.abs(Math.cos(c.flips * Math.PI * k));
      } else {
        var b = ft - c.fall; // a small bounce, then still
        var bounce = b < 0.25 ? Math.sin(b / 0.25 * Math.PI) * Math.exp(-b * 8) * ch * 0.4 : 0;
        x = c.lx; y = c.ly - bounce; rot = c.rot; sq = 0.55;
      }
      if (u > 0) {
        var mx = lerp(x, c.tx, 0.5), my = Math.min(y, c.ty) - H * 0.18;
        var bx = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * mx + u * u * c.tx;
        var by = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * my + u * u * c.ty;
        x = bx; y = by; rot = lerp(rot, c.trot, u); sq = lerp(sq, 0.42, u) + Math.sin(u * Math.PI) * 0.4;
        if (u >= 1) onShelf++;
      }
      var item = { c: c, x: x, y: y, rot: rot, sq: sq, u: u };
      if (u > 0 && u < 1) flying.push(item); else pile.push(item);
    }
    // Shelf cards and pile cards, back to front.
    for (i = 0; i < pile.length; i++) { var q = pile[i]; drawCard(sprites[q.c.idx], q.x, q.y, cw, ch, q.rot, q.sq); }
    // Photos settle to the front of the table once the forwards have gone.
    var pu = smooth(seg(sortP, 0.62, 1));
    for (i = 0; i < photos.length; i++) {
      var ph = photos[i];
      var pt = t - ph.t0, px, py, pr, psq;
      if (pt < 0) continue;
      if (pt < ph.fall) {
        var kk = pt / ph.fall;
        px = lerp(ph.sx, ph.lx, kk); py = ph.sy + (ph.ly - ph.sy) * kk * kk; pr = ph.rot + ph.spin * (1 - kk);
        psq = 0.55 + 0.45 * Math.abs(Math.cos(ph.flips * Math.PI * kk));
      } else { px = ph.lx; py = ph.ly; pr = ph.rot; psq = 0.55; }
      px = lerp(px, ph.tx, pu); py = lerp(py, ph.ty, pu); pr = lerp(pr, ph.trot, pu); psq = lerp(psq, 0.8, pu);
      var sc = 1 + pu * 0.35;
      drawCard(photoSprites[ph.idx], px, py, cw * 1.5 * sc, cw * 1.3 * sc, pr, psq);
    }
    for (i = 0; i < flying.length; i++) { var f = flying[i]; drawCard(sprites[f.c.idx], f.x, f.y, cw, ch, f.rot, f.sq); }

    var fallen = 0;
    for (i = 0; i < cards.length; i++) if (t >= cards[i].t0) fallen++;
    counter.textContent = sortP > 0 ? onShelf + " on shelves" : fallen ? fallen + " forwards" : "";
    requestAnimationFrame(frame);
  }

  var ready = false;
  function go() {
    if (ready) return;
    ready = true;
    layout();
    requestAnimationFrame(frame);
  }
  addEventListener("resize", function () { if (ready) layout(); });
  // Draw the cards once the page's own font is in, or after a moment without it.
  if (document.fonts && document.fonts.load) {
    document.fonts.load("700 16px 'Anek Latin'").then(go, go);
    setTimeout(go, 800);
  } else go();
})();
