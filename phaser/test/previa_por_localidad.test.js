/* PAMPA STAR · test de LA PREVIA SEGÚN DE DÓNDE ES CADA CLUB
   24/dic, crítica de afuera: la previa contra un club de tu localidad hablaba
   de "la gente de allá", y media Primera B no era de ningún lado. Recorre las
   diez localidades propias por los 18 rivales de la B y la A en las 18 fechas:
     [1] la localidad del rival se nombra una sola vez (el nombre del club no
         cuenta, y si ya la dice no se repite)
     [2] contra el otro club de tu localidad, la página es la suya
     [3] la figura que nombra la previa está enfrente en ese partido
     [4] cincuenta apodos distintos, que no son una localidad
   node phaser/test/previa_por_localidad.test.js */
"use strict";
const path = require("path"), RAIZ = path.join(__dirname, "..", "..");
const R = require(path.join(RAIZ, "data/roster_pampeano.json")), REL = require(path.join(RAIZ, "data/relatos.json"));
const DIV = require(path.join(RAIZ, "data/divisiones.json")).divisiones;
const E = require("./_partido_de_mentira.js").escena({ logica: ["phaser/logic/avatar.js", "phaser/logic/puesto.js", "phaser/logic/dialogo.js"] });
const s = E.s, D = E.W.PampaDialogo;
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; if (mal <= 12) console.error("✗ " + m); } }

const reg = { roster: R };
s.game.registry.get = k => reg[k];
const pueblos = Object.keys(R.clubes_por_pueblo);
const veces = (t, q) => t.split(q).length - 1;
let vecinos = 0;
pueblos.forEach(p => ["primera_b", "primera_a"].forEach(division => DIV[division].rivales.forEach(rival => {
  const loc = D.localidadDe(rival, R);
  let estrella;
  for (let fecha = 0; fecha < 18; fecha++) {
    const pv = D.previaDeLaFecha({ rival, division, roster: R, tuPueblo: p, previa: REL.previa_fecha, relatores: REL.relatores,
      perfil: "de toque", puesto: "3º", fecha, temporadaN: 2, hash: D.hash });
    estrella = pv.estrella;
    const donde = "en " + p + ", fecha " + (fecha + 1) + ", contra " + rival;
    if (!loc) continue;
    const dicha = veces(pv.paginas.join(" ").split(rival).join(" "), loc);
    assert(dicha === (rival.indexOf(loc) >= 0 || loc === p ? 0 : 1), "[1] " + donde + " dice " + loc + " " + dicha + " veces: " + pv.paginas.join(" / "));
    const vecina = REL.previa_fecha.misma_localidad.some(f => pv.paginas.indexOf(f.replace("{rival}", rival)) >= 0);
    assert(vecina === (loc === p), "[2] SÍNTOMA: " + donde + ", " + (loc === p ? "la localidad es la tuya y habla de allá: " : "dice que es de acá: ") + pv.paginas.join(" / "));
    if (loc === p) vecinos++;
  }
  reg.masterPartido = { pueblo: p, rival, estrella };   // como lo arma master.js al salir a la cancha
  const enfrente = s.armarPlanteles().rivales.map(j => j.nombre), fig = R.jugadores.find(j => j.id === estrella);
  assert(fig && enfrente.indexOf(fig.nombre) >= 0, "[3] en " + p + " contra " + rival + " la previa nombra a " + (fig && fig.nombre) + " y no juega (" + enfrente.join(" ") + ")");
})));
assert(vecinos > 0, "[2] hay partidos contra el otro club de tu localidad");

const apodos = R.jugadores.map(j => j.apodo), lugares = pueblos.concat(Object.values(R.localidad_de_club));
assert(new Set(apodos).size === R.jugadores.length, "[4] apodos repetidos: " + apodos.filter((a, i) => apodos.indexOf(a) !== i).join(", "));
apodos.forEach(a => assert(!lugares.some(l => a.indexOf(l) >= 0) && !/pampean/i.test(a), "[4] SÍNTOMA: el apodo «" + a + "» es el lugar de donde viene"));

console.log((mal ? "✗" : "✓") + " previa_por_localidad: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
