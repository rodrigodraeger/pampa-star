/* PAMPA STAR · LO QUE DICE LA SEMANA ES CIERTO (25/dic)
   Visto jugando la carrera: la tabla mostraba al rival 5.º, recién ganador, y
   el hecho de la semana decía "El rival viene último y enojado".
     [1] en cada semana del Master de verdad, ninguno de los hechos que pueden
         salir afirma algo que la tabla, el fixture o tu camiseta desmienten
     [2] con jugadora, ningún texto del hecho, de sus respuestas ni de LA
         VUELTA queda en masculino, y al revés con jugador
   node phaser/test/eventos_ciertos.test.js */
"use strict";
const M = require("./_escena_de_mentira.js"), G = require("../logic/genero.js"), T = require("../logic/temporada.js");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

const A = M.armar(), VIDA = A.datos.vida || JSON.parse(require("fs").readFileSync(require("path").join(M.RAIZ, "data/eventos_temporada.json"), "utf8"));
const ROSTER = A.datos.roster, DIVS = A.datos.divisiones.divisiones;
A.reg.set("vida", VIDA);
const textosDe = e => [e.texto].concat(...e.opciones.map(o => [o.texto, o.frase_relator].concat(Object.keys(o.vuelta || {}).map(k => o.vuelta[k]))));

/* ---------- [1] ---------- */
const AFIRMA = [
  [/viene último/, c => c.posRival === c.equipos, "que el rival viene último"],
  [/\bpuntero\b/, c => c.posRival === 1, "que el rival viene puntero"],
  [/m[áa]s arriba/, c => c.posRival < c.posMia, "que el rival está más arriba"],
  [/m[áa]s abajo|de abajo es/, c => c.posRival > c.posMia, "que el rival está más abajo"],
  [/\binvicto\b/, c => c.perdidos === 0, "que alguien viene invicto"],
  [/no para de ganar/, c => c.racha >= 3, "que el equipo no para de ganar"],
  [/sin ganar|no ganan/, c => c.racha <= -3, "que el equipo no gana"],
  [/otra localidad/, c => !c.mismaLocalidad, "que el otro club es de otra localidad"],
  [/\b(nueve|la 9)\b/, c => c.numero !== 9, "que la 9 la lleva otra persona"],
  [/cancha del rival|micro de la hinchada|colectivo camino al partido/, c => c.visita, "que se juega afuera"],
  [/primera fecha/, c => c.fecha === 0, "que es la primera fecha"],
  [/esta camiseta/, c => c.temporadaN === 1, "que estrenás camiseta"],
  [/el domingo pasado/, () => false, "un resultado del domingo pasado, que el juego no guarda"]
];
const V = A.window.PampaVida, elegir = V.elegirEvento, salieron = {};
let semanas = 0, posibles = [];
V.elegirEvento = function (D, vistos, ctx) { posibles = D.eventos.filter(e => V.aplicaCondicion(e, ctx)); return elegir.apply(V, arguments); };
Object.keys(ROSTER.clubes_por_pueblo).forEach((pueblo, ip) => ["primera_b", "primera_a", "regional"].forEach((div, id) => [9, 7, 2].forEach((numero, inum) => {
  const s = A.nueva(), save = A.carreraNueva(pueblo);
  s.T = T; s.Ma = A.window.PampaMaster; s.DIV = A.datos.divisiones;
  save.division = div; save.temporadaN = 2 + id; save.numero = numero;
  save.origen = { marcas: ["cosecha"] };
  save.temporada = T.crear({ division: div, miClub: save.club, rivales: DIVS[div].rivales, semilla: 7 + ip * 31 + id * 5 + inum });
  s.save = save;
  const t = save.temporada, meta = ROSTER.clubes_por_pueblo[pueblo];
  while (!T.terminada(t)) {
    const partido = t.fixture[t.fecha].find(p => p.local === save.club || p.visita === save.club), rival = partido.local === save.club ? partido.visita : partido.local;
    const pos = T.posiciones(t), f = pos.find(q => q.equipo === save.club), r = pos.find(q => q.equipo === rival);
    s.sortearEvento(rival); semanas++;
    const ctx = { equipos: pos.length, posMia: pos.indexOf(f) + 1, posRival: pos.indexOf(r) + 1, racha: save.racha, numero: numero, fecha: t.fecha, temporadaN: save.temporadaN,
      visita: partido.visita === save.club,
      mismaLocalidad: rival.indexOf(pueblo) >= 0 || ROSTER.localidad_de_club[rival] === pueblo };
    posibles.forEach(e => textosDe(e).forEach(x => AFIRMA.forEach(a => {
      salieron[e.id] = true;
      ctx.perdidos = (e.condicion === "rival_arriba" ? r : f).p;
      if (a[0].test(G.resolver(x, "jugadora")) || a[0].test(G.resolver(x, "jugador"))) assert(a[1](ctx), "[1] " + e.id + " dice " + a[2] + " y no es así (rival " + ctx.posRival + ".º, vos " + ctx.posMia + ".º, racha " + ctx.racha + ", la " + numero + ", " + rival + "): «" + x + "»");
    })));
    /* rachas largas para los dos lados: se gana o se pierde de a cuatro */
    const gano = Math.floor((t.fecha + ip + inum) / 4) % 2 === 0;
    T.jugarFecha(t, gano ? 2 : 0, gano ? 0 : 1);
    save.racha = gano ? Math.max(1, save.racha + 1) : Math.min(-1, save.racha - 1);
  }
})));
["puntero", "descendido", "racha", "mala_racha", "nueve", "cancha_rival", "clasico", "primera_fecha", "micro"].forEach(id => assert(salieron[id], "[1] control: '" + id + "' pudo salir alguna vez"));
console.log("[1] " + semanas + " semanas, " + Object.keys(salieron).length + " hechos distintos");

/* ---------- [2] ---------- */
const OJO = "nueve|capitán|arquero|goleador|delantero|defensor|compañero";
const MASC = new RegExp("(^|[^\\p{L}])(el|al|del) (" + OJO + ")(?!\\p{L})|comen crudo|de parado|comés callado|jugás suelto|tenía curtido|ni enterado", "iu");
const FEM = /(^|[^\p{L}])(la nueve|la capitana|la arquera)(?!\p{L})|comen cruda|comés callada|jugás suelta|tenía curtida|ni enterada/iu;
VIDA.eventos.forEach(e => textosDe(e).forEach(x => {
  const ella = G.resolver(x, "jugadora"), el = G.resolver(x, "jugador");
  assert(!MASC.test(ella), "[2] SÍNTOMA: con jugadora, " + e.id + " dice «" + ella + "»");
  assert(!FEM.test(el), "[2] con jugador, " + e.id + " dice «" + el + "»");
}));

console.log((mal ? "✗ " : "✓ ") + "eventos_ciertos: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
