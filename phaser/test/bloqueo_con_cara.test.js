/* PAMPA STAR · 25/dic/2026 — EN "TE REMATAN", TU DEFENSA ES LA QUE JUEGA
   La viñeta recibía una copia de quien bloquea, sin su número ni su pinta, y
   las otras que se tiran iban sin nadie: en la 3D la primera salía con otra
   cara y de celeste, y las demás eran copias de VOS.
     [1] cada figura de tu equipo es una persona distinta del plantel, entera
     [2] la placa con el nombre va una sola vez, en la que está más cerca
     [3] si la bloquea VOS, las otras siguen siendo ellas
   node phaser/test/bloqueo_con_cara.test.js */
"use strict";
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

const E = require("./_partido_de_mentira.js").escena({ logicaAntes: ["phaser/logic/duel.js"], logica: ["phaser/logic/definicion.js"], mixins: ["phaser/scenes/escenas_v9.js"] });
const s = E.s, st = s.st;
const gente = function (q) {
  return ["ARQ", "DEF", "DEF", "DEF", "VOL", "ATA"].map(function (p, i) {
    return { pos: p, numero: i + 1, nombre: q + i, look: { piel: i }, stats: { tiro: 55, quite: 55 }, aguante: 900, esVos: q === "mia" && i === 5, x: 900, y: 40 };
  });
};
st.mios = gente("mia"); st.rivales = gente("rival");
st.posesion = "rival"; st.portadorRival = 5;
st.rivales[5].x = 400; st.rivales[5].y = st.H / 2;
/* tres en el camino al arco, la 3 pegada a la línea */
[[1, 150, 40], [2, 220, 25], [3, 300, 5]].forEach(function (q) { st.mios[q[0]].x = q[1]; st.mios[q[0]].y = st.H / 2 + q[2]; });
let figs = [], placas = [];
s.figuraDePlano = function (pose, j, rival) { const f = { x: 0, y: 0, displayHeight: 100, displayWidth: 60, active: true, scale: 1 }; if (!rival && !/^arquero/.test(pose)) figs.push(j); return f; };
s.placaDePlano = function (x, y, j, rival) { if (!rival) placas.push(j); };
s.bolaDePlano = function () { return { x: 0, y: 0 }; };
s.fondoDeCancha = s._abrirEscena = function () { };
s.preguntarArquero = null;
s.poseKey = function () { return null; };

/* siempre la misma salida: la bloquea quien está más cerca, y la viñeta termina ahí */
const D = E.W.PampaDefinicion, auto = D.remateRivalAuto;
D.remateRivalAuto = function (p) {
  const l = auto(p);
  return Object.assign(l, { bloqueado: true, salida: "bloquea_mismo", motivo: "bloqueo", recupera: l.defensorMasCerca });
};
s.escenaRemateRival(5, false);
assert(figs.length === 3, "control: hay tres en la línea (" + figs.length + ")");
assert(figs[0] === st.mios[3], "[1] SÍNTOMA: la que está más cerca llega sin su número ni su pinta");
assert(figs.slice(1).every(function (j) { return st.mios.indexOf(j) > 0; }), "[1] SÍNTOMA: las otras dos van sin nadie");
assert(new Set(figs).size === 3, "[1] hay una persona repetida");
assert(placas.length === 1 && placas[0] === st.mios[3], "[2] la placa tiene que ir solo en la que está más cerca (" + placas.length + ")");

/* [3] con la súper defensa pone el cuerpo VOS */
const L = D.remateRivalAuto({ tirador: st.rivales[5], arco: { x: 0, y: st.H / 2 }, defensores: st.mios.slice(1), arquero: { nivel: 55, aguante: 900 }, aguanteMax: 1000, cfg: s.BAL.definicion });
figs = [];
s.escenaRemateRival(5, false, D.conSuperDefensa(L, st.mios[5]));
assert(figs[0] === st.mios[5] && figs.slice(1).every(function (j) { return j && !j.esVos; }), "[3] con VOS en el bloqueo, alguna de las otras también es VOS");

console.log((mal ? "✗" : "✓") + " bloqueo_con_cara: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
