/* PAMPA STAR · UNA SOLA PELOTA (25/dic)
   En EL TOQUE y en el pase largo se veían dos: la del juego y otra pintada en
   la ilustración. La regla está en _pelota del manifiesto: la pose que
   declara `pelota` (o se llama _sin_pelota) está limpia y se le puede poner
   la del juego; la que no la declara la trae pintada.
     [1] el pase largo: quien la tira y quien la espera
     [2] EL TOQUE: mientras espera y en cada forma de pegarle
   node phaser/test/una_sola_pelota.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

const E = require("./_partido_de_mentira.js").escena({ logica: ["phaser/logic/toque.js", "phaser/logic/perspectiva.js"], mixins: ["phaser/scenes/toque_ui.js"] });
const s = E.s, T = E.W.PampaToque;
const POSES = JSON.parse(fs.readFileSync(path.join(RAIZ, "data/poses_manifest.json"), "utf8")).poses;
const limpia = function (id) { return !!POSES[id] && (!!POSES[id].pelota || /_sin_pelota$/.test(id)); };
function obj() {
  const o = { width: 100, height: 100, list: [] };
  ["setVisible", "setTexture", "setScale", "setOrigin", "setAlpha", "setPosition", "setFlipX", "setAngle", "clear", "fillStyle", "fillEllipse",
    "strokeEllipse", "lineStyle", "lineBetween"].forEach(function (k) { o[k] = function (v) { o[k + "_"] = v; return o; }; });
  return o;
}

/* [1] */
s.poseKey = function (id) { return POSES[id] ? id : null; };
s.poseDePlano = function (id) { return id; };
s.conSuNumero = function (k) { return k; };
s.dibujarProfundoEnPanel = s.modoLateralVisible = function () { };
s._split = true;
s._prof = { g: obj(), tirador: obj(), receptor: obj(), pelota: obj(), sombraR: obj() };
assert(s.entrarProfundo("pase", { rival: false, de: {}, para: {} }) && s._prof.pelota.setVisible_ === true, "[1] el pase largo dibuja la pelota del juego");
["tirador", "receptor"].forEach(function (q) {
  const id = s._prof[q].setTexture_;
  assert(limpia(id), "[1] SÍNTOMA: dos pelotas en el pase largo, " + q + " usa " + id + " y la trae pintada");
});

/* [2] */
s.escalaDePose = function () { return 1; };
s.lineasVelocidad = function () { };
s.cineContent = { bringToTop: function () { }, getIndex: function () { return 0; }, moveTo: function () { } };
const pide = function (tecnica) {
  const e = T.crearJugada({ semilla: 7, cfg: s.BAL.toque, jugador: { stats: { tiro: 60, aereo: 60, velocidad: 60 }, aguanteFrac: 1, pie: "der" } });
  if (tecnica) e.golpe = { tecnica: tecnica, ts: e.t, tc: e.t };
  s._tq = { e: e, j: { esVos: true }, anillo: obj(), marca: obj(), mira: obj(), prota: obj(), bola: obj(), sombra: obj(), bolaEsc: 1 };
  s.toqueDibujar(0.016);
  return s._tq.prota.setTexture_;
};
[null].concat(Object.keys(s.BAL.toque.tecnicas).filter(function (k) { return s.BAL.toque.tecnicas[k].pose; })).forEach(function (t) {
  const id = pide(t);
  assert(limpia(id), "[2] SÍNTOMA: dos pelotas en EL TOQUE, " + (t || "mientras espera") + " usa " + id + " y la trae pintada");
});

console.log((mal ? "✗" : "✓") + " una_sola_pelota: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
