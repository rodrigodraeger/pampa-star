/* PAMPA STAR · 25/dic/2026 — DESPUÉS DE TU GOL SACA EL RIVAL
   El plano del saque se armaba mientras el cartel del gol todavía lo tapaba,
   y salías VOS sacando después de tu propio gol. Además el pase largo cortaba
   a ese plano un instante antes de su viñeta.
     [1] el plano espera a que se vaya el cartel y el partido vuelva a correr
     [2] saca alguien del rival y la recibe quien la tiene en la cancha
     [3] con la pelota tuya (o en pausa) no se arma
     [4] el pase largo, con escenas, va directo a su viñeta
     [5] con un gol sobre la hora, la viñeta del relator no queda debajo de la
         franja del entretiempo
   node phaser/test/saque_del_gol.test.js */
"use strict";
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

const E = require("./_partido_de_mentira.js").escena({ logica: ["phaser/logic/perspectiva.js"], mixins: ["phaser/scenes/escenas_v9.js"] });
const s = E.s;
const gente = function (q) { return ["ARQ", "DEF", "VOL", "ATA", "ATA"].map(function (p, i) { return { pos: p, numero: i + 1, nombre: q + i, x: 0, y: 0 }; }); };
s.st.mios = gente("mia"); s.st.rivales = gente("rival"); s.st.ctrl = 3;
const pedidos = [];
s.quizasProfundo = function (accion, ctx, o) { pedidos.push([accion, o]); };
s.efectoGol = s.hinchadaEstalla = function () { };
/* un gol tuyo: queda armado el pedido del saque; devuelve cuántas vueltas del reloj esperó */
const golYEspera = function (antes) {
  pedidos.length = 0; E.timers.length = 0;
  s.estado = "LIBRE"; s._frenado = true; s.st.posesion = "rival"; s.st.portadorRival = 3;
  s.festejarGolPropio({});
  for (let i = 0; i < 8; i++) E.correrTimers();
  const tapado = pedidos.length;
  s._frenado = false; if (antes) antes();
  for (let i = 0; i < 40; i++) E.correrTimers();
  return tapado;
};

assert(golYEspera() === 0, "[1] SÍNTOMA: el plano del saque se arma con el cartel del gol puesto");
assert(pedidos.length === 1 && pedidos[0][0] === "saque", "[1] y al irse el cartel no salió (" + pedidos.length + ")");
const o = (pedidos[0] || [])[1] || {};
assert(s.st.rivales.indexOf(o.de) > 0, "[2] SÍNTOMA: después de tu gol no saca el rival");
assert(o.para === s.st.rivales[3] && o.de !== o.para, "[2] la recibe quien la tiene cuando la cámara vuelve");
golYEspera(function () { s.st.posesion = "mia"; });
assert(!pedidos.length, "[3] la pelota ya era tuya y mostró el saque del rival");
golYEspera(function () { s.estado = "PAUSA"; });
assert(!pedidos.length, "[3] armó el plano con el partido en pausa");

/* [4] */
const P = E.W.PampaPartido, pase = function (escenas) {
  pedidos.length = 0;
  s.hayEscenas = function () { return escenas; };
  s.st.mios[3].x = 200; s.st.mios[4].x = 900; s.st.ctrl = 3; s.st.posesion = "mia";
  s.confirmarPase({ idx: 4, pct: 90 }, false);
  return pedidos.length;
};
P.resolverPase = function () { return { win: true, pct: 90 }; };
s.olvidarRelatoViejo = s.animarPase = function () { };
assert(pase(true) === 0, "[4] SÍNTOMA: el pase largo corta al plano profundo un instante antes de su viñeta");
assert(pase(false) === 1, "[4] sin escenas el pase largo perdió su plano");

/* [5] */
const pintadas = [];
s._pintarVinieta = function (f) { pintadas.push(f); };
s.tickerSeLee = function () { return true; };
s._vin = { visible: true, setVisible: function (v) { this.visible = v; } };
s._vinTiempo = { remove: function () { } };
s.cameras.main.fadeIn = function () { };
s.transicionEntretiempo();
assert(s._vin.visible === false, "[5] SÍNTOMA: la viñeta que estaba sigue abajo de la franja del entretiempo");
s._frenado = true;
s.vinietaRelator("¡GOL!"); s.atenderVinieta();
assert(!pintadas.length, "[5] SÍNTOMA: la viñeta del gol sale debajo de la franja");
s._frenado = false; s.atenderVinieta();
assert(pintadas.length === 1, "[5] y no salió cuando la franja se fue");

console.log((mal ? "✗" : "✓") + " saque_del_gol: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
