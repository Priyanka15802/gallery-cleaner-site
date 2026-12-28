// C41 draft 1: the camera that washes. Our own code, no library.
// Everything follows the scroll, so going back plays it backwards.
(function () {
  "use strict";
  if (!document.documentElement.classList.contains("move")) return;

  var story = document.querySelector(".story");
  var cam = document.getElementById("cam");
  var photo = document.getElementById("photo");
  var fog = document.getElementById("fog");
  var flyers = document.getElementById("flyers");
  var waterPath = document.getElementById("waterPath");
  var surface = document.getElementById("surface");
  var foamG = document.getElementById("foam");
  var slosh = document.getElementById("slosh");
  var swirl = document.getElementById("swirl");
  var bubblesG = document.getElementById("bubbles");
  var tumble = document.getElementById("tumble");
  var sunglow = document.getElementById("sunglow");
  var NS = "http://www.w3.org/2000/svg";

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // The forwards. Invented cards, in the look of the app's own pictures.
  var kinds = [
    ["k-sun", "i-sun", "Good Morning"], ["k-night", "i-moon", "Good Night"], ["k-flower", "i-flower", "सुप्रभात"],
    ["k-tea", "i-tea", "Good Morning"], ["k-rose glitter", "i-rose", "Have a blessed day"], ["k-diya glitter", "i-diya", "Happy Diwali"],
    ["k-gold glitter", "i-flower", "शुभ प्रभात"], ["k-copy", "i-tea", "Good Morning"], ["k-sun", "i-sun", "सुप्रभात"],
    ["k-night", "i-moon", "शुभ रात्रि"], ["k-rose", "i-rose", "Good Morning"], ["k-tea", "i-tea", "Good Morning"]
  ];
  var COUNT = 26;
  var cards = [];
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  for (var i = 0; i < COUNT; i++) {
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
    var start = 0.06 + (i / COUNT) * 0.56 + rnd() * 0.03;
    cards.push({
      el: el,
      a: start,
      b: start + 0.1 + rnd() * 0.05,
      ang: (i * 137.5 + rnd() * 30) * Math.PI / 180,
      bend: (rnd() - 0.5) * 1.6,
      spin: (rnd() - 0.5) * 900,
      r0: (rnd() - 0.5) * 40,
      last: ""
    });
  }

  // Foam and bubbles in the glass.
  var foam = [];
  for (i = 0; i < 9; i++) {
    var c = document.createElementNS(NS, "circle");
    foamG.appendChild(c);
    foam.push({ el: c, x: -70 + i * 17.5 + (i % 2) * 4, r: 7 + (i * 7) % 6 });
  }
  var bubbles = [];
  for (i = 0; i < 10; i++) {
    var b = document.createElementNS(NS, "circle");
    bubblesG.appendChild(b);
    bubbles.push({ el: b, x: -55 + ((i * 41) % 110), r: 2.5 + (i % 4) * 1.6, sp: 18 + (i * 13) % 26, off: i * 0.37 });
  }
  // Small cards turning inside the drum, one for each forward that went in.
  var minis = [];
  var miniColors = ["#f6b96a", "#5a5e95", "#9ccfe7", "#b9d79f", "#f28db0", "#a42d5d", "#e6b84a"];
  for (i = 0; i < 12; i++) {
    var m = document.createElementNS(NS, "rect");
    m.setAttribute("width", "15");
    m.setAttribute("height", "15");
    m.setAttribute("x", "-7.5");
    m.setAttribute("y", "-7.5");
    m.setAttribute("rx", "3");
    m.setAttribute("fill", miniColors[i % miniColors.length]);
    m.setAttribute("opacity", "0");
    tumble.appendChild(m);
    minis.push({ el: m, rad: 22 + (i * 17) % 40, ph: i * 0.9 });
  }

  var vw = 0, vh = 0, lensX = 0, lensY = 0, top0 = 0, span = 1;
  function measure() {
    vw = innerWidth;
    vh = innerHeight;
    var r = story.getBoundingClientRect();
    top0 = r.top + scrollY;
    span = Math.max(1, story.offsetHeight - vh);
  }
  var stageEl = document.querySelector(".stage");
  var camBox = document.querySelector(".cam-box");
  function findLens() {
    var st = stageEl.getBoundingClientRect();
    // The lens sits at (200,166) of the camera's 400 x 340 drawing.
    lensX = camBox.offsetLeft;
    lensY = camBox.offsetTop - camBox.offsetHeight / 2 + camBox.offsetHeight * (166 / 340);
    return st.bottom > 0 && st.top < vh;
  }

  var angle = 0, lastNow = 0, lastP = -1, speed = 0.6, level = 30;

  function frame(now) {
    var dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
    lastNow = now;
    if (!findLens()) { requestAnimationFrame(frame); return; }
    var p = clamp((scrollY - top0) / span, 0, 1);
    var dp = lastP < 0 ? 0 : Math.abs(p - lastP);
    lastP = p;

    // The camera turns as you scroll, and floats a little.
    var ry = lerp(-30, 10, ease(seg(p, 0, 0.9))) + Math.sin(now / 1700) * 2;
    var rx = lerp(14, 2, ease(seg(p, 0, 0.6))) + Math.sin(now / 2300) * 1.5;
    var kick = Math.exp(-Math.pow((p - 0.74) / 0.012, 2)) * 3; // the click
    var sc = lerp(0.86, 1, ease(seg(p, 0, 0.2))) - kick * 0.01;
    cam.style.transform = "translateY(" + (Math.sin(now / 1300) * 4).toFixed(1) + "px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";

    // Forwards fly in, pulled faster near the end like water down a drain.
    var intake = 0, inside = 0;
    var R = Math.max(vw, vh) * 0.75;
    var cw = cards[0].el.offsetWidth || 100;
    for (var i = 0; i < COUNT; i++) {
      var c = cards[i];
      var u = seg(p, c.a, c.b);
      var css;
      if (u <= 0 || u >= 1) {
        css = "o";
        if (u >= 1) inside++;
      } else {
        var e = u * u * (3 - 2 * u);
        e = e * e;
        var sx = lensX + Math.cos(c.ang) * R, sy = lensY + Math.sin(c.ang) * R * 0.9;
        var cx = lerp(sx, lensX, 0.5) + Math.sin(c.ang) * R * 0.45 * c.bend;
        var cy = lerp(sy, lensY, 0.5) - Math.cos(c.ang) * R * 0.45 * c.bend;
        var x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * cx + e * e * lensX;
        var y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * cy + e * e * lensY;
        var s = lerp(1, 0.05, Math.pow(e, 1.6));
        var rot = c.r0 + c.spin * e;
        var op = u > 0.9 ? (1 - u) / 0.1 : Math.min(1, u * 6);
        if (u > 0.75) intake += 1;
        css = "translate(" + (x - cw / 2).toFixed(1) + "px," + (y - cw / 2).toFixed(1) + "px) rotate(" + rot.toFixed(1) + "deg) scale(" + s.toFixed(3) + ")|" + op.toFixed(2);
      }
      if (css !== c.last) {
        c.last = css;
        if (css === "o") c.el.style.opacity = "0";
        else {
          var parts = css.split("|");
          c.el.style.transform = parts[0];
          c.el.style.opacity = parts[1];
        }
      }
    }

    // The drum: faster while cards go in and while you scroll, calm after the click.
    var done = seg(p, 0.72, 0.8);
    var target = (0.5 + intake * 0.9 + Math.min(4, dp * 900)) * (1 - done * 0.92);
    speed += (target - speed) * Math.min(1, dt * 3);
    angle = (angle + speed * dt * 300) % 360;
    swirl.setAttribute("transform", "rotate(" + angle.toFixed(1) + ")");
    swirl.setAttribute("stroke-opacity", (0.28 * (1 - done)).toFixed(2));

    // Water rises with what went in, and drains after the click.
    var want = lerp(34, -6, Math.min(1, inside / COUNT)) ;
    want = lerp(want, 78, done);
    level += (want - level) * Math.min(1, dt * 2.5);
    var amp = 3 + Math.min(6, speed * 1.2);
    var ph = now / 260;
    var d = "M-90 " + (level + 120);
    var sd = "";
    for (var x = -90; x <= 90; x += 10) {
      var y = level + Math.sin(x / 14 + ph) * amp + Math.sin(x / 7 - ph * 1.7) * amp * 0.35;
      d += " L" + x + " " + y.toFixed(1);
      sd += (x === -90 ? "M" : " L") + x + " " + y.toFixed(1);
    }
    d += " L90 " + (level + 120) + "z";
    waterPath.setAttribute("d", d);
    surface.setAttribute("d", sd);
    var tilt = Math.sin(now / 900) * (6 + speed * 5) + speed * 4;
    slosh.setAttribute("transform", "rotate(" + tilt.toFixed(1) + ")");
    for (i = 0; i < foam.length; i++) {
      var f = foam[i];
      var fy = level + Math.sin(f.x / 14 + ph) * amp - 2;
      f.el.setAttribute("cx", f.x);
      f.el.setAttribute("cy", fy.toFixed(1));
      f.el.setAttribute("r", (f.r * (1 - done * 0.8) + Math.sin(ph + i) * 0.8).toFixed(1));
    }
    var tsec = now / 1000;
    for (i = 0; i < bubbles.length; i++) {
      var bb = bubbles[i];
      var cyc = (tsec * bb.sp / 100 + bb.off) % 1;
      var by = lerp(80, level - 4, cyc);
      bb.el.setAttribute("cx", (bb.x + Math.sin(tsec * 2 + i) * 3).toFixed(1));
      bb.el.setAttribute("cy", by.toFixed(1));
      bb.el.setAttribute("r", bb.r);
      bb.el.setAttribute("stroke-opacity", ((1 - cyc) * 0.8 * (1 - done)).toFixed(2));
    }
    for (i = 0; i < minis.length; i++) {
      var mm = minis[i];
      var shown = i < Math.round(inside * minis.length / COUNT) ? 1 : 0;
      var a = (angle * 1.3 + mm.ph * 57) * Math.PI / 180;
      mm.el.setAttribute("transform", "translate(" + (Math.cos(a) * mm.rad).toFixed(1) + " " + (Math.sin(a) * mm.rad).toFixed(1) + ") rotate(" + (angle * 2 + i * 40).toFixed(0) + ") scale(" + (0.6 + (i % 3) * 0.25) + ")");
      mm.el.setAttribute("opacity", (shown * 0.85 * (1 - done)).toFixed(2));
    }

    // The clean photo comes out of the slot and develops.
    var out = ease(seg(p, 0.76, 0.9));
    photo.style.transform = "translateY(" + lerp(-104, 0, out).toFixed(1) + "%)";
    fog.style.opacity = (1 - ease(seg(p, 0.84, 0.98))).toFixed(2);
    sunglow.setAttribute("r", (24 + 8 * Math.sin(now / 700) * seg(p, 0.9, 1)).toFixed(1));

    requestAnimationFrame(frame);
  }

  // Pause when the page is hidden; measure again when the phone turns.
  addEventListener("resize", measure);
  addEventListener("orientationchange", function () { setTimeout(measure, 300); });
  measure();
  requestAnimationFrame(frame);
})();
