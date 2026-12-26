/* ============================================================================
   PAMPA STAR · EN LA BARRERA 3D CADA QUIEN TIENE SU CARA
   (scenes/figuras3d.js)

   Visto el 25/dic de frente al arco: las cuatro defensoras que tapaban eran la
   misma, con el mismo pelo. Comparten el dibujo del bloqueo, y la nota de quién
   es cada una iba en la textura: valía la última.
     [1] varias figuras con el mismo dibujo, cada una con su modelo
     [2] si una figura cambia de dibujo, vale la nota del dibujo nuevo
     [3] en la viñeta del duelo, quien juega para el rival es quien te salió al
         cruce (salía siempre la misma cara), y una compañera no es VOS
     [4] VOS fuera del partido (la pinta, la prueba, la carrera): la cara, la
         piel, el pelo y la camiseta que elegiste. Salía la de fábrica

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
  figuraDePlano: function (id, j, rival) { return figura(this.conSuNumero(this.poseDePlano(id, j, rival), j, id)); },
  limpiarContenido: function () { lista.length = 0; },
  escenaCine: function () {
    this.limpiarContenido();
    lista.push(figura(this.poseRivalNaranja("barrida")), figura("pose_gambeta_gana__jugadora"));
  }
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

/* [3] */
E.st = { mios: [{ numero: 10, esVos: true, pos: "ATA" }, { numero: 6, pos: "VOL" }], rivales: gente };
E.escenaCine({ prota: { j: E.st.mios[1], esRival: false }, rival: { j: gente[1], esRival: true } });
puestas.length = 0; paso(0, 16);
assert(puestas[0] && puestas[0].clave === "rj2", "[3] SÍNTOMA: la rival del duelo no es la que te salió al cruce (" + (puestas[0] && puestas[0].clave) + ")");
assert(puestas[1] && puestas[1].clave === "mj6", "[3] SÍNTOMA: la compañera del duelo salió como VOS (" + (puestas[1] && puestas[1].clave) + ")");
E.limpiarContenido();
lista.push(figura(E.poseRivalNaranja("barrida")));
puestas.length = 0; paso(0, 16);
assert(puestas[0] && puestas[0].clave === "rjx", "[3] al limpiar la viñeta se olvida quién era (" + (puestas[0] && puestas[0].clave) + ")");

/* [4] con el pedido de busto de verdad (match.js) */
var PM = require("./_partido_de_mentira.js"), CARAS = JSON.parse(PM.leer("data/caras_manifest.json"));
var C = PM.cargar({ logica: ["phaser/logic/avatar.js"], mixins: ["phaser/scenes/avatar_arte.js"] });
["THREE", "PampaModelos", "PampaCancha3D", "PAMPA_GAME", "setTimeout"].forEach(function (k) { C.W[k] = W[k]; });
C.W.PampaAvatar.setCatalogoManifest(C.W.PampaAvatar.configDeCaras(CARAS));
vm.runInContext(PM.leer("phaser/scenes/figuras3d.js"), C.ctx);
var reg = { caras: CARAS, genero: "jugador" }, CAT = C.W.PampaAvatar.CATALOGO;
var editor = { genero: "jugadora", textures: { exists: function () { return true; } }, game: { registry: { get: function (k) { return reg[k]; } } } };
function vos(look) { return C.W.PampaFiguras3D.pintaDeVos(editor, C.W.PampaAvatar.validarLook(look)); }
CARAS.caras.forEach(function (c, i) {
  if (c.en_rotacion === false) return;
  assert(vos({ cara: i }).cara === c.id, "[4] SÍNTOMA: elegís la cara " + c.n + " y la figura es otra (" + vos({ cara: i }).cara + ")");
});
assert(vos({ cara: 0 }).mujer && vos({ cara: 0 }).camiseta === null, "[4] con JUGADORA es una jugadora, y sin camiseta elegida va la celeste");
[["tCam", "camiseta", CARAS.camisetas.length], ["tPiel", "piel", CAT.pieles.length]].forEach(function (q) {
  var vistos = {};
  for (var v = 1; v <= q[2]; v++) { var look = { cara: 0 }; look[q[0]] = v; vistos[vos(look)[q[1]]] = true; }
  assert(Object.keys(vistos).length === q[2] && !vistos["null"], "[4] SÍNTOMA: " + q[1] + ": " + q[2] + " para elegir y la figura muestra " + Object.keys(vistos).length);
});
var tinte = CAT.colores_pelo.findIndex(function (p, i) { return C.W.PampaAvatar.tintePeloValido(CARAS.caras[0], i + 1); }) + 1;
assert(tinte > 0 && vos({ cara: 0, tPelo: tinte }).pelo !== vos({ cara: 0 }).pelo, "[4] SÍNTOMA: cambiás el color de pelo y la figura sigue igual");
/* al retomar una carrera de jugadora solo está cargado el retrato __jugadora */
editor.textures.exists = function (k) { return /__jugadora$/.test(k); };
assert(vos({ cara: 4, tCam: 4 }).cara === CARAS.caras[4].id && vos({ cara: 4, tCam: 4 }).camiseta, "[4] SÍNTOMA: retomás la carrera de jugadora y por el barrio camina otra, de celeste");

if (mal) { console.error("✗ identidad3d: " + mal + " mal, " + ok + " bien"); process.exit(1); }
console.log("✓ identidad3d: " + ok + " ok, 0 mal");
