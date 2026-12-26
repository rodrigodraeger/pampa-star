/* PAMPA STAR · EL MASTER EN EL TELÉFONO (25/dic)
   Vistos jugando a 740x360, donde la letra crece 1,5:
     [1] los capítulos largos de la historia pasaban por debajo de SEGUIR y
         los del Regional y el Nacional terminaban fuera de la pantalla; en la
         pregunta, un título de dos renglones pisaba su bajada
     [2] en la ceremonia de fin de temporada, la lista de lo que cambia se
         metía debajo de SEGUIR y el último renglón quedaba afuera
     [3] en TU CARRERA el título de la fila se salía por la derecha, y los
         créditos bajaban hasta los botones
     [4] la ayuda del código de carrera pisaba la ficha, y la bajada de ARMÁ
         TU CARRERA el primer nombre del mapa; en el mapa, el nombre de una
         localidad iba encima del punto de otra (también en la PC)
     [5] en OPCIONES, los nombres de los estilos de música se salían de su
         pastilla
   En la PC todo queda donde estaba.
   node phaser/test/telefono_master.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const json = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));
const M = require("./_escena_de_mentira.js"), MED = require("./_metricas.js"), PIEL = require("../logic/piel.js");
const T = require("../logic/temporada.js"), Fi = require("../logic/final.js"), Ma = require("../logic/master.js");
const FIN = json("data/final.json"), DIV = json("data/divisiones.json"), BAL = json("phaser/data/balance.json");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

const TELEFONOS = { "740x360": 640, "844x390": 693 }, PC = 1280;
const IDS = Ma.DIVISIONES.map(d => d.id), CLUB = "El Bagual de Winifreda";

/* un texto mide lo que mide en el navegador: el avance de la tipografía, el
   size-adjust de 125% de VT323, el factor del teléfono y el corte de renglón.
   El alto por renglón, medido a 740x360: 1,2 de la letra en VT323 y 1,1 en
   Archivo Black; los signos que VT323 no trae (★ ▲), 0,9 */
function conMedidaReal(s) {
  const crear = s.add.text;
  s.add.text = function (x, y, t, st) {
    const o = crear(x, y, t, Object.assign({}, st)), pad = st.padding || {}, propia = /VT323/.test(st.fontFamily);
    let aire = st.lineSpacing || 0;
    const px = () => PIEL.tamTexto(parseFloat(o.style.fontSize), PIEL.factorDe(s.game), BAL.legibilidad.telefono);
    const ancho = q => {
      if (!propia) return MED.ancho(q, { fuente: "display", px: px() });
      const signos = MED.ajenas(q, "texto");
      return MED.ancho([...q].filter(l => signos.indexOf(l) < 0).join(""), { fuente: "texto", px: px() }) * 1.25 + signos.length * 0.9 * px();
    };
    o.runWordWrap = q => {
      const ww = st.wordWrap && st.wordWrap.width;
      if (!ww) return String(q);
      return String(q).split("\n").map(par => {
        const ren = []; let c = "";
        par.split(" ").forEach(p => { const k = c ? c + " " + p : p; if (c && ancho(k) > ww) { ren.push(c); c = p; } else c = k; });
        return ren.concat(c).join("\n");
      }).join("\n");
    };
    const mide = () => {
      const ren = o.runWordWrap(o.text).split("\n");
      o.width = Math.max(...ren.map(ancho)) + 2 * (pad.x || 0);
      o.height = ren.length * Math.ceil(px() * (propia ? 1.2 : 1.1)) + (ren.length - 1) * aire + 2 * (pad.y || 0) + (st.strokeThickness || 0);
      return o;
    };
    o.setText = q => { o.text = String(q); return mide(); };
    o.setFontSize = q => { o.style.fontSize = parseFloat(q) + "px"; return mide(); };
    o.setLineSpacing = v => { aire = v; return mide(); };
    return mide();
  };
  return s;
}
/* lo que se pisa, se sale de la pantalla o se sale de su botón */
function choques(s) {
  const T1 = [], R = [], mal = [];
  (function barrer(l) {
    l.forEach(o => {
      if (o.visible === false || o.alpha === 0) return;
      if (o.list) { barrer(o.list); return; }
      if (o.type === "Text" && o.text.trim()) { const b = o.getBounds(); T1.push({ t: o.text.replace(/\s+/g, " ").slice(0, 50), x: b.x + 1, r: b.right - 1, y: b.y + b.height * 0.08, b: b.bottom - b.height * 0.08 }); }
      if (o.type === "Rectangle" && o.input && o.fillAlpha > 0 && o.width > 30 && o.width < 700) R.push(o.getBounds());
    });
  })(s.children.list);
  T1.forEach((a, i) => {
    if (a.x < -1 || a.r > 961 || a.y < -1 || a.b > 541) mal.push("«" + a.t + "» sale de la pantalla (" + [a.x, a.y, a.r, a.b].map(Math.round) + ")");
    T1.slice(i + 1).forEach(c => {
      if (Math.min(a.r, c.r) - Math.max(a.x, c.x) > 2 && Math.min(a.b, c.b) - Math.max(a.y, c.y) > 1) mal.push("«" + a.t + "» pisa «" + c.t + "»");
    });
    const q = R.filter(k => (a.x + a.r) / 2 > k.x && (a.x + a.r) / 2 < k.right && (a.y + a.b) / 2 > k.y && (a.y + a.b) / 2 < k.bottom)[0];
    if (q && (a.x < q.x - 1 || a.r > q.right + 1 || a.y < q.y - 1 || a.b > q.bottom + 1)) mal.push("«" + a.t + "» se sale de su botón");
    /* y ningún texto queda debajo de un botón ajeno */
    R.forEach(k => { if (k !== q && Math.min(a.r, k.right) - Math.max(a.x, k.x) > 2 && Math.min(a.b, k.bottom) - Math.max(a.y, k.y) > 1) mal.push("«" + a.t + "» queda debajo de un botón"); });
  });
  return mal;
}
const texto = (s, re) => s.children.list.find(o => o.type === "Text" && re.test(o.text));
function armar(visible, escena, extra) {
  const A = M.armar(Object.assign({ lienzo: visible, tactil: visible !== PC, logicaExtra: ["phaser/logic/final.js", "phaser/logic/capitulos.js", "phaser/logic/carrera.js"], escena: escena }, extra));
  A.window.PF.texto = "'VT323',monospace"; A.window.PF.display = "'Archivo Black'";
  A.reg.set("final", FIN);
  A.reg.set("poses", json("data/poses_manifest.json"));
  A.reg.set("megacosas", json("data/megacosas.json"));
  A.reg.set("relatos", json("data/relatos.json"));
  A.reg.set("tribuna", json("data/tribuna.json"));
  return A;
}
function carrera(div) {
  return { v: 1, club: CLUB, pueblo: "Winifreda", division: div, temporadaN: 3, titulos: [], historial: [], origen: null, genero: "jugadora", capitulos: {},
    temporada: T.crear({ division: div, miClub: CLUB, rivales: DIV.divisiones[div].rivales, semilla: 7 }) };
}
function escena(A, div) {
  const s = conMedidaReal(A.nueva());
  s.save = carrera(div); s.T = T; s.Ma = Ma; s.DIV = DIV;
  A.reg.set("genero", "jugadora");
  s.textures.exists = () => true;
  s.escribir = (o, q, quien, fin) => { o.setText(q); if (fin) fin(); };
  s.completarEscritura = () => false;
  s.dibujarIcono = s.caraDeRelator = s.destello = () => null;
  return s;
}

/* ---------- [1] los capítulos ---------- */
function capitulo(visible, div) {
  const s = escena(armar(visible, "phaser/scenes/capitulo_ui.js"), div), cap = FIN.historia.capitulos[div];
  s.vistaCapituloArmada(cap, "pose_" + cap.pose);
  const cuerpo = s.children.list.filter(o => o.type === "Text").sort((a, b) => b.text.length - a.text.length)[0];
  const cortes = { choques: choques(s), px: cuerpo.style.fontSize, fin: cuerpo.getBounds().bottom };
  s.teclas("ENTER");
  const pregunta = { choques: choques(s), px: cuerpo.style.fontSize, cartas: s.children.list.filter(o => o.type === "Rectangle" && o.input).map(o => o.height) };
  s.teclas("ONE");
  return { cortes: cortes, pregunta: pregunta, cierre: { choques: choques(s), px: cuerpo.style.fontSize } };
}
Object.keys(TELEFONOS).forEach(k => {
  IDS.forEach(d => {
    const c = capitulo(TELEFONOS[k], d);
    ["cortes", "pregunta", "cierre"].forEach(p => assert(!c[p].choques.length, "[1] a " + k + ", el capítulo de " + d + " (" + p + ") se lee entero: " + c[p].choques.join(" | ")));
    assert(parseInt(c.cortes.px, 10) >= 13 && c.pregunta.px === "17px", "[1] a " + k + ", " + d + ": la letra no baja del piso (" + c.cortes.px + ") y la pregunta vuelve a 17 (" + c.pregunta.px + ")");
  });
});
IDS.forEach(d => {
  const c = capitulo(PC, d);
  assert(c.cortes.px === "17px" && c.pregunta.cartas.every(h => h === 72) && !c.cortes.choques.length, "[1] en la PC, el capítulo de " + d + " sigue a 17 px y con cartas de 72");
});
console.log("[1] los cinco capítulos, con su pregunta y su cierre");

/* ---------- [2] las ceremonias ---------- */
function temporadaCon(s, puesto) {
  const t = s.save.temporada, yo = t.tabla.find(f => f.equipo === t.miClub), otros = t.tabla.filter(f => f !== yo);
  t.fecha = t.fixture.length;
  otros.forEach((f, i) => Object.assign(f, { pj: 18, g: 12 - i, e: 2, p: 4 + i, gf: 40 - i, gc: 20, pts: 40 - i * 3 }));
  Object.assign(yo, { pj: 18, g: 9, e: 3, p: 6, gf: 31, gc: 22, pts: puesto === 1 ? 50 : puesto >= otros.length ? 1 : 40 - (puesto - 1) * 3 + 1 });
  return Fi.veredicto(T, s.save, IDS, BAL.partido);
}
function ceremonia(visible, div, puesto) {
  const s = escena(armar(visible, "phaser/scenes/ceremonia_ui.js"), div);
  s.load = { image: () => { }, once: () => { }, start: () => { } };
  const v = temporadaCon(s, puesto);
  s.vistaCeremonia(v);
  s.teclas("ENTER");
  return { v: v, tipo: Fi.ceremoniaDe(v) || "sin_copa", choques: choques(s), lista: texto(s, /^[▲▼■★▶] (?!SEGUIR|A LA RADIO)/), seguir: texto(s, /^▶ (SEGUIR|A LA RADIO)$/), s: s };
}
const vistos = {};
Object.keys(TELEFONOS).forEach(k => {
  IDS.forEach(d => [1, 3, 10].forEach(p => {
    const c = ceremonia(TELEFONOS[k], d, p);
    vistos[c.tipo] = true;
    assert(c.lista && c.seguir, "control: la ceremonia de " + d + " " + p + "º llegó a la lista y a SEGUIR");
    assert(!c.choques.length, "[2] a " + k + ", el fin de temporada de " + d + " " + p + "º (" + c.tipo + ") entra: " + c.choques.join(" | "));
    if (c.tipo === "titulo" || c.tipo === "descenso") assert(/las arqueras atajan/.test(texto(c.s, /atajan/).text), "[2] con jugadora, lo que cambia habla de las arqueras: " + texto(c.s, /atajan/).text);
  }));
});
["titulo", "descenso", "gloria", "sin_copa"].forEach(t => assert(vistos[t], "control: se midió la ceremonia de " + t));
IDS.forEach(d => {
  const c = ceremonia(PC, d, 3);
  assert(c.lista.style.fontSize === "16px" && !c.choques.length, "[2] en la PC la lista sigue a 16 px (" + d + ")");
});
console.log("[2] las ceremonias: título, descenso, gloria y temporada sin copa");

/* ---------- [3] TU CARRERA y los créditos ---------- */
function final(visible, larga) {
  const s = escena(armar(visible, "phaser/scenes/ceremonia_ui.js"), "mundial");
  IDS.forEach((d, i) => { s.save.capitulos[d] = { eleccion: 0, temporadaN: i + 1 }; });
  s.save.fichaje = { grande: FIN.historia.grande, seleccion: FIN.historia.seleccion };
  if (larga) {
    s.save.temporadaN = 12;
    s.save.titulos = [{ temporada: 2, division: "primera_b" }];
    s.save.historial = ["primera_b", "primera_a", "regional", "primera_a", "regional", "nacional", "nacional", "mundial", "mundial"]
      .map((d, i) => ({ temporada: i + 3, division: d, puesto: i % 3 === 2 ? 1 : 4, pts: 22 + i, g: 7, e: 3, p: 4, gf: 31, gc: 20, golesTuyos: i % 2 ? 5 : null, campeon: i % 3 === 2, asciende: i % 3 === 2 }));
  }
  const v = temporadaCon(s, 1);
  s.vistaTuCarrera(v);
  const carr = { choques: choques(s), fila: texto(s, /^★ CAMPEONA DEL MUNDO$/), filas: s.children.list.filter(o => o.type === "Text" && o.x === 60).length - 1 };
  s.vistaCreditos(v);
  return { carrera: carr, creditos: { choques: choques(s), rubro: texto(s, /^MOTOR$/), y: texto(s, /^¿Y AHORA\?$/) } };
}
Object.keys(TELEFONOS).forEach(k => [false, true].forEach(larga => {
  const f = final(TELEFONOS[k], larga), cual = larga ? "una carrera de doce temporadas" : "una carrera corta";
  assert(f.carrera.fila && !f.carrera.choques.length, "[3] a " + k + ", TU CARRERA de " + cual + " entra: " + f.carrera.choques.join(" | "));
  assert(!f.creditos.choques.length, "[3] a " + k + ", los créditos de " + cual + " no llegan a los botones: " + f.creditos.choques.join(" | "));
}));
const fPC = final(PC, true);
assert(fPC.carrera.fila.style.fontSize === "15px" && fPC.creditos.rubro.x === 480 && !fPC.creditos.choques.length, "[3] en la PC las filas siguen a 15 px y los créditos centrados");
console.log("[3] TU CARRERA y los créditos");

/* ---------- [4] el código y la elección de localidad ---------- */
function codigo(visible) { const s = escena(armar(visible), "primera_b"); s.vistaCodigo(); return s; }
function elegir(visible) {
  const A = armar(visible), G = A.ctx.Phaser.Geom;
  /* los nombres del mapa se esquivan con right y bottom, como los de Phaser */
  G.Rectangle = Object.assign(function (x, y, w, h) { Object.assign(this, { x: x, y: y, width: w, height: h, right: x + w, bottom: y + h }); }, G.Rectangle);
  const s = escena(A, "primera_b");
  s.save = null; s.marcaSinGuardar = () => { };
  s.vistaElegir();
  return s;
}
Object.keys(TELEFONOS).forEach(k => {
  const c = choques(codigo(TELEFONOS[k])), e = choques(elegir(TELEFONOS[k]));
  assert(!c.length, "[4] a " + k + ", el código de carrera se lee: " + c.join(" | "));
  assert(!e.length, "[4] a " + k + ", ARMÁ TU CARRERA no pisa el mapa: " + e.join(" | "));
});
const cPC = codigo(PC), ePC = elegir(PC);
assert(texto(cPC, /^CÓDIGO DE CARRERA$/).y === 46 && texto(cPC, /^Tu carrera entera/).y === 74, "[4] en la PC el título del código sigue en 46 y la ayuda en 74");
assert(texto(ePC, /^ARMÁ TU CARRERA$/).y === 26 && texto(ePC, /el campeón SUBE/).y === 54, "[4] en la PC ARMÁ TU CARRERA sigue en 26 y su bajada en 54");
/* la carta de TU CLUB: "zona centro" iba sobre el borde de abajo, también en la PC */
[["en la PC", ePC]].concat(Object.keys(TELEFONOS).map(k => ["a " + k, elegir(TELEFONOS[k])])).forEach(([k, s]) => {
  const capa = s._mapaCapa.list, F = capa.filter(o => o.type === "Rectangle" && o.width === s.mapaCaja.wFicha).map(o => o.getBounds())[0];
  const suyos = capa.filter(o => o.type === "Text" && o.x > F.x).map(o => ({ t: o.text, b: o.getBounds() })).filter(o => o.b.y < F.bottom);
  const mal = suyos.filter(o => o.b.bottom > F.bottom - 3).map(o => o.t);
  assert(suyos.some(o => /^zona /.test(o.t)) && !mal.length, "[4] " + k + ", la carta de TU CLUB deja aire abajo: " + mal.join(" | "));
});
/* cada nombre del mapa, con cualquiera de las diez elegida: 2 px de roce son
   el borde de la chapita */
[PC].concat(Object.values(TELEFONOS)).forEach(v => {
  const s = elegir(v), C = s.mapaCaja, mal = [];
  s.pueblos.forEach((sel, i) => {
    s.pSel = i; s.dibujarMapa();
    const capa = s._mapaCapa.list, cajas = capa.filter(o => o.type === "Text" && s.pueblos.indexOf(o.text) >= 0).map(o => ({ t: o.text, b: o.getBounds() }));
    const puntos = capa.filter(o => o.type === "Arc" && o.width <= 16).map(o => ({ t: "un punto", b: o.getBounds() }));
    assert(cajas.length === 10 && puntos.length === 10, "control: el mapa tiene diez nombres y diez puntos (" + cajas.length + ", " + puntos.length + ")");
    cajas.forEach((a, k) => {
      if (a.b.x < C.x || a.b.right > C.x + C.w || a.b.y < C.y) mal.push(a.t + " sale del mapa (con " + sel + ")");
      cajas.slice(k + 1).concat(puntos).forEach(o => { if (Math.min(a.b.right, o.b.right) - Math.max(a.b.x, o.b.x) > 2 && Math.min(a.b.bottom, o.b.bottom) - Math.max(a.b.y, o.b.y) > 2) mal.push(a.t + " pisa " + o.t + " (con " + sel + ")"); });
    });
  });
  assert(!mal.length, "[4] SÍNTOMA: en el mapa a " + v + ": " + mal.join(" | "));
});
console.log("[4] el código de carrera y la elección de localidad");

/* ---------- [5] OPCIONES ---------- */
function opciones(visible, estilo) {
  const A = armar(visible, "phaser/scenes/titulo.js", { logicaExtra: ["phaser/logic/opciones.js"], clase: "PampaTitulo", key: "titulo" });
  A.window.PampaSFX = { ui: () => { }, isMuted: () => false, setMuted: () => { }, setVolumenes: () => { } };
  A.reg.set("audio", json("data/audio.json"));
  const s = conMedidaReal(A.nueva());
  s.crudoDelMaster = () => null; s.pedirMusica = () => true;
  s.create();
  s.op.estilo = estilo;
  s.vistaOpciones();
  return s;
}
const ESTILOS = opciones(PC, "mezcla").filasDeOpciones().find(f => f.n === "ESTILO DE MÚSICA").chips;
assert(ESTILOS.length === 5, "control: hay cinco estilos de música (" + ESTILOS.map(c => c.n) + ")");
Object.keys(TELEFONOS).forEach(k => ESTILOS.forEach(e => {
  const c = choques(opciones(TELEFONOS[k], e.k));
  assert(!c.length, "[5] a " + k + ", con " + e.n + " elegido, cada nombre entra en su pastilla: " + c.join(" | "));
}));
const anchoDe = s => { const t = texto(s, /RAP$/); return s.children.list.filter(o => o.type === "Rectangle" && o.y === t.y).map(o => Math.round(o.width)); };
assert(new Set(anchoDe(opciones(PC, "mezcla"))).size === 1, "[5] en la PC las cinco pastillas siguen parejas (" + anchoDe(opciones(PC, "mezcla")) + ")");
console.log("[5] OPCIONES: los cinco estilos de música");

if (mal) { console.error("✗ telefono_master: " + mal + " mal, " + ok + " bien"); process.exit(1); }
console.log("✓ telefono_master: " + ok + " ok, 0 mal");
