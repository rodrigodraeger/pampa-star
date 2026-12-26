/* PAMPA STAR 3D · 26/dic/2026 — LA PANTALLA FINAL, SIN LA FRANJA VACÍA
   Con la cancha a pantalla entera, la franja del panel queda solo detrás del
   nombre de quien la lleva. Al terminar el nombre se apagaba y la franja no:
   quedaba un rectángulo oscuro sobre el pasto.
   node phaser/test/final_sin_franja.test.js */
"use strict";
const E = require("./_partido_de_mentira.js").escena(), s = E.s;
s.panelNombre = s.add.text(54, 292, "10 · VOS");
s.panelFranja = s.add.rectangle(144, 292, 288, 24);
s._goles = []; s.anotarGoles = function () { };
s.pantallaFinal(s.st);
const mal = [s.panelNombre, s.panelFranja].filter(function (o) { return o.visible; }).length;
console.log(mal ? "✗ SÍNTOMA: en la pantalla final queda la franja vacía" : "✓ final_sin_franja: se apagan el nombre y su franja");
process.exit(mal ? 1 : 0);
