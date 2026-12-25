/* PAMPA STAR · test de que LA PRIMERA PELOTA DE EL TOQUE ESPERA
   24/dic, crítica de afuera: la primera vez la explicación (dos o tres
   renglones) se leía con la pelota en el aire, en dos segundos y medio.
     [1] con la explicación a la vista la pelota no se mueve sola.
     [2] un toque antes del mínimo no la suelta; después sí, y ese toque no
         cuenta como pegarle.
     [3] sin explicación sale sola, como siempre.
   node phaser/test/toque_espera.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const E = require("./_partido_de_mentira.js").escena({ logica: ["phaser/logic/toque.js"], mixins: ["phaser/scenes/toque_ui.js"] });
const s = E.s, T = E.W.PampaToque;
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

s.toqueDibujar = function () { };
s.toqueResolver = function () { s._tq.resuelto = true; };
s.cursors = null; s.SFX = null;
function armar(espera, pre) {
  const e = T.crearJugada({ semilla: 7, cfg: s.BAL.toque, jugador: { stats: { tiro: 60, aereo: 60, velocidad: 60 }, aguanteFrac: 1, pie: "der" } });
  return s._tq = { e: e, j: { esVos: true, nombre: "Rodri" }, pre: pre, espera: espera, obj: null, lectura: { text: "SIN APURO", setText: function (t) { this.text = t; } } };
}
function pasan(seg) { for (let t = 0; t < seg && !s._tq.resuelto; t += 0.05) s.updateToque(50); }

/* [1] y [2] */
const tq = armar("CLIC O ESPACIO: SALE LA PELOTA", 2.6), t0 = tq.e.t;
s.toquePegar(); pasan(1);
assert(tq.espera && tq.lectura.text === "SIN APURO", "[2] el toque de más, antes del mínimo, no saltea la explicación");
pasan(30);
assert(tq.e.t === t0 && !tq.resuelto, "[1] SÍNTOMA: la pelota sale sin que nadie la pida (" + tq.e.t + ")");
assert(tq.lectura.text === "CLIC O ESPACIO: SALE LA PELOTA", "[1] y el cartel dice cómo pedirla (" + tq.lectura.text + ")");
s.toquePegar();
assert(!tq.espera && !tq.e.golpe && /^VIENE /.test(tq.lectura.text), "[2] el toque la suelta, no le pega, y el cartel dice por dónde viene (" + tq.lectura.text + ")");
pasan(0.3);
assert(tq.e.t > t0, "[2] y la pelota viaja");
s.toquePegar();
assert(!!tq.e.golpe, "[2] el toque que sigue ya es pegarle");

/* [3] */
const libre = armar(null, 0.8), t1 = libre.e.t;
pasan(1.2);
assert(libre.e.t > t1 && /^VIENE /.test(libre.lectura.text), "[3] sin explicación sale sola");

/* quién espera: el Profe y la primera vez guardada en el tutorial */
const TQ = fs.readFileSync(path.join(__dirname, "..", "scenes", "toque_ui.js"), "utf8");
assert(/tq\.espera = guia \|\| primera \?/.test(TQ), "esperan los dos: con el Profe y la primera vez del partido rápido");

console.log((mal ? "✗" : "✓") + " toque_espera: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
