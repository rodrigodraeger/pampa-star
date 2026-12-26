/* ============================================================================
   PAMPA STAR · LA INTRO NO QUEDA TAPADA POR SU PROPIO VELO

   Lo que estaba mal (visto el 26/dic): cada pantalla entra desde negro con un
   velo opaco que se va en un tween (piel_ui.js, entrarDesdeNegro). La intro
   corta cada plano con corteSeco(), que mata todos los tweens de la escena. La
   primera vez no se nota, porque mientras baja lo del opening el velo ya se
   fue. Con todo en memoria (VER INTRO por segunda vez) el primer corte llega
   dentro del mismo create(): el tween del velo moría recién nacido y la
   pantalla quedaba a oscuras los 19,5 segundos de los ocho planos.

   Corre el create() de verdad de intro.js con el velo de verdad de piel_ui.js
   y un reloj de mentira para los tweens:

     [1] VER INTRO con todo en memoria: ningún velo tapa los planos;
     [2] el toque apurado en la compuerta, antes de que termine el fundido;
     [3] sin cortes, el fundido de entrada corre entero y el velo se va solo;
     [4] al saltear, el fundido de salida llega al título aunque en el medio
         caigan los planos que quedaban agendados.

   Corré:  node phaser/test/intro_sin_velo.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RAIZ = path.join(__dirname, "..", "..");
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8"); }
function json(f) { return JSON.parse(leer(f)); }

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var BAL = json("phaser/data/balance.json"), POSES = json("data/poses_manifest.json"), CARAS = json("data/caras_manifest.json");
var C = require(path.join(RAIZ, "phaser/logic/carga.js"));

function emisor() {
  var ev = {};
  return {
    on: function (n, fn) { (ev[n] = ev[n] || []).push([fn, false]); return this; },
    once: function (n, fn) { (ev[n] = ev[n] || []).push([fn, true]); return this; },
    emit: function (n) { var l = ev[n] || []; ev[n] = l.filter(function (x) { return !x[1]; }); l.forEach(function (x) { x[0](); }); }
  };
}
function objeto(tipo) {
  var o = { type: tipo, width: 100, height: 100, active: true, alpha: 1, depth: 0, scale: 1 };
  ["setOrigin", "setScale", "setVisible", "setAngle", "setTint", "setStrokeStyle", "setScrollFactor", "setText",
    "lineStyle", "strokeRect", "fillStyle", "fillRect", "clear", "add", "removeAll", "beginPath", "moveTo", "lineTo", "strokePath"]
    .forEach(function (m) { o[m] = function () { return o; }; });
  o.setAlpha = function (a) { o.alpha = a; return o; };
  o.setDepth = function (d) { o.depth = d; return o; };
  o.destroy = function () { o.active = false; };
  return o;
}

/* una página abierta, con la intro y el velo del juego */
function abrir(op) {
  var X = { escenas: [], timers: [], tweens: [], velos: [], planos: [] };
  var W = {
    PF: { texto: "x", display: "x" }, PampaCarga: C, PampaRegistrarSW: function () { }, PampaCartel: { sacar: function () { } },
    PampaSFX: { unlock: function () { } }, addEventListener: function () { }
  };
  var ctx = {
    window: W, Phaser: { Scene: function () { } }, console: console, document: { addEventListener: function () { } }, navigator: {},
    localStorage: { getItem: function () { return null; }, setItem: function () { } }, setTimeout: setTimeout, clearTimeout: clearTimeout
  };
  vm.createContext(ctx);
  vm.runInContext(leer("phaser/scenes/piel_ui.js"), ctx, { filename: "piel_ui.js" });
  vm.runInContext(leer("phaser/scenes/intro.js"), ctx, { filename: "intro.js" });
  var reg = new Map([["balance", BAL], ["poses", POSES], ["caras", CARAS]].concat(op.registry || []));
  var s = Object.create(W.PampaIntro.prototype), P = W.PampaPielUI;
  ["cfgTransicion", "veloDeTransicion", "irA", "entrarDesdeNegro"].forEach(function (k) { s[k] = P[k]; });
  s.init();
  s.game = { registry: { get: function (k) { return reg.get(k); }, set: function (k, v) { reg.set(k, v); } } };
  s.load = emisor(); s.load.image = function () { }; s.load.start = function () { };
  s.textures = { exists: function () { return !!op.todoEnMemoria; } };
  s.add = {};
  ["container", "graphics", "image", "text"].forEach(function (t) { s.add[t] = function () { return objeto(t); }; });
  s.add.rectangle = function (x, y, w) { var o = objeto("rectangle"); if (w > 960) X.velos.push(o); return o; };   // el velo es el que mide de más
  s.tweens = {
    add: function (t) { t.de = t.targets.alpha; t.va = 0; X.tweens.push(t); return t; },
    killAll: function () { X.tweens = []; },
    killTweensOf: function (o) { X.tweens = X.tweens.filter(function (t) { return t.targets !== o; }); }
  };
  s.cameras = { main: { setBackgroundColor: function () { }, fadeOut: function () { } } };
  s.input = emisor(); s.input.keyboard = emisor();
  s.sys = { game: { device: { input: { touch: true } } } };
  s.time = { now: 0, delayedCall: function (ms, fn) { var t = { en: s.time.now + ms, fn: fn }; X.timers.push(t); return t; } };
  s.scene = { start: function (k) { X.escenas.push(k); } };
  s.pedirMusica = s.pantallaCompleta = function () { };
  s.registrarMusicaGlobal = function () { return 0; };
  s.calentarEnSegundoPlano = function () { return 0; };
  ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"].forEach(function (p) { s[p] = function () { X.planos.push(p); }; });
  /* pasa el tiempo: cada paso mueve los tweens (alpha) y dispara lo agendado */
  X.pasar = function (ms) {
    for (var fin = s.time.now + ms; s.time.now < fin;) {
      s.time.now += 20;
      X.tweens.slice().forEach(function (t) {
        if (X.tweens.indexOf(t) < 0) return;
        t.va = Math.min(t.duration, t.va + 20);
        if (t.alpha != null) t.targets.alpha = t.de + (t.alpha - t.de) * t.va / t.duration;
        if (t.va >= t.duration && t.repeat !== -1) { X.tweens.splice(X.tweens.indexOf(t), 1); if (t.onComplete) t.onComplete(); }
      });
      X.timers.filter(function (t) { return t.en <= s.time.now; }).forEach(function (t) { X.timers.splice(X.timers.indexOf(t), 1); t.fn(); });
    }
  };
  X.tapado = function () { return X.velos.filter(function (v) { return v.active && v.alpha > 0; }).length; };
  X.s = s;
  return X;
}
var ENTRADA = 240, PLANOS = BAL.intro.planos_ms.reduce(function (t, v) { return t + v; }, 0);

/* ---------- [1] VER INTRO CON TODO EN MEMORIA ---------- */
(function () {
  var V = abrir({ registry: [["introVista", true], ["introPedida", true]], todoEnMemoria: true });
  V.s.create();
  assert(V.velos.length === 1, "la intro entra con el velo de piel_ui.js (" + V.velos.length + ")");
  var peor = 0, vistos = 0;
  for (var t = 0; t < PLANOS; t += 500) { V.pasar(500); if (V.escenas.length) break; vistos++; peor = Math.max(peor, V.tapado()); }
  assert(V.planos.length === 8, "corren los ocho planos (" + V.planos.join(",") + ")");
  assert(vistos > 30 && peor === 0, "SÍNTOMA: con el opening en memoria, el velo de entrada no puede tapar ningún plano (" + peor + " velo encima en " + vistos + " miradas)");
  V.pasar(1500);
  assert(V.escenas.join() === "titulo", "y al terminar va al título una sola vez (" + V.escenas.join(",") + ")");
  console.log("[1] VER INTRO con todo en memoria: ocho planos sin velo encima y al título");
})();

/* ---------- [2] EL TOQUE APURADO EN LA COMPUERTA ---------- */
(function () {
  var A = abrir({ todoEnMemoria: true });
  A.s.create();
  A.pasar(60);   // menos que el fundido de entrada
  assert(A.tapado() === 1, "a los 60 ms el velo todavía se está yendo (" + A.tapado() + ")");
  A.s.input.emit("pointerup");
  A.pasar(400);
  assert(A.planos[0] === "p1", "el toque arranca el opening (" + A.planos.join(",") + ")");
  assert(A.tapado() === 0, "SÍNTOMA: tocar antes de que termine el fundido no deja el velo a medio irse (" + A.tapado() + ")");
  console.log("[2] tocar la compuerta antes de que termine el fundido: el opening arranca destapado");
})();

/* ---------- [3] SIN CORTES, EL FUNDIDO CORRE ENTERO ---------- */
(function () {
  var N = abrir({ todoEnMemoria: true });
  N.s.create();
  var antes = N.velos[0].alpha;
  N.pasar(100);
  var medio = N.velos[0].alpha;
  N.pasar(ENTRADA + 200);
  assert(antes === 1 && medio > 0 && medio < 1, "la entrada sigue siendo un fundido (de " + antes + " a " + medio.toFixed(2) + ")");
  assert(!N.velos[0].active, "y al terminar el velo se destruye solo");
  assert(N.planos.length === 0, "en la compuerta no corre ningún plano sin el toque");
  console.log("[3] en la compuerta el fundido de entrada corre entero");
})();

/* ---------- [4] SALTEAR ENTRE DOS PLANOS ---------- */
(function () {
  var S = abrir({ registry: [["introPedida", true]], todoEnMemoria: true });
  S.s.create();
  S.pasar(BAL.intro.planos_ms[0]);            // justo antes de que caiga el segundo plano (60 ms después)
  S.s.input.emit("pointerdown");
  S.pasar(1000);
  assert(S.escenas.join() === "titulo", "SÍNTOMA: el plano agendado que cae durante el fundido de salida no lo corta (" + S.escenas.join(",") + ")");
  assert(S.planos.join() === "p1", "y no se dibuja ningún plano más después de saltear (" + S.planos.join(",") + ")");
  console.log("[4] saltear entre dos planos llega al título");
})();

console.log(mal === 0 ? "\n✓ TODOS OK — " + ok + " asserts, 0 fallaron." : "\n✗ " + mal + " FALLARON (" + ok + " ok)");
process.exit(mal === 0 ? 0 : 1);
