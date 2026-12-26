/* ============================================================================
   PAMPA STAR · EN LA BARRERA 3D CADA QUIEN TIENE SU CARA
   (scenes/figuras3d.js)

   Visto el 25/dic de frente al arco: las cuatro defensoras que tapaban eran la
   misma, con el mismo pelo. Comparten el dibujo del bloqueo, y la nota de quién
   es cada una iba en la textura: valía la última.
     [1] varias figuras con el mismo dibujo, cada una con su modelo
     [2] si una figura cambia de dibujo, vale la nota del dibujo nuevo

   Corré:  node phaser/test/identidad3d.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var paso = null, vivas = [];
function figura(key) {
  return { type: "Image", texture: { key: key }, frame: { name: "__BASE" }, x: 400, y: 300, displayWidth: 100, displayHeight: 200, originX: 0.5, originY: 1, rotation: 0, scaleX: 1, alpha: 1, visible: true, depth: 0 };
}
/* las tres funciones del partido que intervienen, con lo que devuelven de verdad:
   el bloqueo no muestra el dorsal, así que la textura es una sola para todas */
function PampaMatch() {}
PampaMatch.prototype = {
  poseRivalNaranja: function (id) { return "poseR_" + id + "__jugadora"; },
  poseDePlano: function (id, j, rival) { return rival ? this.poseRivalNaranja(id) : "pose_" + id + "__jugadora"; },
  conSuNumero: function (k) { return k; },
  figuraDePlano: function (id, j, rival) { return figura(this.conSuNumero(this.poseDePlano(id, j, rival), j, id)); }
};
var W = {
  THREE: { Vector3: function () {} },
  PampaModelos: { cargar: function (fn) { fn({}); } },
  PampaMatch: PampaMatch,
  PampaCancha3D: { prendida: function () { return true; }, hayWebGL: function () { return true; } },
  PAMPA_GAME: {
    events: { on: function (cual, fn) { if (cual === "poststep") paso = fn; } },
    scene: { getScenes: function () { return vivas; } },
    registry: { get: function () { return null; } }
  },
  setTimeout: function () {}
};
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, "phaser/scenes/figuras3d.js"), "utf8"), { window: W, Math: Math, Map: Map, console: console });

var hoja = { type: "Image", _sin3d: true, parentContainer: null };
["setDepth", "setScrollFactor", "setVisible", "setPosition"].forEach(function (n) { hoja[n] = function () {}; });
var puestas = [], lista = [];
var E = Object.create(PampaMatch.prototype);
E.game = W.PAMPA_GAME;
E.children = { list: lista, getIndex: function (o) { return lista.indexOf(o); }, bringToTop: function () {}, moveBelow: function () {} };
E._figuras3d = { gl: { getContext: function () { return { isContextLost: function () { return false; } }; } }, modelos: {},
  hoja: function (n) { return n; }, imagenDe: function () { return hoja; }, guardarHojas: function () {}, dibujar: function () {},
  poner: function (d) { puestas.push(d); return { d: d }; }, ponerPelota: function () {} };
vivas = [E];

var gente = [["Jaz", 7], ["Brenda", 2], ["Tati", 5], ["Abril A.", 4]].map(function (q) { return { nombre: q[0], numero: q[1], pos: "DEF" }; });
var barrera = gente.map(function (j) { return E.figuraDePlano("bloqueo", j, true); });
assert(barrera.every(function (o) { return o.texture.key === "poseR_bloqueo__jugadora"; }), "control: las cuatro comparten el dibujo");
barrera.forEach(function (o) { lista.push(o); });
paso(0, 16); puestas.length = 0; paso(0, 16);
assert(!E._sinFiguras3d && puestas.length === 4, "control: se ponen las cuatro (" + puestas.length + ")");
gente.forEach(function (j, i) {
  assert(puestas[i] && puestas[i].clave === "rj" + j.numero, "[1] SÍNTOMA: la figura " + (i + 1) + " tiene que ser la " + j.numero + " " + j.nombre + " (" + (puestas[i] && puestas[i].clave) + ")");
});

/* [2] */
E.poseRivalNaranja("barrida"); W.PampaFiguras3D.anotar("poseR_barrida__jugadora", { id: "barrida", j: gente[3], rival: true });
barrera[0].texture = { key: "poseR_barrida__jugadora" };
puestas.length = 0; paso(0, 16);
assert(puestas[0] && puestas[0].clave === "rj4", "[2] con otro dibujo vale la nota de ese dibujo (" + (puestas[0] && puestas[0].clave) + ")");

if (mal) { console.error("✗ identidad3d: " + mal + " mal, " + ok + " bien"); process.exit(1); }
console.log("✓ identidad3d: " + ok + " ok, 0 mal");
