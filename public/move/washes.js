// C41, the first page: the app that washes the gallery (the owner chose the fourth round on 29 Dec).
// Our own code, no library.
// Nothing that moves ever crosses the words: the scene keeps to its own part of the screen.
// Chapters: the title; the cards gather round the camera; they spiral into the lens and
// are washed; the camera clicks; the clean photo comes out. Everything is drawn from the
// story's progress p and its speed v, so it can be scrolled back and forth.
(function () {
  "use strict";
  if (!window.Story) return;
  var K = window.StoryKit, seg = K.seg, ease = K.ease, out = K.out, back = K.back, lerp = K.lerp, smooth = K.smooth, clamp = K.clamp;
  var NS = "http://www.w3.org/2000/svg";
  function $(id) { return document.getElementById(id); }

  var stage = document.querySelector(".stage");
  var cam = $("cam"), camBox = document.querySelector(".cam-box"), photo = $("photo"), fog = $("fog");
  var flyers = $("flyers"), halo = $("halo"), flash = $("flash"), whiteout = $("whiteout"), shadow = document.querySelector(".shadow");
  var waterPath = $("waterPath"), surface = $("surface"), foamG = $("foam"), slosh = $("slosh");
  var swirl = $("swirl"), bubblesG = $("bubbles"), tumble = $("tumble"), sunglow = $("sunglow"), airy = $("airy");

  // A New Year card, not a festival of one faith: no religious sign goes into the wash.
  var NEW_YEAR = document.documentElement.lang === "hi" ? "नया साल मुबारक" : "Happy New Year";
  var kinds = [
    ["k-sun", "i-sun", "Good Morning"], ["k-night", "i-moon", "Good Night"], ["k-flower", "i-flower", "सुप्रभात"],
    ["k-tea", "i-tea", "Good Morning"], ["k-rose glitter", "i-rose", "Have a blessed day"], ["k-ny glitter", "i-fire", NEW_YEAR],
    ["k-gold glitter", "i-flower", "शुभ प्रभात"], ["k-copy", "i-tea", "Good Morning"], ["k-sun", "i-sun", "सुप्रभात"],
    ["k-night", "i-moon", "शुभ रात्रि"], ["k-rose", "i-rose", "Good Morning"], ["k-tea", "i-tea", "Good Morning"]
  ];
  var N = 22, cards = [], seed = 5;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  for (var i = 0; i < N; i++) {
    var k = kinds[i % kinds.length];
    var el = document.createElement("div");
    el.className = "card " + k[0];
    var ic = document.createElement("i");
    ic.className = k[1];
    el.appendChild(ic);
    var t = document.createElement("span");
    t.textContent = k[2];
    if (/[\u0900-\u097F]/.test(k[2])) t.lang = "hi";
    el.appendChild(t);
    flyers.appendChild(el);
    cards.push({
      el: el,
      arrive: 0.1 + (i / N) * 0.16,
      leave: 0.34 + (i / N) * 0.17,
      slot: (i / N) * Math.PI * 2 + rnd() * 0.2,
      ring: 0.9 + rnd() * 0.25,
      from: rnd(),
      tilt: (rnd() - 0.5) * 26,
      spin: (rnd() - 0.5) * 720,
      bob: rnd() * 6.28,
      depth: 0.85 + rnd() * 0.3,
      last: ""
    });
  }

  // Soft bubbles that drift up behind the camera, faster while you scroll.
  var floaters = [];
  for (i = 0; i < 12; i++) {
    var b0 = document.createElement("i");
    airy.appendChild(b0);
    floaters.push({ el: b0, x: rnd(), y: rnd(), r: 6 + rnd() * 22, sp: 0.02 + rnd() * 0.04, sway: rnd() * 6.28, last: "" });
  }

  var foam = [], bubbles = [], minis = [];
  for (i = 0; i < 9; i++) { var c = document.createElementNS(NS, "circle"); foamG.appendChild(c); foam.push({ el: c, x: -70 + i * 17.5 + (i % 2) * 4, r: 7 + (i * 7) % 6 }); }
  for (i = 0; i < 10; i++) { var b = document.createElementNS(NS, "circle"); bubblesG.appendChild(b); bubbles.push({ el: b, x: -55 + ((i * 41) % 110), r: 2.5 + (i % 4) * 1.6, sp: 18 + (i * 13) % 26, off: i * 0.37 }); }
  var miniColors = ["#f6b96a", "#5a5e95", "#9ccfe7", "#b9d79f", "#f28db0", "#a42d5d", "#e6b84a"];
  for (i = 0; i < 12; i++) {
    var m = document.createElementNS(NS, "rect");
    m.setAttribute("width", "15"); m.setAttribute("height", "18"); m.setAttribute("x", "-7.5"); m.setAttribute("y", "-9"); m.setAttribute("rx", "3");
    m.setAttribute("fill", miniColors[i % miniColors.length]); m.setAttribute("opacity", "0");
    tumble.appendChild(m);
    minis.push({ el: m, rad: 22 + (i * 17) % 40, ph: i * 0.9 });
  }

  // The colours of the room, chapter by chapter: warm morning, deeper while washing, clean light at the end.
  var SKY = [
    [0, [255, 217, 110], [242, 162, 28]],
    [0.3, [255, 207, 90], [236, 146, 24]],
    [0.55, [255, 196, 84], [214, 120, 28]],
    [0.72, [255, 236, 180], [246, 196, 92]],
    [1, [255, 246, 222], [190, 226, 240]]
  ];
  function sky(p) {
    for (var i = 1; i < SKY.length; i++) {
      if (p <= SKY[i][0]) {
        var t = smooth(seg(p, SKY[i - 1][0], SKY[i][0]));
        return [mix(SKY[i - 1][1], SKY[i][1], t), mix(SKY[i - 1][2], SKY[i][2], t)];
      }
    }
    return [SKY[SKY.length - 1][1], SKY[SKY.length - 1][2]];
  }
  function mix(a, b, t) { return "rgb(" + Math.round(lerp(a[0], b[0], t)) + "," + Math.round(lerp(a[1], b[1], t)) + "," + Math.round(lerp(a[2], b[2], t)) + ")"; }

  // Where things are, measured only when the screen changes, never while drawing.
  var L = {};
  function measure() {
    L.W = stage.clientWidth; L.H = stage.clientHeight;
    L.cx = camBox.offsetLeft; L.cy = camBox.offsetTop;
    L.cw = camBox.offsetWidth; L.ch = camBox.offsetHeight;
    L.lx = L.cx; L.ly = L.cy - L.ch / 2 + L.ch * (166 / 340);
    L.size = cards[0].el.offsetWidth || 60;
    L.sizeH = cards[0].el.offsetHeight || 75;
    // The words' space: on a wide screen a column on the left, on a phone a band at the top.
    L.wide = L.W > L.H * 1.25;
    var sr = stage.getBoundingClientRect(), right = 0, bottom = 0;
    Array.prototype.forEach.call(document.querySelectorAll(".cap"), function (c) {
      var r = c.getBoundingClientRect();
      right = Math.max(right, r.right - sr.left);
      bottom = Math.max(bottom, r.bottom - sr.top);
    });
    L.textRight = right; L.textBottom = bottom;
    var RING = 1.18, gap = 22;
    if (L.wide) {
      L.rx = Math.min(L.cw * 0.95, (L.lx - right - gap - L.size * 0.75) / RING, (L.W - L.lx - L.size * 0.6) / RING);
      L.ry = Math.min(L.ch * 0.95, (Math.min(L.ly, L.H - L.ly) - L.sizeH * 0.6) / RING);
    } else {
      L.rx = Math.min(L.W * 0.46, L.cw * 0.9);
      L.ry = Math.min(L.ch * 0.9, (L.ly - bottom - gap - L.sizeH * 0.7) / RING);
    }
    L.rx = Math.max(L.rx, L.cw * 0.55); L.ry = Math.max(L.ry, L.ch * 0.6);
    // Where cards come from: the side away from the words.
    L.fromA = L.wide ? -0.55 * Math.PI : 0.08 * Math.PI;
    L.fromB = L.wide ? 0.55 * Math.PI : 0.92 * Math.PI;
    // The flash of the click stays round the camera, away from the words.
    whiteout.style.background = "radial-gradient(circle at " + L.lx.toFixed(0) + "px " + L.ly.toFixed(0) + "px, rgba(255,251,232,1) 0, rgba(255,251,232,0.6) " + (L.cw * 0.35).toFixed(0) + "px, rgba(255,251,232,0) " + (L.cw * 0.75).toFixed(0) + "px)";
    for (var i = 0; i < cards.length; i++) cards[i].last = "";
  }
  addEventListener("resize", measure);
  measure();
  addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  var angle = 0, speed = 0.5, level = 40, lean = 0, lastSky = "";

  window.Story(function (p, dt, now, v) {
    var tsec = now / 1000;
    var W = L.W, H = L.H, lx = L.lx, ly = L.ly, cw = L.cw, chh = L.ch;
    // Scroll speed, smoothed, for leaning and splashing.
    lean += (clamp(v * 6, -1, 1) - lean) * Math.min(1, dt * 6);

    var colours = sky(p);
    var key = colours[0] + colours[1];
    if (key !== lastSky) {
      lastSky = key;
      stage.style.background = "radial-gradient(130% 75% at 50% 62%, " + colours[0] + " 0%, " + colours[1] + " 100%)";
    }

    // The camera: turned at first, faces you as the washing starts, clicks, then lifts.
    var face = ease(seg(p, 0, 0.32));
    var click = Math.exp(-Math.pow((p - 0.7) / 0.011, 2));
    var lift = out(seg(p, 0.76, 0.9));
    var ry = lerp(-28, 0, face) + lerp(0, 9, ease(seg(p, 0.56, 0.7))) * (1 - ease(seg(p, 0.72, 0.82))) + Math.sin(tsec * 0.6) * 1.4 + lean * 4;
    var rx = lerp(12, 3, face) + Math.sin(tsec * 0.45) * 1 - lean * 5;
    var sc = lerp(0.9, 1, face) * (1 - click * 0.04) * lerp(1, 0.9, lift);
    var ty = Math.sin(tsec * 0.8) * 4 - lift * chh * 0.3 + lean * 6;
    cam.style.transform = "translate3d(0," + ty.toFixed(1) + "px,0) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";
    shadow.style.opacity = (1 - lift * 0.5).toFixed(2);
    flash.style.opacity = (click * 0.95).toFixed(2);
    flash.style.transform = "translate(-50%,-50%) scale(" + (0.6 + seg(p, 0.69, 0.735) * 1.6).toFixed(3) + ")";
    whiteout.style.opacity = (click * 0.55).toFixed(2);
    halo.style.opacity = (ease(seg(p, 0.82, 1)) * 0.6).toFixed(2);

    // Bubbles in the air behind, rising slowly, quicker while you scroll.
    for (i = 0; i < floaters.length; i++) {
      var f0 = floaters[i];
      var yy = ((f0.y - tsec * f0.sp - p * 0.6 * (0.5 + f0.sp * 10)) % 1 + 1) % 1;
      var xx = f0.x + Math.sin(tsec * 0.5 + f0.sway) * 0.02;
      var left = L.wide ? L.textRight + 30 : 0, topY = L.wide ? 0 : L.textBottom + 20;
      var css0 = "translate3d(" + (left + xx * (W - left)).toFixed(0) + "px," + (topY + yy * (H - topY) * 1.1).toFixed(0) + "px,0) scale(" + (f0.r / 20).toFixed(2) + ")";
      if (css0 !== f0.last) { f0.last = css0; f0.el.style.transform = css0; }
    }

    // The forwards: they spring into a ring, then spiral into the lens one by one.
    var inside = 0, intake = 0;
    var rx0 = L.rx, ry0 = L.ry;
    var R = Math.max(W, H) * 0.8;
    var sw = L.size, sh = L.sizeH;
    var turn = tsec * 0.1 + p * 2.4;
    for (i = 0; i < N; i++) {
      var cd = cards[i];
      var u = seg(p, cd.arrive, cd.arrive + 0.075);
      var a = back(u);
      var l = seg(p, cd.leave, cd.leave + 0.075);
      var css;
      if (u <= 0 || l >= 1) {
        css = "o";
        if (l >= 1) inside++;
      } else {
        var ang = cd.slot + turn;
        var ox = lx + Math.cos(ang) * rx0 * cd.ring;
        var oy = ly + Math.sin(ang) * ry0 * cd.ring + Math.sin(tsec * 1.2 + cd.bob) * 5;
        var fa = lerp(L.fromA, L.fromB, cd.from);
        var sx = lx + Math.cos(fa) * R, sy = ly + Math.sin(fa) * R;
        var x = lerp(sx, ox, a), y = lerp(sy, oy, a);
        var rot = cd.tilt * a + (1 - smooth(u)) * 120 + lean * 18 * cd.depth;
        var s = lerp(1.3, 1, smooth(u)) * cd.depth;
        var op = Math.min(1, u * 2.2);
        if (l > 0) {
          var e = l * l * (3 - 2 * l);
          e = e * e;
          var ang2 = ang + e * 2.6;
          var rr = 1 - e;
          x = lx + Math.cos(ang2) * rx0 * cd.ring * rr;
          y = ly + Math.sin(ang2) * ry0 * cd.ring * rr;
          rot = cd.tilt + cd.spin * e;
          s = lerp(cd.depth, 0.05, Math.pow(e, 1.25));
          op = l > 0.9 ? (1 - l) / 0.1 : 1;
          if (l > 0.55) intake++;
        }
        css = "translate3d(" + (x - sw / 2).toFixed(1) + "px," + (y - sh / 2).toFixed(1) + "px,0) rotate(" + rot.toFixed(1) + "deg) scale(" + s.toFixed(3) + ")|" + op.toFixed(2);
      }
      if (css !== cd.last) {
        cd.last = css;
        if (css === "o") cd.el.style.opacity = "0";
        else { var parts = css.split("|"); cd.el.style.transform = parts[0]; cd.el.style.opacity = parts[1]; }
      }
    }

    // The drum turns faster while cards go in and while you scroll, and rests after the click.
    var rest = seg(p, 0.6, 0.72);
    var target = (0.45 + intake * 0.8 + Math.abs(lean) * 2.5) * (1 - rest * 0.95);
    speed += (target - speed) * Math.min(1, dt * 2.2);
    angle = (angle + speed * dt * 300) % 360;
    swirl.setAttribute("transform", "rotate(" + angle.toFixed(1) + ")");
    swirl.setAttribute("stroke-opacity", (0.3 * (1 - rest)).toFixed(2));

    var want = lerp(38, -4, Math.min(1, inside / N));
    want = lerp(want, 80, ease(rest));
    level += (want - level) * Math.min(1, dt * 2.6);
    var amp = 2.5 + Math.min(6, speed * 1.3);
    var ph = tsec * 3.4;
    var d = "M-90 " + (level + 120), sd = "";
    for (var x2 = -90; x2 <= 90; x2 += 10) {
      var y2 = level + Math.sin(x2 / 14 + ph) * amp + Math.sin(x2 / 7 - ph * 1.7) * amp * 0.35;
      d += " L" + x2 + " " + y2.toFixed(1);
      sd += (x2 === -90 ? "M" : " L") + x2 + " " + y2.toFixed(1);
    }
    waterPath.setAttribute("d", d + " L90 " + (level + 120) + "z");
    surface.setAttribute("d", sd);
    slosh.setAttribute("transform", "rotate(" + (Math.sin(tsec * 1.1) * (5 + speed * 5) + speed * 4 - lean * 14).toFixed(1) + ")");
    for (i = 0; i < foam.length; i++) {
      var fo = foam[i];
      fo.el.setAttribute("cx", fo.x);
      fo.el.setAttribute("cy", (level + Math.sin(fo.x / 14 + ph) * amp - 2).toFixed(1));
      fo.el.setAttribute("r", Math.max(0, fo.r * (1 - rest) + Math.sin(ph + i) * 0.8).toFixed(1));
    }
    for (i = 0; i < bubbles.length; i++) {
      var bb = bubbles[i];
      var cyc = (tsec * bb.sp / 100 + bb.off) % 1;
      bb.el.setAttribute("cx", (bb.x + Math.sin(tsec * 2 + i) * 3).toFixed(1));
      bb.el.setAttribute("cy", lerp(80, level - 4, cyc).toFixed(1));
      bb.el.setAttribute("r", bb.r);
      bb.el.setAttribute("stroke-opacity", ((1 - cyc) * 0.8 * (1 - rest)).toFixed(2));
    }
    for (i = 0; i < minis.length; i++) {
      var mm = minis[i];
      var shown = i < Math.round(inside * minis.length / N) ? 1 : 0;
      var ma = (angle * 1.3 + mm.ph * 57) * Math.PI / 180;
      mm.el.setAttribute("transform", "translate(" + (Math.cos(ma) * mm.rad).toFixed(1) + " " + (Math.sin(ma) * mm.rad).toFixed(1) + ") rotate(" + (angle * 2 + i * 40).toFixed(0) + ") scale(" + (0.6 + (i % 3) * 0.25) + ")");
      mm.el.setAttribute("opacity", (shown * 0.85 * (1 - rest)).toFixed(2));
    }

    // The clean photo slides out of the slot, settles with a small bounce, and develops.
    var pu = seg(p, 0.76, 0.9);
    var outp = back(pu);
    photo.style.transform = "translate3d(0," + lerp(-104, 0, outp).toFixed(1) + "%,0) rotate(" + (lerp(0, -2.5, smooth(pu))).toFixed(2) + "deg)";
    fog.style.opacity = (1 - smooth(seg(p, 0.84, 0.98))).toFixed(2);
    sunglow.setAttribute("r", (24 + 6 * Math.sin(tsec * 1.4) * seg(p, 0.9, 1)).toFixed(1));
  });
})();
