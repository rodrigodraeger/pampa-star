/* PAMPA STAR · 25/dic/2026 — EN "TE REMATAN", TU DEFENSA ES LA QUE JUEGA
   La viñeta recibía una copia de quien bloquea, sin su número ni su pinta, y
   las otras que se tiran iban sin nadie: en la 3D la primera salía con otra
   cara y de celeste, y las demás eran copias de VOS.
     [1] cada figura de tu equipo es una persona distinta del plantel, entera
     [2] la placa con el nombre va una sola vez, en la que está más cerca
     [3] si la bloquea VOS, las otras siguen siendo ellas
     [4] cuando te preguntan qué hace tu arquera, el nombre de quien patea no
         le tapa la pelota, y pelota hay siempre
     [5] la placa va encima de todas las figuras: las otras que se tiran y
         quien ataja le tapaban el nombre
     [6] en el pase, el nombre de quien la espera va arriba de su cabeza: a los
         pies se lo tapaba quien se tira a cortar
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
const bolaDePlano = s.bolaDePlano, preguntarArquero = s.preguntarArquero;
let figs = [], placas = [], orden = [];
s.figuraDePlano = function (pose, j, rival) { const f = { x: 0, y: 0, displayHeight: 100, displayWidth: 60, active: true, scale: 1 }; orden.push("figura"); if (!rival && !/^arquero/.test(pose)) figs.push(j); return f; };
s.placaDePlano = function (x, y, j, rival, otra) { orden.push(rival ? "placa rival" : "placa junto a " + otra); if (!rival) placas.push(j); return "la del rival"; };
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
assert(orden.length === 7 && orden[6] === "placa junto a la del rival", "[5] SÍNTOMA: las figuras le tapan el nombre a quien la bloquea (" + orden.join(", ") + ")");

/* [3] con la súper defensa pone el cuerpo VOS */
const L = D.remateRivalAuto({ tirador: st.rivales[5], arco: { x: 0, y: st.H / 2 }, defensores: st.mios.slice(1), arquero: { nivel: 55, aguante: 900 }, aguanteMax: 1000, cfg: s.BAL.definicion });
figs = [];
s.escenaRemateRival(5, false, D.conSuperDefensa(L, st.mios[5]));
assert(figs[0] === st.mios[5] && figs.slice(1).every(function (j) { return j && !j.esVos; }), "[3] con VOS en el bloqueo, alguna de las otras también es VOS");

/* [4] con el dibujo que tiene la pelota entre los pies (data/poses_manifest.json) */
s.texPelota = function () { return { key: "pelota", esc: 1 }; };
s.add.sprite = function (x, y) { return { x: x, y: y, setScale: function () { return this; } }; };
s.cineContent = s.add.container();
s.figuraDePlano = function (pose, j, rival, x, y, alto) { return { x: x, y: y, displayWidth: alto * 0.86, displayHeight: alto, _pelota: { x: 0.498, y: 0.906, r: 0.089 } }; };
let bola = null, placa = null;
s.bolaDePlano = function (f) { return (bola = bolaDePlano.call(s, f)); };
s.placaDePlano = function (x, y) { placa = y; };
[["la elección de la arquera", function () { preguntarArquero.call(s, 5, false, L, []); }], ["la súper defensa", function () { s.preguntarSuperDefensa(5); }]].forEach(function (q) {
  bola = placa = null;
  q[1]();
  assert(bola && Math.abs(bola.y - placa) > 0.089 * 300 + 12, "[4] SÍNTOMA: en " + q[0] + " el nombre va encima de la pelota (pelota en " + (bola && bola.y) + ", nombre en " + placa + ")");
  /* el dibujo de la jugadora no dice dónde va la pelota: la pone la escena */
  const figura = s.figuraDePlano;
  s.figuraDePlano = function () { return Object.assign(figura.apply(s, arguments), { _pelota: null }); };
  s.cineContent = s.add.container();
  q[1]();
  assert(s.cineContent.list.some(function (o) { return o.x === 360; }), "[4] SÍNTOMA: en " + q[0] + " le va a pegar a nada");
  s.figuraDePlano = figura;
});

/* [6] el pase */
const nombres = {};
s.figuraDePlano = function (pose, j, rival, x, y, alto) { return { x: x, y: y, displayHeight: alto, displayWidth: alto, active: true, scale: 1 }; };
const placaReal = Object.getPrototypeOf(s).placaDePlano;
let suya = null;
s.placaDePlano = function (x, y, j) { nombres[j.nombre] = y; const t = placaReal.apply(s, arguments); if (j === st.mios[2]) suya = t; return t; };
s.marcaDeBando = function (g) { return g; };
s.bolaDePlano = function () { return { x: 0, y: 0, active: true }; };
[false, true].forEach(function (llega) {
  s.escenaPase({ pateador: st.mios[1], receptor: st.mios[2], cortador: st.rivales[3], win: llega });
  assert(nombres.mia2 < 540 * 0.5 - 190 / 2, "[6] SÍNTOMA: el nombre de quien la espera va en y=" + nombres.mia2 + ", donde se tira quien corta");
  assert(suya._queda === llega, "[6] SÍNTOMA: " + (llega ? "le llega y su nombre se apaga" : "se la cortan y su nombre queda encima de quien la cortó"));
});

console.log((mal ? "✗" : "✓") + " bloqueo_con_cara: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
