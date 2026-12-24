/* PAMPA STAR · LOS TRES APODOS RENOMBRADOS (24/dic): una carrera guardada con
   el nombre viejo de tu club se reconoce y pasa al nuevo, tabla incluida.
   node phaser/test/apodos_viejos.test.js */
"use strict";
const path = require("path"), fs = require("fs"), assert = require("assert");
const M = require("../logic/master.js"), T = require("../logic/temporada.js");
const RAIZ = path.join(__dirname, "..", "..");
const ROSTER = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "roster_pampeano.json"), "utf8"));
const DIV = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "divisiones.json"), "utf8")).divisiones;
const VIEJOS = { "Santa Rosa": "Polvo de Santa Rosa", "Realicó": "Churrasco de Realicó", "Guatraché": "Laucha de Guatraché" };
let n = 0;
Object.keys(VIEJOS).forEach(function (p) {
  const viejo = VIEJOS[p], nuevo = M.nombreDeTuClub(p, ROSTER);
  assert(nuevo !== viejo && M.esNombreViejoDeTuClub(viejo, p) && !M.esNombreViejoDeTuClub(nuevo, p), p + ": el viejo se reconoce y el nuevo no");
  assert(JSON.stringify(ROSTER).indexOf(viejo) < 0, "el roster ya no dice " + viejo);
  const t = T.crear({ division: "primera_b", miClub: viejo, rivales: DIV.primera_b.rivales, semilla: 5 });
  T.jugarFecha(t, 2, 1);
  const mapa = {}; mapa[viejo] = nuevo;
  T.renombrarEquipos(t, mapa);
  assert(t.miClub === nuevo && JSON.stringify(t).indexOf(viejo) < 0, p + ": la temporada guardada queda con el nombre nuevo");
  n += 3;
});
console.log("✓ TODOS OK — " + n + " asserts, 0 fallaron.");
