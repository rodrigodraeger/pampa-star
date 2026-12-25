/* ============================================================================
   PAMPA STAR · QUE NADIE FLOTE EN LA 3D
   (scenes/cancha3d.js planoCine3D, scenes/figuras3d.js)

   Visto en EL TOQUE el 25/dic: quien remata y quien ataja quedaban en el aire,
   delante de la tribuna.
     [1] la escena apoya a las figuras desde y 300; con el horizonte en 262 el
         pasto recién empezaba más abajo. Ahora en 262 cae el alambrado y todo
         lo que está debajo es cancha
     [2] la imagen que la escena apoya por la base (origen abajo) se reemplaza
         por un modelo que pisa en esa misma altura, también si está inclinado
     [3] los demás planos de cancha alta y las figuras centradas, como estaban
     [4] la hoja donde se dibujan los modelos va siempre pegada debajo de la
         primera figura visible: en el pase largo quedaba donde estaba la
         corrida y el pasto la tapaba, y se veía la cancha vacía

   Corré:  node phaser/test/apoyo3d.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RAIZ = path.join(__dirname, "..", "..");
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8"); }
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

/* [1] la cámara */
function PampaMatch() {}
PampaMatch.prototype = { fondoCine: function () {}, buildPanelEscena: function () {}, modoLateralVisible: function () {}, ambienteEsPueblo: function () {}, hinchadaEstalla: function () {} };
var win = { THREE: {}, PampaMatch: PampaMatch, localStorage: { getItem: function () { return null; } } };
var ctx = vm.createContext({ window: win, document: { createElement: function () { return { getContext: function () { return null; } }; } }, console: console, Image: function () {}, Math: Math });
vm.runInContext(leer("phaser/scenes/mundo3d.js"), ctx);
vm.runInContext(leer("phaser/scenes/cancha3d.js"), ctx);
var esc = Object.create(PampaMatch.prototype);
esc.game = { registry: { get: function () { return null; } } };
var ALAMBRADO = parseFloat(/alambrado: function[\s\S]{0,200}?Z = ([\d.]+)/.exec(leer("phaser/scenes/mundo3d.js"))[1]);
assert(ALAMBRADO === 37.5, "control: el alambrado está a 37,5 m del medio (" + ALAMBRADO + ")");
/* en qué y de la pantalla cae un punto del pasto a z metros, y al revés */
function pantalla(p, z) { return p.hy + p.f * p.y / (p.z - z); }
function distancia(p, y) { return p.f * p.y / (y - p.hy); }
var toque = esc.planoCine3D({ tipo: "cancha_alta", o: { y0: 262 }, t: 3 });
assert(Math.abs(pantalla(toque, -ALAMBRADO) - 262) <= 1.5, "[1] SÍNTOMA: en EL TOQUE el pasto termina en 262, donde la escena lo dibuja (" + pantalla(toque, -ALAMBRADO).toFixed(1) + ")");
[300, 380, 470].forEach(function (y) {
  var d = distancia(toque, y);
  assert(d > 5 && d < ALAMBRADO + toque.z, "[1] quien está parado en y " + y + " pisa la cancha, a " + d.toFixed(1) + " m de la cámara");
});
var alta = esc.planoCine3D({ tipo: "cancha_alta", o: { y0: 128 }, t: 3 });
assert(alta.hy === 128 && alta.y === 5 && alta.fondo === "alta_128", "[3] los otros planos de cancha alta siguen con su horizonte");

/* [2] el modelo apoyado */
function V3(x, y, z) { this.set(x, y, z); }
V3.prototype.set = function (x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; return this; };
var paso = null, vivas = [];
var W = {
  THREE: { Vector3: V3 },
  PampaModelos: { posar: function () {}, gesto: function () {}, cargar: function (fn) { fn({}); } },
  PampaCancha3D: { prendida: function () { return true; }, hayWebGL: function () { return true; } },
  PAMPA_GAME: {
    events: { on: function (cual, fn) { if (cual === "poststep") paso = fn; } },
    scene: { getScenes: function () { return vivas; } },
    registry: { get: function () { return null; } }
  },
  setTimeout: function () {}
};
vm.runInNewContext(leer("phaser/scenes/figuras3d.js"), { window: W, Math: Math, Map: Map, console: console });
var AIRE = 0.13;
function pie(d) {
  var nada = function () {}, gl = { setRenderTarget: nada, clear: nada, clearDepth: nada, render: nada };
  var m = { t: 0, giro: 0, pose: { fn: nada, gesto: "neutro" }, enc: { w: 1.2, h: 2, cx: 0, cy: 0.9, m: AIRE }, d: d, usado: true,
    mod: { raiz: { rotation: new V3(), position: new V3() } }, caja: { scale: { setScalar: function (s) { this.s = s; } }, rotation: new V3(), position: new V3() } };
  W.PampaFiguras3D.Capa.prototype.dibujar.call({ gl: gl, bola: {}, figuras: [m], pelotas: [], modelos: {}, cv: null }, 0.016,
    { g: { clearRect: nada, drawImage: nada }, tex: { refresh: nada } });
  /* la suela: el borde de abajo del cuerpo medido, sin el aire que le deja medir() */
  var baja = m.caja.scale.s * (m.enc.h / 2 - AIRE), gz = -m.caja.rotation.z;
  return { x: m.caja.position.x + 480 - Math.sin(gz) * baja, y: 270 - m.caja.position.y + Math.cos(gz) * baja };
}
/* una imagen de 120x240 apoyada en (400, 430): su centro va 120 más arriba */
var parado = pie({ x: 400, y: 310, w: 120, h: 240, giroZ: 0, base: true });
assert(Math.abs(parado.y - 430) < 0.5 && Math.abs(parado.x - 400) < 0.5, "[2] SÍNTOMA: pisa donde la escena apoya la imagen (" + parado.x.toFixed(1) + ", " + parado.y.toFixed(1) + ")");
/* girada 30 grados alrededor del pie, como la gira Phaser con el origen abajo */
var g = Math.PI / 6, volcado = pie({ x: 400 + Math.sin(g) * 120, y: 430 - Math.cos(g) * 120, w: 120, h: 240, giroZ: g, base: true });
assert(Math.abs(volcado.y - 430) < 0.5 && Math.abs(volcado.x - 400) < 0.5, "[2] y también con la figura inclinada (" + volcado.x.toFixed(1) + ", " + volcado.y.toFixed(1) + ")");
/* una imagen más ancha que el modelo: antes el modelo quedaba chico y en el medio de la caja */
var ancha = pie({ x: 400, y: 310, w: 60, h: 240, giroZ: 0, base: true }), centrada = pie({ x: 400, y: 310, w: 60, h: 240, giroZ: 0 });
assert(Math.abs(ancha.y - 430) < 0.5, "[2] con la caja angosta también pisa (" + ancha.y.toFixed(1) + ")");
assert(centrada.y < 420, "[3] la figura centrada no se mueve de su lugar (" + centrada.y.toFixed(1) + ")");

/* [4] el orden de dibujo, con la lista de Phaser 3.80: moveBelow no toca lo
   que ya está más abajo */
function lista(padre) {
  var L = { list: [], add: function (o) { L.list.push(o); o.parentContainer = padre ? L : null; }, remove: function (o) { L.list.splice(L.list.indexOf(o), 1); o.parentContainer = null; },
    getIndex: function (o) { return L.list.indexOf(o); }, bringToTop: function (o) { L.list.push(L.list.splice(L.list.indexOf(o), 1)[0]); },
    moveBelow: function (a, b) { var i = L.list.indexOf(a); if (i < L.list.indexOf(b)) return; L.list.splice(i, 1); L.list.splice(L.list.indexOf(b), 0, a); } };
  if (padre) { L.type = "Container"; L.visible = true; L.alpha = 1; L.parentContainer = null; L.x = 0; L.y = 0; }
  return L;
}
function figura(key) {
  return { type: "Image", texture: { key: key }, frame: { name: "__BASE" }, x: 400, y: 300, displayWidth: 100, displayHeight: 200, originX: 0.5, originY: 1, rotation: 0, scaleX: 1, alpha: 1, visible: true, scrollFactorX: 1, scrollFactorY: 1, depth: 0 };
}
[["dentro de un contenedor", true], ["suelta en la escena", false]].forEach(function (caso) {
  var raiz = lista(null), L = raiz, hoja = { type: "Image", _sin3d: true, setDepth: function () {}, setScrollFactor: function () {}, setVisible: function () {}, setPosition: function () {}, parentContainer: null };
  if (caso[1]) { L = lista(true); raiz.add(L); }
  var corre = figura("pose_corriendo"), pasto = { type: "Graphics", visible: true, alpha: 1 }, tira = figura("pose_de_espaldas_sin_pelota"), boton = { type: "Text", visible: true, alpha: 1 };
  [corre, pasto, tira, boton].forEach(function (o) { L.add(o); });
  raiz.add(hoja);
  var E = { game: W.PAMPA_GAME, children: raiz, _figuras3d: { gl: { getContext: function () { return { isContextLost: function () { return false; } }; } }, modelos: {},
    hoja: function (n) { return n; }, imagenDe: function () { return hoja; }, guardarHojas: function () {}, dibujar: function () {}, poner: function (d) { return { d: d }; }, ponerPelota: function () {} } };
  vivas = [E];
  var debajoDe = function (o) { return L.list.indexOf(hoja) >= 0 && L.list.indexOf(hoja) === L.list.indexOf(o) - 1; };
  /* el primer paso pide los modelos; con el segundo ya dibuja */
  tira.visible = false; paso(0, 16); paso(0, 16);
  assert(!E._sinFiguras3d && debajoDe(corre), "[4] " + caso[0] + ", en el plano de costado la hoja va en el lugar de quien corre");
  tira.visible = true; corre.visible = false; paso(0, 16);
  assert(debajoDe(tira) && L.list.indexOf(hoja) > L.list.indexOf(pasto), "[4] SÍNTOMA: " + caso[0] + ", en el pase largo la hoja va arriba del pasto");
  corre.visible = true; tira.visible = false; paso(0, 16);
  assert(debajoDe(corre), "[4] " + caso[0] + ", y al volver, otra vez en el lugar de quien corre");
  assert(L.list[L.list.length - 1] === boton, "[4] " + caso[0] + ", lo que va encima sigue encima");
});

if (mal) { console.error("✗ apoyo3d: " + mal + " mal, " + ok + " bien"); process.exit(1); }
console.log("✓ apoyo3d: " + ok + " ok, 0 mal");
