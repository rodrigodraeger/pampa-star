/* PAMPA STAR · EN EL TOQUE, QUIEN ATAJA ESPERA EN GUARDIA (25/dic)
   Rodri, 15/nov: "en los tiros el arquero está siempre en la misma postura".
   Se arregló en el frente y en el viaje, y EL TOQUE quedó con arquero_ataja
   (de rodillas, con el hueco de la pelota vacío) desde el primer cuadro.
     [1] mientras la pelota viene, está en guardia y mide lo de una persona
     [2] sin el arte de la guardia queda la de antes
     [3] si la agarra, pasa a la de rodillas con la pelota en el hueco y por
         detrás; si la manda al córner, no
   node phaser/test/toque_guardia.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

const E = require("./_partido_de_mentira.js").escena({ logica: ["phaser/logic/toque.js"], mixins: ["phaser/scenes/toque_ui.js"] });
const s = E.s;
const POSES = JSON.parse(fs.readFileSync(path.join(RAIZ, "data/poses_manifest.json"), "utf8"));
s.game.registry.set("poses", POSES);
/* el tamaño real de cada dibujo, leído del webp */
function medida(archivo) {
  const b = fs.readFileSync(path.join(RAIZ, "assets/poses", archivo)), t = b.toString("latin1", 12, 16);
  if (t === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (t === "VP8L") { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}
function imagen(x, y, k) {
  const o = { x: x, y: y, k: k, escala: 1, originY: 0.5 };
  const mide = function () { const m = medida(POSES.poses[o.k.replace(/^pose_/, "")].archivo); o.width = m.w; o.height = m.h; o.displayWidth = m.w * o.escala; o.displayHeight = m.h * o.escala; return o; };
  o.setOrigin = function (a, b) { o.originY = b; return o; };
  o.setTexture = function (q) { o.k = q; return mide(); };
  o.setScale = function (e) { o.escala = e; return mide(); };
  return mide();
}
let hayGuardia = true;
s.poseKey = function (id) { return id === "arquero_guardia" && !hayGuardia ? null : "pose_" + id; };
s.poseRivalNaranja = function (id) { return "pose_" + id; };
s.figuraArquero = function () { return "pose_arquero_ataja"; };
s.textures = { exists: function () { return false; } };
s.add.image = imagen;
const pincel = {};
["fillStyle", "fillRect", "fillPoints", "lineStyle", "lineBetween"].forEach(function (k) { pincel[k] = function () { return pincel; }; });
s.add.graphics = function () { return pincel; };
s.cineBG = pincel; s.cineContent = { add: function () { } };
const fondo = function () { return s.toqueFondo(); };

/* [1] */
let a = fondo();
const vos = 1.85 * 58;   // lo que mide quien remata en el borde de adelante (HPX)
assert(a.k === "pose_arquero_guardia", "[1] SÍNTOMA: quien ataja espera de rodillas y con el hueco de la pelota (" + a.k + ")");
assert(a.originY === 1 && a.displayHeight > vos * 0.7 && a.displayHeight < vos, "[1] parado y a escala de quien remata (" + Math.round(a.displayHeight) + " px)");

/* [3] */
const obj = function () { const o = { x: 0, y: 0 }; ["setVisible", "setTexture", "setScale"].forEach(function (k) { o[k] = function (v) { o[k + "_"] = v; return o; }; }); o.setPosition = function (x, y) { o.x = x; o.y = y; return o; }; return o; };
s.texPelota = function (d) { return { key: "ball" + Math.round(d), esc: 1 }; };
["gloves", "afuera"].forEach(function (k) { if (!s.SFX[k]) s.SFX[k] = function () { }; });
s.salirCine = function () { }; s.punch = function () { };
["atajada", "corner"].forEach(function (sale) {
  a = fondo();
  const e = E.W.PampaToque.crearJugada({ semilla: 5, cfg: E.BAL.toque, jugador: { stats: { tiro: 60, reflejos: 60, velocidad: 60 }, aguanteFrac: 1, pie: "der" } });
  e.t = e.tFin;
  const bola = obj(); let debajo = null;
  s.cineContent.moveBelow = function (x, y) { debajo = [x, y]; };
  s._tqSigue = { e: e, propia: true, arq: a, bola: bola, sombra: obj(), bolaEsc: 1, abajo: [] };
  s.res = { outcome: sale };
  E.tweens.length = 0;
  s.toqueSinRemate();
  assert(a.k === "pose_arquero_guardia", "[3] mientras la pelota va, sigue en guardia");
  E.tweens.filter(function (t) { return t.cfg.targets === bola; })[0].cfg.onComplete();
  if (sale === "corner") { assert(a.k === "pose_arquero_guardia", "[3] la que manda al córner no la agarra"); return; }
  const P = POSES.poses.arquero_ataja.pelota;
  assert(a.k === "pose_arquero_ataja" && a.displayHeight < vos * 0.85, "[3] la que agarra, de rodillas y más baja que parado (" + a.k + ", " + Math.round(a.displayHeight) + " px)");
  assert(Math.abs(bola.x - (a.x + (P.x - 0.5) * a.displayWidth)) < 0.5 && Math.abs(bola.y - (a.y - (1 - P.y) * a.displayHeight)) < 0.5, "[3] la pelota queda en el hueco del dibujo");
  assert(debajo && debajo[0] === bola && debajo[1] === a, "[3] y por detrás de las manos");
});

/* [2] */
hayGuardia = false;
a = fondo();
assert(a.k === "pose_arquero_ataja", "[2] sin el arte de la guardia queda la de antes (" + a.k + ")");

console.log((mal ? "✗" : "✓") + " toque_guardia: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
