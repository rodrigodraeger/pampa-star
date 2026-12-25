/* PAMPA STAR · test de que TU EQUIPO SALE DE TU LOCALIDAD
   24/dic, crítica de afuera: en cualquier club jugaban las mismas diez
   personas al lado tuyo (Thiago al arco, Lautaro, Benja, Mati, Bruno...).
   Corre match.armarPlanteles con el roster de verdad, en las diez
   localidades y contra los 18 clubes de la Primera B y la A:
     [1] juegan con vos quienes son de tu localidad, los que entran por puesto
     [2] contra un club con localidad, enfrente está su gente
     [3] nadie juega en los dos equipos y no falta nadie
     [4] ningún club queda más flojo que otro (promedio de stats, 5 %)
   node phaser/test/plantel_por_localidad.test.js */
"use strict";
const path = require("path"), RAIZ = path.join(__dirname, "..", "..");
const R = require(path.join(RAIZ, "data/roster_pampeano.json")), DIV = require(path.join(RAIZ, "data/divisiones.json")).divisiones;
const E = require("./_partido_de_mentira.js").escena({ logica: ["phaser/logic/avatar.js", "phaser/logic/puesto.js", "phaser/logic/dialogo.js"] });
const s = E.s, D = E.W.PampaDialogo;
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

const reg = { roster: R };
s.game.registry.get = k => reg[k];
const de = {};
R.jugadores.forEach(j => { de[j.nombre] = j; });
const cupo = {};
s.BAL.partido.formacion.forEach(l => { cupo[l.pos] = l.n; });
const media = l => l.reduce((a, j) => a + Object.values(j.stats).reduce((x, y) => x + y, 0) / 8, 0) / l.length;

const medias = {}, equipos = new Set();
Object.keys(R.clubes_por_pueblo).forEach(p => {
  ["primera_b", "primera_a"].forEach(d => DIV[d].rivales.forEach(club => {
    reg.masterPartido = { pueblo: p, rival: club };
    const { mios, rivales } = s.armarPlanteles();
    const conVos = mios.filter(j => !j.esVos), nombres = l => l.map(j => j.nombre);
    const vos = mios.find(j => j.esVos), lugar = pos => cupo[pos] - (vos.pos === pos ? 1 : 0);
    const pueden = Object.keys(cupo).reduce((a, pos) => a + Math.min(lugar(pos), R.jugadores.filter(j => j.pueblo === p && j.posicion_motor === pos).length), 0);
    const propios = conVos.filter(j => de[j.nombre].pueblo === p).length;
    assert(propios === pueden, "[1] en " + p + " contra " + club + " juegan " + propios + " de tu localidad y pueden " + pueden);
    const loc = D.localidadDe(club, R);
    if (loc && loc !== p) {
      const suyos = rivales.filter(j => de[j.nombre].pueblo === loc).length;
      assert(suyos >= 4, "[2] " + club + " juega con " + suyos + " de " + loc + " contra " + p + " (" + nombres(rivales).join(" ") + ")");
    }
    const todos = nombres(conVos).concat(nombres(rivales));
    assert(todos.length === 21 && new Set(todos).size === 21 && todos.every(Boolean), "[3] en " + p + " contra " + club + " falta o se repite alguien");
    equipos.add(nombres(conVos).sort().join());
    medias[p] = media(conVos);
  }));
});
assert(equipos.size >= 10, "[1] SÍNTOMA: el mismo equipo en cualquier club (" + equipos.size + " equipos distintos)");
const v = Object.values(medias);
assert(Math.max(...v) / Math.min(...v) < 1.05, "[4] la fuerza es pareja entre localidades (" + v.map(x => x.toFixed(1)).join(" ") + ")");

/* sin localidad (el partido rápido) sigue armando dos equipos enteros */
delete reg.masterPartido; reg.partidoRapido = { rival: "Cardo Ruso FC" };
const q = s.armarPlanteles();
assert(q.mios.length === 11 && q.mios.filter(j => !j.esVos).every(j => j.nombre) && q.rivales.every(j => j.nombre), "[3] y en el partido rápido también hay once y once");

console.log((mal ? "✗" : "✓") + " plantel_por_localidad: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
