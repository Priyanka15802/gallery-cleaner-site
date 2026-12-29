// C41 draft 1, second round: the camera that washes. Our own code, no library.
// Chapters: the title; the cards gather round the camera; they are drawn into the lens
// and washed; the camera clicks; the clean photo comes out.
(function () {
  "use strict";
  if (!window.Story) return;
  var K = window.StoryKit, clamp = K.clamp, seg = K.seg, ease = K.ease, lerp = K.lerp, smooth = K.smooth;
  var NS = "http://www.w3.org/2000/svg";
  function $(id) { return document.getElementById(id); }

  var stage = document.querySelector(".stage");
  var cam = $("cam"), camBox = document.querySelector(".cam-box"), photo = $("photo"), fog = $("fog");
  var flyers = $("flyers"), halo = $("halo"), flash = $("flash");
  var waterPath = $("waterPath"), surface = $("surface"), foamG = $("foam"), slosh = $("slosh");
  var swirl = $("swirl"), bubblesG = $("bubbles"), tumble = $("tumble"), sunglow = $("sunglow");

  var kinds = [
    ["k-sun", "i-sun", "Good Morning"], ["k-night", "i-moon", "Good Night"], ["k-flower", "i-flower", "सुप्रभात"],
    ["k-tea", "i-tea", "Good Morning"], ["k-rose glitter", "i-rose", "Have a blessed day"], ["k-diya glitter", "i-diya", "Happy Diwali"],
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
      arrive: 0.1 + (i / N) * 0.17,           // when it joins the ring
      leave: 0.33 + (i / N) * 0.17,           // when it is drawn into the lens
      slot: (i / N) * Math.PI * 2 + rnd() * 0.2,
      ring: 0.92 + rnd() * 0.3,
      from: (i * 137.5) * Math.PI / 180,
      tilt: (rnd() - 0.5) * 30,
      spin: (rnd() - 0.5) * 720,
      bob: rnd() * 6.28,
      last: ""
    });
  }

  var foam = [], bubbles = [], minis = [];
  for (i = 0; i < 9; i++) { var c = document.createElementNS(NS, "circle"); foamG.appendChild(c); foam.push({ el: c, x: -70 + i * 17.5 + (i % 2) * 4, r: 7 + (i * 7) % 6 }); }
  for (i = 0; i < 10; i++) { var b = document.createElementNS(NS, "circle"); bubblesG.appendChild(b); bubbles.push({ el: b, x: -55 + ((i * 41) % 110), r: 2.5 + (i % 4) * 1.6, sp: 18 + (i * 13) % 26, off: i * 0.37 }); }
  var miniColors = ["#f6b96a", "#5a5e95", "#9ccfe7", "#b9d79f", "#f28db0", "#a42d5d", "#e6b84a"];
  for (i = 0; i < 12; i++) {
    var m = document.createElementNS(NS, "rect");
    m.setAttribute("width", "15"); m.setAttribute("height", "15"); m.setAttribute("x", "-7.5"); m.setAttribute("y", "-7.5"); m.setAttribute("rx", "3");
    m.setAttribute("fill", miniColors[i % miniColors.length]); m.setAttribute("opacity", "0");
    tumble.appendChild(m);
    minis.push({ el: m, rad: 22 + (i * 17) % 40, ph: i * 0.9 });
  }

  var angle = 0, speed = 0.5, level = 40, lastP = 0;

  window.Story(function (p, dt, now) {
    var W = stage.clientWidth, H = stage.clientHeight;
    var cx = camBox.offsetLeft, cy = camBox.offsetTop;           // the box is centred on these
    var cw = camBox.offsetWidth, chh = camBox.offsetHeight;
    var lx = cx, ly = cy - chh / 2 + chh * (166 / 340);          // the lens in the drawing
    var tsec = now / 1000;
    var dp = Math.abs(p - lastP);
    lastP = p;

    // The camera: turned at first, faces you as the washing starts, clicks, then lifts.
    var face = ease(seg(p, 0, 0.32));
    var click = Math.exp(-Math.pow((p - 0.7) / 0.012, 2));
    var lift = ease(seg(p, 0.77, 0.9));
    var ry = lerp(-28, 0, face) + lerp(0, 9, ease(seg(p, 0.56, 0.7))) * (1 - ease(seg(p, 0.72, 0.82))) + Math.sin(tsec * 0.6) * 1.6;
    var rx = lerp(12, 3, face) + Math.sin(tsec * 0.45) * 1.2;
    var sc = lerp(0.9, 1, face) * (1 - click * 0.035) * lerp(1, 0.9, lift);
    var ty = Math.sin(tsec * 0.8) * 4 - lift * chh * 0.32;
    cam.style.transform = "translateY(" + ty.toFixed(1) + "px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";
    flash.style.opacity = (click * 0.9).toFixed(2);
    flash.style.transform = "translate(-50%,-50%) scale(" + (0.6 + (1 - click) * 0.8 + seg(p, 0.7, 0.73) * 0.6).toFixed(3) + ")";
    halo.style.opacity = (seg(p, 0.68, 0.74) * (1 - seg(p, 0.74, 0.86)) * 0.9 + ease(seg(p, 0.86, 1)) * 0.5).toFixed(2);

    // The forwards: they gather into a ring, then are drawn into the lens one by one.
    var inside = 0, intake = 0;
    var rx0 = Math.min(W * 0.44, cw * 0.82), ry0 = chh * 0.68;
    var R = Math.max(W, H) * 0.8;
    var size = cards[0].el.offsetWidth || 70;
    var turn = tsec * 0.12 + p * 2.4;
    for (var i = 0; i < N; i++) {
      var c = cards[i];
      var a = ease(seg(p, c.arrive, c.arrive + 0.07));
      var l = seg(p, c.leave, c.leave + 0.07);
      var css;
      if (a <= 0 || l >= 1) {
        css = "o";
        if (l >= 1) inside++;
      } else {
        var ang = c.slot + turn;
        var ox = lx + Math.cos(ang) * rx0 * c.ring;
        var oy = ly + Math.sin(ang) * ry0 * c.ring + Math.sin(tsec * 1.3 + c.bob) * 5;
        var sx = lx + Math.cos(c.from) * R, sy = ly + Math.sin(c.from) * R;
        var x = lerp(sx, ox, a), y = lerp(sy, oy, a);
        var rot = c.tilt * a + (1 - a) * 90;
        var s = lerp(1.25, 1, a);
        var op = Math.min(1, a * 1.5);
        if (l > 0) {
          var e = l * l * (3 - 2 * l);
          e = e * e;
          // Spiral in: the angle keeps turning while the radius shrinks.
          var ang2 = ang + e * 2.2;
          var rr = 1 - e;
          x = lx + Math.cos(ang2) * rx0 * c.ring * rr;
          y = ly + Math.sin(ang2) * ry0 * c.ring * rr;
          rot = c.tilt + c.spin * e;
          s = lerp(1, 0.06, Math.pow(e, 1.3));
          op = l > 0.88 ? (1 - l) / 0.12 : 1;
          if (l > 0.6) intake++;
        }
        css = "translate(" + (x - size / 2).toFixed(1) + "px," + (y - size / 2).toFixed(1) + "px) rotate(" + rot.toFixed(1) + "deg) scale(" + s.toFixed(3) + ")|" + op.toFixed(2);
      }
      if (css !== c.last) {
        c.last = css;
        if (css === "o") c.el.style.opacity = "0";
        else { var parts = css.split("|"); c.el.style.transform = parts[0]; c.el.style.opacity = parts[1]; }
      }
    }

    // The drum: it turns faster while cards go in, and comes to rest after the click.
    var rest = seg(p, 0.6, 0.72);
    var target = (0.45 + intake * 0.8 + Math.min(3, dp * 700)) * (1 - rest * 0.95);
    speed += (target - speed) * Math.min(1, dt * 2.5);
    angle = (angle + speed * dt * 300) % 360;
    swirl.setAttribute("transform", "rotate(" + angle.toFixed(1) + ")");
    swirl.setAttribute("stroke-opacity", (0.3 * (1 - rest)).toFixed(2));

    var want = lerp(38, -4, Math.min(1, inside / N));
    want = lerp(want, 80, ease(rest));
    level += (want - level) * Math.min(1, dt * 3);
    var amp = 2.5 + Math.min(6, speed * 1.3);
    var ph = tsec * 3.6;
    var d = "M-90 " + (level + 120), sd = "";
    for (var x2 = -90; x2 <= 90; x2 += 10) {
      var y2 = level + Math.sin(x2 / 14 + ph) * amp + Math.sin(x2 / 7 - ph * 1.7) * amp * 0.35;
      d += " L" + x2 + " " + y2.toFixed(1);
      sd += (x2 === -90 ? "M" : " L") + x2 + " " + y2.toFixed(1);
    }
    waterPath.setAttribute("d", d + " L90 " + (level + 120) + "z");
    surface.setAttribute("d", sd);
    slosh.setAttribute("transform", "rotate(" + (Math.sin(tsec * 1.1) * (5 + speed * 5) + speed * 4).toFixed(1) + ")");
    for (i = 0; i < foam.length; i++) {
      var f = foam[i];
      f.el.setAttribute("cx", f.x);
      f.el.setAttribute("cy", (level + Math.sin(f.x / 14 + ph) * amp - 2).toFixed(1));
      f.el.setAttribute("r", Math.max(0, f.r * (1 - rest) + Math.sin(ph + i) * 0.8).toFixed(1));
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

    // The clean photo slides out of the slot and develops.
    var out = ease(seg(p, 0.77, 0.92));
    photo.style.transform = "translateY(" + lerp(-104, 0, out).toFixed(1) + "%) rotate(" + (lerp(0, -2.5, out)).toFixed(2) + "deg)";
    fog.style.opacity = (1 - smooth(seg(p, 0.86, 0.99))).toFixed(2);
    sunglow.setAttribute("r", (24 + 6 * Math.sin(tsec * 1.4) * seg(p, 0.9, 1)).toFixed(1));
    void clamp;
  });
})();
