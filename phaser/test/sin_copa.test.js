/* PAMPA STAR · EL CIERRE DE LA TEMPORADA SIN COPA (data/final.json sin_copa)
   Terminar en el medio de la tabla es el final más común de una temporada y
   pasaba sin pantalla. Usa la puesta de las ceremonias sin cambiar
   ceremoniaDe, que para estas temporadas sigue devolviendo null. */
var path = require("path"), fs = require("fs");
var Fi = require(path.join(__dirname, "../logic/final.js"));
var FINAL = require(path.join(__dirname, "../../data/final.json"));
var TRIB = require(path.join(__dirname, "../../data/tribuna.json"));
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.log("  ✗ " + m); } }

var C = FINAL.sin_copa;
assert(C && !FINAL.ceremonias.sin_copa, "sin_copa va aparte de las ceremonias");
assert(Fi.ceremoniaDe({ posicion: 4 }) === null, "control: terminar en el medio sigue sin ceremonia para la lógica");
["rotulo", "titular", "bajada", "pose", "relator", "lista", "conservas", "sigue"].forEach(function (k) {
  assert(typeof C[k] === "string" && C[k].length > 0, "sin_copa tiene " + k);
});
/* los marcadores que arma datosDeCeremonia (scenes/ceremonia_ui.js) */
var CONOCIDOS = ["club", "pueblo", "posicion", "titulos", "div", "div_de", "div_en", "div_a", "prox", "prox_de", "prox_en", "prox_a"];
var marcas = function (t) { return (t.match(/\{[a-z_]+\}/g) || []).map(function (m) { return m.slice(1, -1); }); };
var textos = [C.titular, C.bajada, C.conservas, C.sigue, C.sigue_mundial].concat(C.dice, C.dice_cerca);
C.tribuna.forEach(function (par) { par.forEach(function (d) { textos.push(d.texto); }); });
assert(C.sigue_mundial && !/[Ss]ube/.test(C.sigue_mundial), "en el Mundial no se promete un ascenso: no hay adónde subir");
textos.forEach(function (t) {
  marcas(t).forEach(function (m) { assert(CONOCIDOS.indexOf(m) >= 0, "marcador desconocido {" + m + "} en: " + t); });
});
assert(C.dice.length >= 6 && C.dice_cerca.length >= 3 && C.tribuna.length >= 6, "hay frases para varias temporadas sin repetir");
assert(new Set(C.dice.concat(C.dice_cerca)).size === C.dice.length + C.dice_cerca.length, "el Profe no repite una frase");
var personajes = TRIB.personajes.map(function (p) { return p.id; });
C.tribuna.forEach(function (par, i) {
  assert(par.length === 2 && par.every(function (d) { return personajes.indexOf(d.quien) >= 0 && d.texto.length <= 70; }), "tribuna " + i + ": dos renglones cortos de gente de la tribuna");
});
assert(FINAL.ceremonias.descenso.pose === C.pose, "la pose ya la precarga la tabla de la última fecha (la del descenso)");

/* el cableado: la tabla abre el cierre y la ceremonia sabe armarlo */
var master = fs.readFileSync(path.join(__dirname, "../scenes/master.js"), "utf8");
var cer = fs.readFileSync(path.join(__dirname, "../scenes/ceremonia_ui.js"), "utf8");
assert(/FIN\.ceremoniaDe\(vFin\) \|\| [^\n]*sin_copa/.test(master), "la tabla terminada pasa por el cierre sin copa");
assert(/ceremoniaDe\(v\) \|\| "sin_copa"/.test(cer) && /tipo === "sin_copa"\) return/.test(cer), "la ceremonia arma el tipo sin_copa con su lista");

console.log(mal === 0 ? "\n✓ TODOS OK — " + ok + " asserts, 0 fallaron." : "\n✗ " + mal + " FALLARON (" + ok + " ok)");
process.exit(mal === 0 ? 0 : 1);
