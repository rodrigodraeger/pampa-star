/* PAMPA STAR · 25/dic/2026 — EL PENAL EN CONTRA NO DEJA UN CUADRADITO
   Al patear se vaciaba el renglón que dice para dónde te tirás; con el texto
   vacío seguía a la vista su fondito oscuro, solo, en el medio del pasto.
     [1] en el penal en contra el renglón se esconde
     [2] en tu remate sigue diciendo cómo es la pegada
   node phaser/test/penal_sin_resto.test.js */
"use strict";
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

const E = require("./_partido_de_mentira.js").escena({ logicaAntes: ["phaser/logic/duel.js", "phaser/logic/lectura.js"], logica: ["phaser/logic/frente.js", "phaser/logic/penal.js"], mixins: ["phaser/scenes/frente_ui.js"] });
const s = E.s, nada = function () { };
E.W.PampaFrente.resolver = function () { return { resultado: "al_arco", fin: { u: 0.4, h: 0.4 }, tray: [] }; };
["frenteFrame", "frenteLectura", "frenteDibujar", "patadaEpica", "golpeDeCamara", "destello", "frenteCerrar", "penalTirada", "frenteEstirada"].forEach(function (n) { s[n] = nada; });
const texto = function () { return { text: "antes", visible: true, setText: function (t) { this.text = t; return this; }, setVisible: function (v) { this.visible = v; return this; } }; };
const patea = function (enContra) {
  const fr = { j: { stats: { tiro: 60 } }, foto: { arquero: { nivel: 55 } }, mira: { u: 0.4, h: 0.4 }, tipo: "fuerte", penal: enContra, penalArq: enContra, dice: texto(), figs: [], ev: [], teclas: [], botones: [] };
  s._fr = fr;
  try { s.frenteGolpe(0.9); } catch (e) { /* lo que sigue (la trayectoria) pide la foto entera de la jugada */ }
  return fr.dice;
};
const suyo = patea(true), mio = patea(false);
assert(suyo.visible === false, "[1] SÍNTOMA: queda a la vista el fondo del renglón vacío («" + suyo.text + "»)");
assert(mio.visible && mio.text.length > 5 && mio.text !== "antes", "[2] tu pegada se sigue leyendo («" + mio.text + "»)");

console.log((mal ? "✗" : "✓") + " penal_sin_resto: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
