/* PAMPA STAR · EL CARTEL DE LA VIÑETA ANTERIOR NO CRUZA (25/dic)
   Visto jugando: gambeta ganada, falta, y el tiro libre con "le erraron a la
   marca y seguís de largo" escrito al pie. La bajada entra con una espera de
   240 ms: si salteás la viñeta antes, cerrarEscena la apaga y el tween que
   seguía vivo la vuelve a prender en la escena que sigue.
     [1] el tiro libre, EL TOQUE y los especiales entran por jugadonAbrir, y
         ahí se corta el tween y se apagan el cartel y la bajada
   node phaser/test/cartel_anterior.test.js */
"use strict";
var PM = require("./_partido_de_mentira.js");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var E = PM.escena({ mixins: ["phaser/scenes/jugadon_ui.js"] }), s = E.s, vivos = [];
s.cineBig = s.add.text(0, 0, "¡GAMBETA!", {}); s.cineSub = s.add.text(0, 0, "le erraron a la marca", {}); s.cineLabel = s.add.text(0, 0, "", {});
s.cineLayer = s.add.container(); s.cineBG = s.add.graphics(); s.limpiarContenido = function () { };
s.uiCam.setZoom = s.uiCam.centerOn = function () { return s.uiCam; };
s.tweens.killTweensOf = function (o) { vivos = vivos.filter(function (v) { return v !== o; }); };

s.cineBig.setAlpha(0); s.cineSub.setAlpha(0); vivos = [s.cineBig, s.cineSub];   // salteada a mitad de su entrada
s.jugadonAbrir("");
vivos.forEach(function (o) { o.setAlpha(1); });   // lo que hace el tween si nadie lo cortó
assert(s.cineSub.alpha === 0, "[1] SÍNTOMA: la bajada de la gambeta queda escrita sobre el tiro libre");
assert(s.cineBig.alpha === 0, "[1] SÍNTOMA: el cartel de la viñeta anterior queda encima de la escena nueva");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
