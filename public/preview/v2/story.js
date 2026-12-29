// C41 drafts, second round: what the three pages share. Our own code, no library.
// One number, the story's progress from 0 to 1, drives the scene and the words alike.
// It follows the scroll with a soft lag, so a jerky finger still gives smooth motion,
// and when the finger stops near a chapter, the page settles into that chapter.
(function () {
  "use strict";
  var root = document.documentElement;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  window.StoryKit = { clamp: clamp, seg: seg, smooth: smooth, ease: ease, lerp: lerp };

  window.Story = function (render) {
    if (!root.classList.contains("move")) return;
    var story = document.querySelector(".story");
    var stage = story.querySelector(".stage");
    var caps = Array.prototype.slice.call(story.querySelectorAll(".cap"));
    var rail = document.createElement("div");
    rail.className = "rail";
    rail.setAttribute("aria-hidden", "true");
    stage.appendChild(rail);

    // Each chapter's words are split, so they can rise one after another.
    var chapters = caps.map(function (cap, n) {
      var words = [];
      Array.prototype.forEach.call(cap.querySelectorAll("h1, h2, p"), function (el) {
        var text = el.textContent;
        el.textContent = "";
        text.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement("span");
          w.className = "w";
          w.textContent = part;
          el.appendChild(w);
          words.push(w);
        });
      });
      var dot = document.createElement("i");
      rail.appendChild(dot);
      return {
        cap: cap, words: words, dot: dot,
        a: n === 0 ? -1 : parseFloat(cap.getAttribute("data-in")),
        b: n === caps.length - 1 ? 2 : parseFloat(cap.getAttribute("data-out")),
        centre: (parseFloat(cap.getAttribute("data-in")) + parseFloat(cap.getAttribute("data-out"))) / 2,
        last: [], shown: null
      };
    });

    var top0 = 0, span = 1;
    function measure() {
      top0 = story.getBoundingClientRect().top + scrollY;
      span = Math.max(1, story.offsetHeight - innerHeight);
    }
    measure();
    addEventListener("resize", measure);

    var sp = -1, lastNow = 0, lastScroll = 0, touching = false, settled = true;
    addEventListener("scroll", function () { lastScroll = performance.now(); settled = false; }, { passive: true });
    addEventListener("touchstart", function () { touching = true; }, { passive: true });
    addEventListener("touchend", function () { touching = false; lastScroll = performance.now(); }, { passive: true });

    var F = 0.03; // how long a chapter's words take to come and go, in story progress

    function words(sp) {
      for (var c = 0; c < chapters.length; c++) {
        var ch = chapters[c];
        var visible = sp > ch.a - F * 0.5 && sp < ch.b + F * 0.45;
        if (!visible && ch.shown === false) continue;
        ch.shown = visible;
        ch.cap.style.opacity = visible ? "1" : "0";
        // The old words leave quickly; the new ones only start once the old are half gone.
        var out = smooth(seg(sp, ch.b - F * 0.2, ch.b + F * 0.45));
        var n = ch.words.length;
        for (var i = 0; i < n; i++) {
          var k = n > 1 ? i / (n - 1) : 0;
          var inn = ease(seg(sp, ch.a - F * 0.5 + k * F * 0.5, ch.a + k * F * 0.5));
          var css = visible ? ((1 - inn) * 0.55 - out * 0.45).toFixed(3) + "|" + (inn * (1 - out)).toFixed(3) : "x";
          if (ch.last[i] === css) continue;
          ch.last[i] = css;
          var w = ch.words[i];
          if (css === "x") { w.style.opacity = "0"; continue; }
          var parts = css.split("|");
          w.style.transform = "translateY(" + parts[0] + "em)";
          w.style.opacity = parts[1];
        }
        ch.dot.className = sp >= ch.a && sp < ch.b ? "on" : "";
      }
    }

    function frame(now) {
      var dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
      lastNow = now;
      var r = stage.getBoundingClientRect();
      var target = clamp((scrollY - top0) / span, 0, 1);
      if (sp < 0) sp = target;
      // The soft lag: the scene catches up with the scroll in about a third of a second.
      sp += (target - sp) * (1 - Math.exp(-dt / 0.16));
      if (Math.abs(target - sp) < 0.00005) sp = target;

      // Settle into the nearest chapter when the finger has stopped close to it.
      if (!settled && !touching && now - lastScroll > 260) {
        settled = true;
        var best = null;
        for (var c = 1; c < chapters.length - 1; c++) {
          var d = chapters[c].centre - target;
          if (Math.abs(d) < 0.03 && (!best || Math.abs(d) < Math.abs(best))) best = d;
        }
        if (best && Math.abs(best) > 0.004) scrollTo({ top: top0 + (target + best) * span, behavior: "smooth" });
      }

      if (r.bottom > 0 && r.top < innerHeight) {
        words(sp);
        render(sp, dt, now);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})();
