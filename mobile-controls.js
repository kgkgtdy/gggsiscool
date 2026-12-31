(function () {
  var KEY = "gggs-mobile-controls";
  var SENS_KEY = "gggs-mobile-look";

  function sensitivity() {
    var v = window.gggsMobileLook;
    try { v = parseFloat(localStorage.getItem(SENS_KEY)) || v; } catch (e) {}
    return v || 0.5;
  }

  var CODES = {
    KeyW: ["w", 87], KeyA: ["a", 65], KeyS: ["s", 83], KeyD: ["d", 68], KeyE: ["e", 69], KeyQ: ["q", 81], KeyC: ["c", 67],
    ArrowUp: ["ArrowUp", 38], ArrowDown: ["ArrowDown", 40], ArrowLeft: ["ArrowLeft", 37], ArrowRight: ["ArrowRight", 39],
    Space: [" ", 32], ShiftLeft: ["Shift", 16], Escape: ["Escape", 27], Enter: ["Enter", 13],
    KeyR: ["r", 82], KeyV: ["v", 86], Digit1: ["1", 49], Digit2: ["2", 50], Digit3: ["3", 51], Digit4: ["4", 52], KeyL: ["l", 76], KeyC: ["c", 67], KeyN: ["n", 78], KeyJ: ["j", 74],
    Tab: ["Tab", 9], Delete: ["Delete", 46], KeyB: ["b", 66], KeyX: ["x", 88], KeyG: ["g", 71], KeyF: ["f", 70]
  };

  var WASD = { up: "KeyW", left: "KeyA", down: "KeyS", right: "KeyD" };
  var ARROWS = { up: "ArrowUp", left: "ArrowLeft", down: "ArrowDown", right: "ArrowRight" };

  function key(label, code, toggle) { return { label: label, code: code, toggle: !!toggle }; }
  function mouse(label, button, toggle) { return { label: label, mouse: button, toggle: !!toggle }; }
  function wheel(label, delta) { return { label: label, wheel: delta }; }

  var BALDI = { look: true, stick: WASD, buttons: [
    mouse("USE", 0), mouse("ITEM", 2), key("RUN", "ShiftLeft", true), key("BACK", "Space"),
    key("1", "Digit1"), key("2", "Digit2"), key("3", "Digit3"), key("II", "Escape")
  ] };

  var GMOD = { look: true, stick: WASD, buttons: [
    mouse("FIRE", 0), mouse("ALT", 2), key("JUMP", "Space"), key("RUN", "ShiftLeft", true), key("USE", "KeyE"), key("SPAWN", "KeyQ"),
    key("R", "KeyR"), key("NOCLIP", "KeyV"), wheel("\u25B2", -120), wheel("\u25BC", 120), key("II", "Escape")
  ] };

  var MOL = { look: true, stick: WASD, buttons: [
    mouse("FIRE", 0), mouse("ALT", 2), key("JUMP", "Space"), key("RUN", "ShiftLeft", true), key("USE", "KeyE"), key("TALK", "KeyT"),
    key("1", "Digit1"), key("SPAWN", "KeyQ"), wheel("\u25B2", -120), wheel("\u25BC", 120), key("II", "Escape")
  ] };

  var DREAM = { look: true, stick: WASD, buttons: [
    key("USE", "KeyE"), key("JUMP", "Space"), key("RUN", "ShiftLeft", true), key("NEW", "KeyN"),
    key("1", "Digit1"), key("2", "Digit2"), key("3", "Digit3"), key("4", "Digit4"), key("II", "Escape")
  ] };

  var LIMINAL = { look: true, stick: WASD, fakeLock: true, size: 48, columns: 4, buttons: [
    key("Use", "KeyE"), mouse("Place", 0), key("Shop", "Tab"), key("Run", "ShiftLeft", true),
    key("Belt", "KeyB"), key("Build", "KeyQ"), key("Rotate", "KeyR"), key("Pick up", "KeyX"),
    key("Doors", "KeyG"), key("Torch", "KeyF", true), key("Film", "KeyV"), key("Quests", "KeyJ"), key("Builder", "KeyL"), key("Crew", "KeyC"),
    key("1", "Digit1"), key("2", "Digit2"), key("3", "Digit3"), key("4", "Digit4")
  ] };

  function fakeLock(win, doc) {
    if (!win.matchMedia("(pointer: coarse)").matches) return function () {};
    var proto = win.Element.prototype, locked = null;
    var request = proto.requestPointerLock, exit = doc.exitPointerLock;
    var tell = function () { doc.dispatchEvent(new win.Event("pointerlockchange", { bubbles: true })); };
    Object.defineProperty(doc, "pointerLockElement", { configurable: true, get: function () { return locked; } });
    proto.requestPointerLock = function () { locked = this; win.setTimeout(tell, 0); };
    doc.exitPointerLock = function () { locked = null; win.setTimeout(tell, 0); };
    return function () {
      locked = null;
      tell();
      delete doc.pointerLockElement;
      proto.requestPointerLock = request;
      doc.exitPointerLock = exit;
    };
  }

  var PROFILES = {
    LiminalLine: LIMINAL,
    DreamThreshold: DREAM,
    GModRealistic: GMOD, GamersMod: GMOD, Molcity: MOL,
    Baldi69420: BALDI, BaldiWeb: BALDI, BirthdayBash: BALDI, ClassicRemastered: BALDI, ClassicRemasteredUnlocked: BALDI,
    Build: BALDI, BaldiPlus0147: BALDI, Baldi1999: BALDI, PrincipalsDay: BALDI, ffnkaeskjfhjsjhfas: BALDI, ffnkaeskjfhjsjhfasRemastered: BALDI, MinusB: BALDI, TheRook: BALDI, T3: BALDI, ConnecticutBackrooms: BALDI, MinusYellowDoorLock: BALDI,
    "67Plus1Minus1": BALDI, "67Plus1Minus1Realistic": BALDI,
    BaldiPortalGun: { look: true, stick: WASD, buttons: [
      mouse("BLUE", 0), mouse("ORANGE", 2), key("E", "KeyE"), key("Q", "KeyQ"), key("RUN", "ShiftLeft", true), key("JUMP", "Space"), key("II", "Escape")
    ] },
    "MC1.5.2": { look: true, stick: WASD, buttons: [
      mouse("HIT", 0), mouse("PLACE", 2), key("JUMP", "Space"), key("SNEAK", "ShiftLeft", true), key("INV", "KeyE"), key("DROP", "KeyQ"), key("II", "Escape")
    ] },
    GModStudio: { look: true, stick: WASD, buttons: [
      mouse("CAM", 2, true), key("UP", "KeyE"), key("DOWN", "KeyQ"), key("FAST", "ShiftLeft", true), key("DEL", "Delete"),
      wheel("\u25B2", -120), wheel("\u25BC", 120), key("II", "Escape")
    ] },
    DriftHunters: { stick: WASD, buttons: [key("DRIFT", "Space"), key("CAM", "KeyC")] },
    UphillBusSimulator3D: { stick: WASD, buttons: [key("BRAKE", "Space"), key("CAM", "KeyC")] },
    EuroCargo: { stick: WASD, buttons: [key("BRAKE", "Space"), key("CAM", "KeyC")] },
    OSOCOXmas: { stick: { left: "KeyA", right: "KeyD", down: "KeyS" }, buttons: [key("JUMP", "Space")] },
    Slope: { stick: { left: "ArrowLeft", right: "ArrowRight" }, buttons: [] },
    TunnelRush: { stick: { left: "ArrowLeft", right: "ArrowRight" }, buttons: [] },
    JellyTruck: { stick: ARROWS, buttons: [] },
    DuckLife4: { stick: ARROWS, buttons: [key("SPACE", "Space")] },
    bloxorz: { stick: ARROWS, buttons: [key("SWAP", "Space"), key("ENTER", "Enter")] },
    PacMan: { stick: ARROWS, buttons: [key("ENTER", "Enter")] }
  };

  var HAS = ("2048 PopcatClassic SubwaySurfersNY TombOfTheMask ItsAllGone ItsAllGoneRealistic PortalClicky SteezyStunter " +
    "OldestView HexGL MCPocketEdition GD FlappyBird ChromeDino SlingDrift BasketRandom EndlessTruck DeathRun3D " +
    "LabubuRidesACart ObbyTsunami bam DriveMad LoveTester Soundboard AIChat BabyMusical BloonsTD5 WhatTheDogDoin " +
    "infinite-craft CanelFNAF2 VerityAlwaysWins").split(" ");

  function enabled() {
    try { return localStorage.getItem(KEY) === "1"; } catch (e) { return !!window.gggsMobileControls; }
  }
  function setEnabled(on) {
    window.gggsMobileControls = on;
    try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {}
    scan();
  }

  var live = new Map();

  function toast(doc, text) {
    var t = doc.createElement("div");
    t.textContent = text;
    t.style.cssText = "position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:2147483647;background:rgba(0,0,0,.8);color:#fff;font:600 13px system-ui,sans-serif;padding:8px 14px;border-radius:999px;pointer-events:none;white-space:nowrap";
    doc.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3500);
  }

  async function detect(win, doc) {
    var text = "";
    var scripts = Array.from(doc.scripts);
    for (var i = 0; i < scripts.length; i++) {
      var s = scripts[i];
      if (!s.src) { text += s.textContent + "\n"; continue; }
      try {
        var r = await win.fetch(s.src);
        var t = await r.text();
        if (t.length < 4000000) text += t + "\n";
      } catch (e) {}
    }
    if (/nipplejs|TouchController|touch[-_ ]?controls|mobile[-_ ]?controls|virtual[-_ ]?(joystick|pad)|TouchScreenButton/i.test(text) ||
        doc.querySelector('[id*="joystick" i],[class*="joystick" i],[id*="touch-control" i],[class*="touch-control" i],[id*="dpad" i]')) return "has";
    if (/createUnityInstance|UnityLoader/.test(text)) return BALDI;
    if (doc.querySelector("ruffle-player,ruffle-embed,ruffle-object,embed[src$='.swf'],object[data$='.swf']")) return { stick: ARROWS, buttons: [key("SPACE", "Space")] };
    var wasd = /["']Key[WASD]["']|(keyCode|which)\s*===?\s*(87|65|83|68)\b/.test(text);
    var arrows = /["']Arrow(Up|Down|Left|Right)["']|(keyCode|which)\s*===?\s*(37|38|39|40)\b/.test(text);
    if (!wasd && !arrows) return null;
    var buttons = [];
    if (/["']Space["']|(keyCode|which)\s*===?\s*32\b/.test(text)) buttons.push(key("JUMP", "Space"));
    if (/["']Shift(Left|Right)?["']|(keyCode|which)\s*===?\s*16\b/.test(text)) buttons.push(key("SHIFT", "ShiftLeft", true));
    if (/["']KeyE["']|(keyCode|which)\s*===?\s*69\b/.test(text)) buttons.push(key("E", "KeyE"));
    return { stick: wasd ? WASD : ARROWS, buttons: buttons };
  }

  function build(frame, win, doc, profile) {
    var held = {}, mheld = {}, off = [], shown = true;
    if (profile.fakeLock) off.push(fakeLock(win, doc));

    function target() {
      var player = doc.querySelector("ruffle-player,ruffle-embed,ruffle-object");
      if (player) return (player.shadowRoot && player.shadowRoot.querySelector("canvas")) || player;
      return doc.querySelector("#unity-canvas,#canvas,canvas") || doc.body;
    }

    function sendKey(code, down) {
      if (!!held[code] === down) return;
      held[code] = down;
      var info = CODES[code];
      var ev = new win.KeyboardEvent(down ? "keydown" : "keyup", { key: info[0], code: code, bubbles: true, cancelable: true, composed: true });
      Object.defineProperty(ev, "keyCode", { get: function () { return info[1]; } });
      Object.defineProperty(ev, "which", { get: function () { return info[1]; } });
      target().dispatchEvent(ev);
    }

    var cached = null, pendingX = 0, pendingY = 0;
    var sens = sensitivity();

    function sendMouse(type, button, dx, dy) {
      if (!cached || !cached.isConnected) cached = target();
      var t = cached;
      var r = type !== "mousemove" && t.getBoundingClientRect ? t.getBoundingClientRect() : { left: 0, top: 0, width: win.innerWidth, height: win.innerHeight };
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      t.dispatchEvent(new win.MouseEvent(type, {
        bubbles: true, cancelable: true, composed: true, view: win, clientX: x, clientY: y, screenX: x, screenY: y,
        button: button, buttons: type === "mousedown" ? (button === 2 ? 2 : 1) : 0, movementX: dx || 0, movementY: dy || 0
      }));
    }

    var root = doc.createElement("div");
    root.id = "gggs-mobile-controls";
    root.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483646;pointer-events:none;font-family:system-ui,sans-serif;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none";

    var pad = doc.createElement("div");
    pad.style.cssText = "position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none";
    root.appendChild(pad);

    function press(el, start, move, end) {
      var id = null;
      el.style.pointerEvents = "auto";
      el.style.touchAction = "none";
      ["touchstart", "touchmove", "touchend", "touchcancel", "mousedown", "mouseup", "click", "contextmenu"].forEach(function (n) {
        el.addEventListener(n, function (e) { e.preventDefault(); e.stopPropagation(); }, { passive: false });
      });
      el.addEventListener("pointerdown", function (e) {
        e.preventDefault(); e.stopPropagation();
        if (id !== null) return;
        id = e.pointerId;
        try { el.setPointerCapture(id); } catch (err) {}
        var player = doc.querySelector("ruffle-player,ruffle-embed,ruffle-object");
        if (player) player.focus(); else win.focus();
        start(e);
      });
      el.addEventListener("pointermove", function (e) {
        e.stopPropagation();
        if (e.pointerId === id && move) move(e);
      });
      function up(e) {
        e.stopPropagation();
        if (e.pointerId !== id) return;
        id = null;
        end(e);
      }
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("lostpointercapture", up);
    }

    if (profile.stick) {
      var base = doc.createElement("div"), knob = doc.createElement("div");
      base.style.cssText = "position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:130px;height:130px;border-radius:50%;background:rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.55);box-sizing:border-box";
      knob.style.cssText = "position:absolute;left:37px;top:37px;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.75);pointer-events:none";
      base.appendChild(knob);
      var steer = function (e) {
        var r = base.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
        var len = Math.hypot(x, y);
        if (len > 1) { x /= len; y /= len; }
        knob.style.transform = "translate(" + x * 39 + "px," + y * 39 + "px)";
        var want = { up: y < -0.35, down: y > 0.35, left: x < -0.35, right: x > 0.35 };
        Object.keys(profile.stick).forEach(function (d) { sendKey(profile.stick[d], want[d]); });
      };
      press(base, steer, steer, function () {
        knob.style.transform = "";
        Object.keys(profile.stick).forEach(function (d) { sendKey(profile.stick[d], false); });
      });
      pad.appendChild(base);
    }

    var cluster = doc.createElement("div");
    cluster.dataset.cluster = "1";
    cluster.style.cssText = "position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:flex;flex-wrap:wrap-reverse;flex-direction:row-reverse;gap:8px;width:184px";
    var size = profile.size || 54;
    if (profile.columns) cluster.style.width = profile.columns * (size + 8) - 8 + "px";
    profile.buttons.forEach(function (b) {
      var el = doc.createElement("div");
      el.textContent = b.label;
      el.style.cssText = "width:" + size + "px;height:" + size + "px;text-align:center;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:11px;background:rgba(0,0,0,.45);border:2px solid rgba(255,255,255,.55);box-sizing:border-box";
      var paint = function (on) { el.style.background = on ? "rgba(255,255,255,.45)" : "rgba(0,0,0,.45)"; };
      press(el, function () {
        if (b.wheel) {
          paint(true);
          target().dispatchEvent(new win.WheelEvent("wheel", { bubbles: true, cancelable: true, composed: true, deltaY: b.wheel }));
          return;
        }
        if (b.mouse !== undefined && b.toggle) {
          var mon = !mheld[b.mouse];
          mheld[b.mouse] = mon;
          paint(mon);
          sendMouse(mon ? "mousedown" : "mouseup", b.mouse);
          return;
        }
        if (b.mouse !== undefined) { paint(true); sendMouse("mousedown", b.mouse); return; }
        if (b.toggle) { var on = !held[b.code]; sendKey(b.code, on); paint(on); return; }
        paint(true); sendKey(b.code, true);
      }, null, function () {
        if (b.wheel) { paint(false); return; }
        if (b.mouse !== undefined && b.toggle) return;
        if (b.mouse !== undefined) {
          paint(false); sendMouse("mouseup", b.mouse);
          if (b.mouse === 0) sendMouse("click", 0);
          return;
        }
        if (!b.toggle) { paint(false); sendKey(b.code, false); }
      });
      cluster.appendChild(el);
    });
    pad.appendChild(cluster);

    var scaled = [];
    function grow(el, origin) {
      el.style.transformOrigin = origin;
      scaled.push(el);
    }
    function fit() {
      var portrait = window.matchMedia("(orientation: portrait)").matches;
      var real = portrait ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
      var k = window.matchMedia("(pointer: coarse)").matches ? Math.max(1, Math.min(2.4, window.innerWidth / real)) : 1;
      scaled.forEach(function (el) { el.style.transform = "scale(" + k + ")"; });
      var slide = root.querySelector("[data-look]");
      if (slide) slide.style.top = "17%", slide.style.left = "8px";
    }

    function releaseAll() {
      Object.keys(held).forEach(function (c) { if (held[c]) sendKey(c, false); });
      Object.keys(mheld).forEach(function (m) { if (mheld[m]) { mheld[m] = false; sendMouse("mouseup", Number(m)); } });
    }

    var hide = doc.createElement("div");
    hide.textContent = "🎮";
    hide.style.cssText = "position:absolute;left:8px;top:8px;width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);font-size:19px";
    press(hide, function () {
      shown = !shown;
      releaseAll();
      pad.style.display = shown ? "" : "none";
      hide.style.opacity = shown ? "1" : ".45";
    }, null, function () {});
    root.appendChild(hide);

    if (profile.look) {
      var bar = doc.createElement("div");
      bar.style.cssText = "position:absolute;left:52px;top:8px;height:36px;display:flex;align-items:center;gap:8px;padding:0 10px;border-radius:10px;background:rgba(0,0,0,.45);color:#fff;font-weight:700;font-size:12px;pointer-events:auto";
      var slider = doc.createElement("input");
      slider.type = "range";
      slider.min = "0.05";
      slider.max = "3";
      slider.step = "0.05";
      slider.value = String(sensitivity());
      slider.style.cssText = "width:120px;margin:0";
      var readout = doc.createElement("span");
      readout.textContent = Number(slider.value).toFixed(2);
      slider.addEventListener("input", function () {
        sens = window.gggsMobileLook = Number(slider.value);
        try { localStorage.setItem(SENS_KEY, slider.value); } catch (e) {}
        readout.textContent = Number(slider.value).toFixed(2);
      });
      ["touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup", "mousedown", "mouseup", "click"].forEach(function (n) {
        bar.addEventListener(n, function (e) { e.stopPropagation(); });
      });
      bar.dataset.look = "1";
      grow(bar, "left top");
      bar.append("LOOK", slider, readout);
      pad.appendChild(bar);
    }
    doc.body.appendChild(root);

    function on(obj, name, fn, opts) {
      obj.addEventListener(name, fn, opts);
      off.push(function () { obj.removeEventListener(name, fn, opts); });
    }

    if (profile.stick) grow(base, "left bottom");
    grow(cluster, "right bottom");
    grow(hide, "left top");
    fit();
    on(win, "resize", fit);

    if (profile.look) {
      var opts = { capture: true, passive: false };
      var looks = new Map();
      var cursor = null;

      var mine = function (e) { return !root.contains(e.target) && e.target.tagName === "CANVAS"; };
      var block = function (e) {
        if (e.cancelable) e.preventDefault();
        e.stopImmediatePropagation();
      };
      var point = function (type, x, y, dx, dy, down) {
        if (!cached || !cached.isConnected) cached = target();
        cached.dispatchEvent(new win.MouseEvent(type, {
          bubbles: true, cancelable: true, composed: true, view: win, clientX: x, clientY: y, screenX: x, screenY: y,
          button: 0, buttons: down ? 1 : 0, movementX: dx, movementY: dy
        }));
      };

      on(doc, "touchstart", function (e) {
        if (!mine(e)) return;
        block(e);
        Array.from(e.changedTouches).forEach(function (t) {
          looks.set(t.identifier, { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, at: Date.now(), dragging: false });
        });
      }, opts);

      on(doc, "touchmove", function (e) {
        if (!mine(e)) return;
        block(e);
        Array.from(e.changedTouches).forEach(function (t) {
          var p = looks.get(t.identifier);
          if (!p) return;
          if (!p.dragging && Math.hypot(t.clientX - p.sx, t.clientY - p.sy) > 8) p.dragging = true;
          if (!p.dragging || !shown) return;
          if (!cursor) cursor = { x: p.x, y: p.y };
          pendingX += (t.clientX - p.x) * sens;
          pendingY += (t.clientY - p.y) * sens;
          p.x = t.clientX;
          p.y = t.clientY;
          var dx = Math.trunc(pendingX), dy = Math.trunc(pendingY);
          if (!dx && !dy) return;
          pendingX -= dx;
          pendingY -= dy;
          cursor.x += dx;
          cursor.y += dy;
          point("mousemove", cursor.x, cursor.y, dx, dy, false);
        });
      }, opts);

      var drop = function (e) {
        if (!mine(e)) return;
        block(e);
        Array.from(e.changedTouches).forEach(function (t) {
          var p = looks.get(t.identifier);
          if (!p) return;
          looks.delete(t.identifier);
          if (e.type !== "touchend" || p.dragging || Date.now() - p.at > 400) return;
          var x = t.clientX, y = t.clientY;
          cursor = { x: x, y: y };
          point("mousemove", x, y, 0, 0, false);
          point("mousedown", x, y, 0, 0, true);
          setTimeout(function () {
            point("mouseup", x, y, 0, 0, false);
            point("click", x, y, 0, 0, false);
          }, 90);
        });
      };
      on(doc, "touchend", drop, opts);
      on(doc, "touchcancel", drop, opts);
    }

    on(win, "blur", releaseAll);
    on(doc, "visibilitychange", releaseAll);
    on(doc, "fullscreenchange", function () {
      var full = doc.fullscreenElement;
      (full && full.tagName !== "CANVAS" ? full : doc.body).appendChild(root);
    });

    return function () {
      releaseAll();
      off.forEach(function (f) { f(); });
      root.remove();
    };
  }

  function drop(frame) {
    var state = live.get(frame);
    if (!state) return;
    live.delete(frame);
    try { if (state.remove) state.remove(); } catch (e) {}
  }

  async function attach(frame, doc, game) {
    var state = { doc: doc, remove: null };
    live.set(frame, state);
    var win = frame.contentWindow;
    var profile = HAS.indexOf(game) >= 0 ? "has" : PROFILES[game] || await detect(win, doc);
    if (live.get(frame) !== state || !enabled()) return;
    if (profile === "has") toast(doc, "Mobile Controls: this game already has them");
    else if (profile) state.remove = build(frame, win, doc, profile);
  }

  function scan() {
    live.forEach(function (state, frame) {
      var doc = null;
      try { doc = frame.contentDocument; } catch (e) {}
      if (!enabled() || !frame.isConnected || doc !== state.doc) drop(frame);
    });
    if (!enabled()) return;
    document.querySelectorAll("iframe.game-frame[data-gggs-game]").forEach(function (frame) {
      if (live.has(frame)) return;
      var doc = null;
      try { doc = frame.contentDocument; } catch (e) {}
      if (!doc || !doc.body || doc.readyState === "loading" || !frame.srcdoc || !doc.body.childElementCount) return;
      attach(frame, doc, frame.dataset.gggsGame);
    });
  }

  window.gggsMobile = { enabled: enabled, set: setEnabled };
  setInterval(scan, 600);
})();
