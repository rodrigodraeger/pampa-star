/* ============================================================================
   PAMPA STAR · LA PELOTA, EL REMATE DE FRENTE Y EL PLANO DEL ESFUERZO EN 3D
   (scenes/figuras3d.js)

   Visto al recorrer la 3D el 25/dic:
     [1] en el penal y el tiro libre la pelota quedaba pegada al pie de quien
         patea, casi fuera de la pantalla, y quien patea no movía la pierna;
     [2] en la gambeta la pelota frenaba adelante y saltaba 121 px para atrás,
         al pie, con la sombra sola en el pasto. La que llega rodando se queda
         donde la dejó la jugada; a las manos de quien ataja va siempre, y la
         que está en el pasto no se hunde por debajo de la suela;
     [3] el plano del esfuerzo mostraba un solo ojo, enorme y a cuadrados.

   Corré:  node phaser/test/pelota3d.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function V3(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
V3.prototype = {
  clone: function () { return new V3(this.x, this.y, this.z); },
  sub: function (o) { this.x -= o.x; this.y -= o.y; this.z -= o.z; return this; },
  normalize: function () { var n = Math.hypot(this.x, this.y, this.z) || 1; this.x /= n; this.y /= n; this.z /= n; return this; },
  addScaledVector: function (v, k) { this.x += v.x * k; this.y += v.y * k; this.z += v.z * k; return this; },
  lerp: function (o, k) { this.x += (o.x - this.x) * k; this.y += (o.y - this.y) * k; this.z += (o.z - this.z) * k; return this; }
};

/* figuras3d.js entero, con un juego y una capa que solo anotan */
var paso = null, escenas = [];
function PampaMatch() {}
PampaMatch.prototype._pedidoDeBusto = function () { return null; };
var W = {
  THREE: { Vector3: V3 },
  PampaMatch: PampaMatch,
  PampaModelos: { cargar: function (fn) { fn({}); } },
  PampaCancha3D: { prendida: function () { return true; }, hayWebGL: function () { return true; } },
  PAMPA_GAME: {
    events: { on: function (cual, fn) { if (cual === "poststep") paso = fn; } },
    scene: { getScenes: function () { return escenas; } },
    registry: { get: function (k) { return k === "bustoElegido" ? "busto_de_vos" : null; } }
  },
  setTimeout: function () {}
};
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, "phaser/scenes/figuras3d.js"), "utf8"), { window: W, Math: Math, Map: Map, console: console });
var F3 = W.PampaFiguras3D;
assert(typeof paso === "function", "figuras3d.js se engancha al paso del juego");

function imagen(key, x, y, w, h) {
  return { type: "Image", texture: { key: key }, frame: { name: "__BASE" }, x: x, y: y, displayWidth: w, displayHeight: h, originX: 0.5, originY: 0.5, rotation: 0, scaleX: 1, alpha: 1, visible: true, depth: 0, scrollFactorX: 1, scrollFactorY: 1 };
}
function escena(lista) {
  var E = { game: W.PAMPA_GAME, puestas: [], bolas: [], children: { list: lista, moveBelow: function () {}, bringToTop: function () {}, getIndex: function (o) { return lista.indexOf(o); } } };
  var hoja = { setDepth: function () {}, setScrollFactor: function () {}, setVisible: function () {}, setPosition: function () {} };
  var hechos = {};
  E._figuras3d = {
    gl: { getContext: function () { return { isContextLost: function () { return false; } }; } }, modelos: {},
    hoja: function (n) { return n; }, imagenDe: function () { return hoja; }, guardarHojas: function () {}, dibujar: function () {},
    poner: function (d) { var m = hechos[d.clave] || (hechos[d.clave] = {}); m.d = d; E.puestas.push(m); return m; },
    ponerPelota: function (p) { E.bolas.push(p); }
  };
  return E;
}
function cuadro(E) { E.puestas = []; E.bolas = []; escenas = [E]; paso(0, 16); return E; }

/* [1] EL REMATE DE FRENTE */
var tirador = imagen("pose_de_espaldas_sin_pelota", 180, 380, 120, 400), bola = imagen("ball_hd", 238, 495, 44, 44);
var E = escena([bola, tirador]);
E._fr = { tirador: tirador, bola: bola, resuelto: false, pie: "der" };
cuadro(E); cuadro(E); cuadro(E); cuadro(E);
assert(E.puestas.length === 1 && E.puestas[0].d.pose.nombre === "de_espaldas", "quien patea espera de espaldas");
assert(E.bolas.length === 1 && !E.bolas[0].de, "la pelota que espera en el pasto no va pegada al pie de quien patea");
assert(E.bolas[0].detras === E.puestas[0], "y se dibuja por detrás de quien patea, como en la 2D");
assert(E.bolas[0].x === 238 && E.bolas[0].y === 495, "en el lugar donde la puso la escena");
E._fr.resuelto = true;
cuadro(E);
assert(E.puestas[0].d.pose.nombre === "patear_espaldas", "al pegarle mueve la pierna, de espaldas");
E._fr.pie = "izq";
cuadro(E);
assert(E.puestas[0].d.pose.nombre === "patear_espaldas_izq", "y si es zurda o zurdo, la otra pierna");
var der = F3.POSES.patear_espaldas.fn(0), izq = F3.POSES.patear_espaldas_izq.fn(0);
assert(der.piernaD[0] > 0.6 && izq.piernaI[0] > 0.6 && der.piernaI[0] < 0.3 && izq.piernaD[0] < 0.3, "cada una arranca con su pierna atrás");
der = F3.POSES.patear_espaldas.fn(0.15);
assert(der.piernaD[0] < -0.6, "y a los 150 ms la tiene adelante");

/* [2] LA QUE LLEGA RODANDO Y LA QUE ESTÁ AL PIE */
var vos = imagen("pose_gambeta_gana", 250, 280, 300, 400), viene = imagen("ball_hd", 160, 415, 76, 76);
E = escena([vos, viene]);
[160, 230, 300, 370, 420, 433, 433, 433, 433, 433].forEach(function (x) { viene.x = x; cuadro(E); });
assert(E.bolas[0].de === E.puestas[0], "la que frena al lado de una figura es de esa figura");
assert(E.bolas[0].rodo === true, "y queda anotado que llegó moviéndose");
var alPie = imagen("ball_hd", 330, 440, 76, 76);
E = escena([imagen("pose_gambeta_gana", 250, 280, 300, 400), alPie]);
for (var i = 0; i < 6; i++) cuadro(E);
assert(E.bolas[0].de === E.puestas[0] && !E.bolas[0].rodo, "la que nació al pie sigue siendo la del dibujo");

/* un cuerpo parado en (0,0): pies abajo, manos a los costados, cabeza arriba */
function hueso(x, y) { return { localToWorld: function (v) { v.x = x + v.x * 10; v.y = y + v.y * 10; return v; } }; }
function cuerpo(arq) {
  return { d: { w: 300, h: 400, arq: arq }, mod: { huesos: { rodillaD: hueso(30, -160), rodillaI: hueso(-30, -160), codoD: hueso(110, 0), codoI: hueso(-110, 0), cabeza: hueso(0, 170) } } };
}
function en(arq, x, y, rodo) { return F3.Capa.prototype.pelotaEn(cuerpo(arq), { x: 480 + x, y: 270 - y, r: 38, rodo: rodo }); }
assert(en(false, 180, -160, true) === null, "a 150 px del pie, la que llegó rodando no salta para atrás");
assert(en(false, 180, -160, false) !== null, "la del dibujo sí va al pie del modelo");
assert(en(false, 60, -165, true) !== null, "la que ya toca el pie queda en el pie");
assert(en(false, 40, -150, false).y >= -150, "SÍNTOMA: la que está al pie baja más de lo que la puso el dibujo (" + en(false, 40, -150, false).y.toFixed(0) + ")");
assert(en(false, 40, -90, false).y >= -164.2 + 38 - 0.01, "SÍNTOMA: la que está al pie queda con la mitad por debajo de la suela (" + en(false, 40, -90, false).y.toFixed(0) + ")");
var mano = en(true, 170, 30, true);
assert(mano && mano.x > 90, "la que le llega a quien ataja queda en sus manos");
assert(en(false, 130, 0, true) === null, "una pelota que pasa junto a la mano de quien juega en el campo no se le pega");

/* [3] EL PLANO DEL ESFUERZO */
E = escena([imagen("busto_de_vos", 480, 290, 1836, 1820)]);
W.PampaGenero = null;
cuadro(E);
var d = E.puestas[0] && E.puestas[0].d;
assert(d && d.busto && d.cerca === true, "un retrato más grande que la pantalla es el plano de cerca");
assert(d && d.gesto === "esfuerzo", "y va con la cara del esfuerzo");
assert(d && d.pinta && d.pinta.fino > 1, "con la cara dibujada más fina");
assert(d && /cerca$/.test(d.clave), "en un modelo aparte: el retrato chico no cambia");
E = escena([imagen("busto_de_vos", 100, 400, 150, 150)]);
cuadro(E);
d = E.puestas[0] && E.puestas[0].d;
assert(d && d.busto && !d.cerca && d.gesto === null && !d.pinta.fino, "el retrato de siempre sigue igual");

console.log((mal ? "✗" : "✓") + " pelota3d: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
