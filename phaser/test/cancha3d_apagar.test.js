/* ============================================================================
   PAMPA STAR · APAGAR LA CANCHA 3D CON EL PARTIDO ANDANDO (scenes/cancha3d.js)

   24/dic: con CANCHA: PLANA en la PAUSA el mapa quedaba chiquito en la
   esquina y sin tocar, la mitad de abajo vacía y sin la figura de quien lleva
   la pelota. Y si el navegador le sacaba el contexto al lienzo 3D, la cancha
   quedaba congelada en el último cuadro.

     [1] apagar devuelve el mapa a su lugar y prende el panel dibujado.
     [2] prender no toca el mapa: lo achica el cuadro siguiente.
     [3] sin contexto se apaga sola; cuando vuelve, vuelve el 3D, salvo que
         la opción esté en PLANA.

   Corré:  node phaser/test/cancha3d_apagar.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var opcion = null, log = [];
function PampaMatch() {}
PampaMatch.prototype = { modoLateralVisible: function (v) { log.push("panel:" + v); } };
var win = { THREE: {}, PampaMatch: PampaMatch, localStorage: { getItem: function () { return opcion; }, setItem: function () {} } };
var ctx = vm.createContext({ window: win, document: { createElement: function () { return {}; } }, console: console, Image: function () {}, Math: Math });
["mundo3d.js", "cancha3d.js"].forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "scenes", f), "utf8"), ctx); });

var perdido = false;
function partido() {
  var e = Object.create(PampaMatch.prototype);
  e.panel3d = { visible: true, setVisible: function (v) { this.visible = v; } };
  e._mini3d = {};
  e._c3d = { cine: {}, mundo: { gl: { getContext: function () { return { isContextLost: function () { return perdido; } }; } } },
    munecos: { grupo: { visible: true }, capa: { visible: true, setVisible: function (v) { this.visible = v; } } } };
  e.miniMapa3D = function (entera) { log.push("mapa:" + entera); };
  log = [];
  return e;
}

/* [1] */
var A = partido();
A.ponerCancha3D(false);
assert(log.join(",") === "mapa:false,panel:true", "[1] el mapa vuelve a su lugar y se prende el panel (" + log.join(",") + ")");
assert(A._c3d.apagada && !A.panel3d.visible && !A._c3d.munecos.grupo.visible && !A._c3d.munecos.capa.visible, "[1] y no queda nada del 3D encima");

/* [2] */
log = [];
A.ponerCancha3D(true);
assert(!A._c3d.apagada && A.panel3d.visible && log.indexOf("mapa:false") < 0, "[2] al prender vuelve la imagen 3D");

/* [3] */
var B = partido();
perdido = true; B.tickCancha3D(0, 16);
assert(B._c3d.apagada && log.indexOf("mapa:false") >= 0, "[3] sin contexto se apaga sola");
var cuantas = log.length; B.tickCancha3D(16, 16);
assert(log.length === cuantas, "[3] una vez, no en cada cuadro");
perdido = false; B.tickCancha3D(32, 16);
assert(!B._c3d.apagada && B.panel3d.visible, "[3] y vuelve con el contexto");
opcion = "0"; perdido = true; B.tickCancha3D(48, 16); perdido = false; B.tickCancha3D(64, 16);
assert(B._c3d.apagada && !B.panel3d.visible, "[3] con la opción en PLANA sigue la pintura");

console.log((mal ? "✗" : "✓") + " cancha3d_apagar: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
