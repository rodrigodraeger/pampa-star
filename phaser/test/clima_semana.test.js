/* PAMPA STAR · EL CLIMA DE LA SEMANA (24/dic, jugando la 3D): salió "Heló
   anoche" y a la fecha siguiente "cuarenta grados a la sombra". Los dos
   eventos (no_con) no salen con menos de nueve fechas de por medio.
   node phaser/test/clima_semana.test.js */
"use strict";
const path = require("path"), fs = require("fs"), assert = require("assert");
const V = require("../logic/vida.js");
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "data", "eventos_temporada.json"), "utf8"));
let n = 0;
for (let semilla = 1; semilla <= 300; semilla++) {
  let vistos = [];
  for (let fecha = 0; fecha < 20; fecha++) {
    const r = V.elegirEvento(DATA, vistos, {}, semilla * 97 + fecha);
    vistos = r.vistos;
    const ult = vistos.slice(-10);
    assert(!(ult.indexOf("calor") >= 0 && ult.indexOf("helada") >= 0), "calor y helada a menos de nueve fechas (semilla " + semilla + ", fecha " + fecha + ")");
    n++;
  }
}
console.log("✓ TODOS OK — " + n + " asserts, 0 fallaron.");
