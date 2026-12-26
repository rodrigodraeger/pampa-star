/* PAMPA STAR · 25/dic/2026 — EL GLOBO DEL RELATOR Y LOS AVISOS, POR TURNO
   Van en la misma esquina: "SE JUEGA EL DESCUENTO" tapaba el último renglón
   de lo que decía Pichi, y en el teléfono el aviso quedaba entero abajo.
     [1] entra el globo y el aviso sin leer espera; sale cuando el globo se va
     [2] el saque del medio no se avisa tarde, con la pelota ya en juego
     [3] lo que contesta a un toque no espera: corta el globo
     [4] el cartel del descuento no pasa al segundo tiempo
     [5] el aviso que ya se leyó no vuelve
   node phaser/test/globo_y_avisos.test.js */
"use strict";
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function escena() {
  const s = require("./_partido_de_mentira.js").escena({}).s;
  delete s.avisar;
  s._vin = { visible: false, setVisible: function (v) { this.visible = v; } };
  s._vinTxt = { height: 100, setFontSize: function () { return this; }, setText: function () { return this; } };
  s._vinAlto = 176;
  s.tickerTxt = { alpha: 0, setAlpha: function () { return this; } };
  s.tweens.addCounter = function (c) { s.seVaElGlobo = c.onComplete; return { remove: function () { } }; };
  s.cameras.main.fadeIn = function () { };
  return s;
}
const aLaVista = function (s) { return s._avisos.map(function (a) { return a.txt; }).join(" / "); };
const pasa = function (s, ms) { s.time.now += ms; s.atenderVinieta(); s.soltarAvisos(); };

/* [1] */
let s = escena(), cartel = s.BAL.descuento.cartel;
s.avisar(cartel, { clave: "descuento" });
s.vinietaRelator("El árbitro marca el descuento. Una jugada lo define todo.");
assert(s.vinietaALaVista() && aLaVista(s) === "", "[1] SÍNTOMA: el aviso queda a la vista junto al globo (" + aLaVista(s) + ")");
pasa(s, 1000);
s.avisar("¡EQUIPO ENCENDIDO!");
assert(aLaVista(s) === "", "[1] SÍNTOMA: un aviso nuevo entra encima del globo (" + aLaVista(s) + ")");
s.time.now += 2400; s.seVaElGlobo(); pasa(s, 16);
assert(aLaVista(s) === cartel + " / ¡EQUIPO ENCENDIDO!", "[1] al irse el globo salen los dos, en orden (" + aLaVista(s) + ")");

/* [2] el gol: la frase esperó a que se fuera el cartel ¡GOL! */
s = escena();
s._frenado = true; s.vinietaRelator("¡GOL!"); s._frenado = false;
s.sacarDelMedio();
assert(s.vinietaALaVista() && aLaVista(s) === "", "[2] el globo del gol entra antes que el aviso del saque (" + aLaVista(s) + ")");
s.time.now += 3400; s.seVaElGlobo(); pasa(s, 16);
assert(aLaVista(s) === "", "[2] SÍNTOMA: a los 3,4 s todavía avisa el saque (" + aLaVista(s) + ")");
s.sacarDelMedio();
assert(/^Saque del medio/.test(aLaVista(s)), "[2] sin globo, el saque se avisa en el momento");

/* [3] */
s = escena();
s.vinietaRelator("¡Qué atajada!");
s.avisar("No hay a quién dársela…", { clave: "pase", toque: true });
assert(!s.vinietaALaVista() && aLaVista(s) === "No hay a quién dársela…", "[3] SÍNTOMA: la respuesta al toque espera al relator (" + aLaVista(s) + ")");

/* [4] */
s = escena();
s.avisar(cartel, { clave: "descuento" });
s.vinietaRelator("El árbitro marca el descuento.");
s.transicionEntretiempo(); pasa(s, 16);
assert(aLaVista(s) === "", "[4] SÍNTOMA: en el segundo tiempo dice que se juega el descuento del primero (" + aLaVista(s) + ")");

/* [5] */
s = escena();
s.avisar("¡ÚLTIMOS MINUTOS!");
s.time.now += 1500;
s.vinietaRelator("¡GOL!");
s.seVaElGlobo(); pasa(s, 16);
assert(aLaVista(s) === "", "[5] el que ya se leyó vuelve a salir (" + aLaVista(s) + ")");

console.log((mal ? "✗" : "✓") + " globo_y_avisos: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
