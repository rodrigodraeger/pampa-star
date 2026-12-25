/* ============================================================================
   PAMPA STAR · phaser/test/jugadora_en_el_quite.test.js

   SÍNTOMA (24/dic, jugado con JUGADORA): en el quite, el bloqueo y la barrera
   del tiro libre salía un varón. Las poses del rival (barrida, bloqueo) se
   visten con la camiseta de tu equipo, y la copia vestida se pedía por el id
   de la pose y no por el dibujo que correspondía al género.

   [1] con jugadora, la vestida sale del dibujo de mujer; con varón, las
       claves de siempre
   [2] el partido pide al hilo aparte esas mismas claves
   [3] el 4 dibujado se borra con la medida de cada dibujo
   [4] el cartel de la falta dice "de la 4", también en mayúsculas

   Corré:  node phaser/test/jugadora_en_el_quite.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RAIZ = path.join(__dirname, "..", "..");
var PM = require("./_partido_de_mentira.js");
function json(p) { return JSON.parse(fs.readFileSync(path.join(RAIZ, p), "utf8")); }
var MAN = json("data/poses_manifest.json"), CM = json("data/caras_manifest.json");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function partido(genero) {
  var E = PM.escena({ mixins: ["phaser/scenes/cine_arte.js"], logica: ["phaser/logic/ambiente.js", "phaser/logic/vestir.js", "phaser/logic/avatar.js"] });
  var s = E.s, V = E.W.PampaVestir, suf = genero === "jugadora" ? "__jugadora" : "", texturas = {};
  var pedidos = [];
  E.W.PampaVestidas = {
    vestirYa: function (g, id, d) { var k = V.claveVestida(id, d); texturas[k] = true; return k; },
    preparar: function (g, pares) { pedidos = pares; return pares.length; }
  };
  s.game = { registry: { get: function (k) { return k === "poses" ? MAN : k === "caras" ? CM : k === "genero" ? genero : null; } } };
  s.textures = { exists: function (k) { return !!texturas[k]; } };
  s.poseKey = function (id) { return "pose_" + id + suf; };
  s.st = { mios: [{ esVos: true, look: { tCam: 0 } }] };
  return { s: s, pedidos: function () { return pedidos; } };
}

["jugador", "jugadora"].forEach(function (genero) {
  var P = partido(genero), suf = genero === "jugadora" ? "__jugadora" : "";
  P.s.pedirVestidas();
  ["barrida", "bloqueo"].forEach(function (id) {
    var clave = "poseE_" + id + suf + "_4fc3f7";
    assert(P.s.poseDelEquipo(id) === clave, "[1] " + genero + ", " + id + ": " + P.s.poseDelEquipo(id));
    assert(P.pedidos().some(function (p) { return p.clave === clave && p.id === id + suf; }), "[2] " + genero + ", " + id + ": pedida al hilo aparte con la clave que se usa");
  });
});

/* [3] vestidas_ui.js, con una pose de mentira y las cuentas del borrado anotadas */
var borrados = [];
var ctx = {
  console: console, setTimeout: setTimeout, clearTimeout: clearTimeout,
  document: { createElement: function () { return { getContext: function () { return { drawImage: function () { }, getImageData: function (x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; } }; } }; } }
};
ctx.window = ctx;
ctx.PampaVestir = Object.assign({}, require("../logic/vestir.js"), { vestir: function () { return { m: null }; } });
ctx.PampaHalo = { cajaDeNumero: function (n) { return n.caja; }, borrarNumero: function (d, w, h, caja) { borrados.push(caja); } };
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, "phaser/scenes/vestidas_ui.js"), "utf8"), ctx);
var hechas = {};
var game = {
  registry: { get: function (k) { return k === "poses" ? MAN : null; } },
  textures: {
    exists: function (k) { return /^pose_/.test(k) || !!hechas[k]; }, get: function () { return { getSourceImage: function () { return { width: 90, height: 68 }; } }; },
    createCanvas: function (k) { hechas[k] = true; return { getContext: function () { return { putImageData: function () { } }; }, refresh: function () { } }; }, remove: function () { }
  }
};
var B = MAN.poses.barrida;
assert(ctx.PampaVestidas.vestirYa(game, "barrida", "#4fc3f7") === "poseE_barrida_4fc3f7" && borrados[0] === B.numero.caja, "[3] el varón, con su medida");
assert(ctx.PampaVestidas.vestirYa(game, "barrida__jugadora", "#4fc3f7") === "poseE_barrida__jugadora_4fc3f7" && borrados[1] === B.numero_jugadora.caja, "[3] la jugadora, con la suya: el 4 está más abajo");
assert(ctx.PampaVestidas.vestirYa(game, "bloqueo__jugadora", "#4fc3f7") && borrados.length === 2, "[3] el bloqueo no trae número");

/* [4] el cartel de esa misma falta, en mayúsculas */
var G = require("../logic/genero.js");
assert(G.feminizar("¡FALTA DEL 4 MICA SOBRE EL 9 MARTINA S.!") === "¡FALTA DE LA 4 MICA SOBRE LA 9 MARTINA S.!", "[4] " + G.feminizar("¡FALTA DEL 4 MICA SOBRE EL 9 MARTINA S.!"));
assert(G.feminizar("SE LA SACÓ AL 9 · AL 76%") === "SE LA SACÓ A LA 9 · AL 76%", "[4] el porcentaje no es una camiseta");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
