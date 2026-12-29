// C41, the first page: what moves it. Our own code, no library.
// One number, the story's progress from 0 to 1, drives the scene and the words alike.
// It follows the scroll on a spring that never overshoots, so motion starts softly,
// glides, and comes to rest without a jolt. Its speed is handed to the scene too,
// so things can lean and splash a little while you scroll.
(function () {
  "use strict";
  var root = document.documentElement;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function out(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }            // fast, then a long soft landing
  function back(t) { var c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } // lands with a small bounce
  function lerp(a, b, t) { return a + (b - a) * t; }

  window.StoryKit = { clamp: clamp, seg: seg, smooth: smooth, ease: ease, out: out, back: back, lerp: lerp };

  window.Story = function (render) {
    if (!root.classList.contains("move")) return;
    var story = document.querySelector(".story");
    var stage = story.querySelector(".stage");
    var caps = Array.prototype.slice.call(story.querySelectorAll(".cap"));
    var rail = document.createElement("div");
    rail.className = "rail";
    rail.setAttribute("aria-hidden", "true");
    var fill = document.createElement("b");
    rail.appendChild(fill);
    stage.appendChild(rail);

    // Each word sits in a small window of its own and slides up into view, like a line of
    // type coming up, rather than fading over the scene. Screen readers get the whole
    // sentence from the heading or paragraph the words came from.
    var chapters = caps.map(function (cap) {
      var words = [];
      Array.prototype.forEach.call(cap.querySelectorAll("h1, h2, p"), function (el) {
        if (el.closest(".keep")) return; // the line on the app, or the store's button: left whole
        var text = el.textContent;
        el.setAttribute("aria-label", text);
        el.textContent = "";
        text.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(" ")); return; }
          var m = document.createElement("span");
          m.className = "m";
          m.setAttribute("aria-hidden", "true");
          var w = document.createElement("span");
          w.className = "w";
          w.textContent = part;
          m.appendChild(w);
          el.appendChild(m);
          words.push(w);
        });
      });
      var a = parseFloat(cap.getAttribute("data-in")), b = parseFloat(cap.getAttribute("data-out"));
      return { cap: cap, keep: cap.querySelector(".keep"), words: words, a: a, b: b, first: a <= 0, last: b >= 1, centre: (a + b) / 2, cache: [], shown: null };
    });

    var top0 = 0, span = 1;
    function measure() {
      top0 = story.getBoundingClientRect().top + scrollY;
      span = Math.max(1, story.offsetHeight - innerHeight);
    }
    measure();
    addEventListener("resize", measure);
    addEventListener("load", measure);

    var x = -1, v = 0, lastNow = 0, lastScroll = 0, touching = false, settled = true;
    addEventListener("scroll", function () { lastScroll = performance.now(); settled = false; }, { passive: true });
    addEventListener("touchstart", function () { touching = true; }, { passive: true });
    addEventListener("touchend", function () { touching = false; lastScroll = performance.now(); }, { passive: true });
    addEventListener("wheel", function () { lastScroll = performance.now(); }, { passive: true });

    var D = 0.028; // how long, in story progress, a chapter's words take to arrive or leave

    function words(p) {
      for (var c = 0; c < chapters.length; c++) {
        var ch = chapters[c];
        var from = ch.first ? -1 : ch.a - D * 0.45;
        var to = ch.last ? 2 : ch.b + D * 0.5;
        var visible = p > from && p < to;
        if (!visible && ch.shown === false) continue;
        if (visible !== ch.shown) { ch.shown = visible; ch.cap.style.visibility = visible ? "visible" : "hidden"; }
        if (!visible) continue;
        if (ch.keep) {
          // What is kept whole leaves with the words, softly, instead of word by word.
          var g = ch.last ? 0 : ease(seg(p, ch.b - D * 0.1, ch.b + D * 0.5));
          var k2 = g.toFixed(3);
          if (ch.keepCache !== k2) {
            ch.keepCache = k2;
            ch.keep.style.opacity = (1 - g).toFixed(3);
            ch.keep.style.transform = g ? "translate3d(0," + (-g * 28).toFixed(1) + "px,0)" : "";
          }
        }
        var n = ch.words.length;
        for (var i = 0; i < n; i++) {
          var k = n > 1 ? i / (n - 1) : 0;
          // In: each word a little after the one before. Out: all of them, quickly, upwards.
          var inn = ch.first ? 1 : out(seg(p, ch.a - D * 0.45 + k * D * 0.55, ch.a + D * 0.15 + k * D * 0.55));
          var gone = ch.last ? 0 : ease(seg(p, ch.b - D * 0.1 + k * D * 0.15, ch.b + D * 0.35 + k * D * 0.15));
          var y = (1 - inn) * 108 - gone * 108;
          var css = y.toFixed(1);
          if (ch.cache[i] === css) continue;
          ch.cache[i] = css;
          ch.words[i].style.transform = "translate3d(0," + css + "%,0)";
        }
      }
    }

    function frame(now) {
      var dt = lastNow ? Math.min(0.064, (now - lastNow) / 1000) : 0.016;
      lastNow = now;
      var target = clamp((scrollY - top0) / span, 0, 1);
      if (x < 0) x = target;
      // A critically damped spring, in small steps so that it stays steady on a slow phone.
      var K = 110, C = 2 * Math.sqrt(K);
      for (var t = dt; t > 0; t -= 0.008) {
        var h = Math.min(0.008, t);
        v += (K * (target - x) - C * v) * h;
        x += v * h;
      }
      if (Math.abs(target - x) < 0.00002 && Math.abs(v) < 0.0002) { x = target; v = 0; }

      // When the finger has stopped close to the middle of a chapter, settle into it.
      if (!settled && !touching && now - lastScroll > 280) {
        settled = true;
        var best = null;
        for (var c = 1; c < chapters.length - 1; c++) {
          var d = chapters[c].centre - target;
          if (Math.abs(d) < 0.035 && (best === null || Math.abs(d) < Math.abs(best))) best = d;
        }
        if (best !== null && Math.abs(best) > 0.004) scrollTo({ top: top0 + (target + best) * span, behavior: "smooth" });
      }

      var r = stage.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        words(x);
        fill.style.transform = "scaleY(" + x.toFixed(4) + ")";
        render(x, dt, now, v);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})();
