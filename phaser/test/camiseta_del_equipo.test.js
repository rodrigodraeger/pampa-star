/* PAMPA STAR · test de LA CAMISETA DEL EQUIPO (crítica de afuera, 25/dic).
   Elegías la bordó en TU PINTA y tu equipo entero seguía de celeste; y a quien
   repite cara en el plantel el retrato le cambia el pelo, pero corría con el
   del dibujo.
   [1] las diez de campo salen con tu camiseta y el pelo de su retrato, en la
       corrida, en cada pose y en el retrato; quien ataja y el rival, con la suya
   [2] con la celeste y sin repetir cara, las claves de siempre
   [3] el número se mide en el dibujo que dice la clave, y al revés si va espejada
   [4] el precalentamiento prepara la misma corrida que después pide la cancha
   [5] en el editor hay una sola camiseta para vos y tus amistades
   [6] las máscaras: puntos que quedaban sin teñir o se teñían de más
   [7] el 10 de la espalda se borra con su línea y su parte en sombra
   node phaser/test/camiseta_del_equipo.test.js */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const PM = require("./_partido_de_mentira.js"), PNG = require("./_png.js");
const RAIZ = PM.RAIZ, json = r => JSON.parse(PM.leer(r));
const CARAS = json("data/caras_manifest.json"), POSES = json("data/poses_manifest.json"), IDENT = json("data/identidades_manifest.json");
const ZONAS = json("data/zonas_manifest.json").imagenes, ROSTER = json("data/roster_pampeano.json");

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

/* un partido con once de cada lado y todas las ilustraciones bajadas. Lo que
   se tiñe o se numera se anota: { base, clave, mapa } y { base, clave, num, txt, espejo } */
function partido(genero, look) {
  const E = PM.escena({
    logica: ["phaser/logic/ambiente.js", "phaser/logic/vestir.js", "phaser/logic/avatar.js"],
    mixins: ["phaser/scenes/cine_arte.js", "phaser/scenes/definicion_ui.js", "phaser/scenes/escenas_v9.js", "phaser/scenes/avatar_arte.js"]
  });
  const s = E.s, W = E.W, AA = W.PampaAvatarArte, vivas = new Set(), tenidas = [], numeros = [];
  Object.keys(ZONAS).forEach(k => vivas.add(k));
  Object.keys(POSES.poses).forEach(id => { vivas.add("pose_" + id); if (POSES.poses[id].jugadora) vivas.add("pose_" + id + "__jugadora"); });
  IDENT.identidades.forEach(d => { vivas.add("ident_" + d.id); if (d.izq) vivas.add("ident_" + d.id + "_izq"); if (d.remate) vivas.add("ident_" + d.id + "_remate"); });
  s.textures = { exists: k => vivas.has(k) };
  W.__PAMPA_ZONAS = { def: ZONAS };
  W.PampaAvatar.setCatalogoManifest(W.PampaAvatar.configDeCaras(CARAS));
  AA.tenirImagen = (sc, base, clave, mapa) => { if (!vivas.has(clave)) tenidas.push({ base, clave, mapa }); vivas.add(clave); return clave; };
  AA.renumerarImagen = (sc, base, clave, num, txt, espejo) => { numeros.push({ base, clave, num, txt, espejo }); vivas.add(clave); return clave; };
  AA.poseTenida = (sc, id, l) => { const P = AA.pedidoDeTinte(sc, id, l); if (P) { vivas.add(P.clave); return P.clave; } return genero === "jugadora" && vivas.has("pose_" + id + "__jugadora") ? "pose_" + id + "__jugadora" : null; };
  W.PampaVestidas = { vestirYa: (g, id, destino) => { const k = W.PampaVestir.claveVestida(id, destino); vivas.add(k); return k; } };
  const R = s.game.registry;
  R.set("caras", CARAS); R.set("poses", POSES); R.set("genero", genero);
  s._identMan = IDENT;
  const nombres = ROSTER.jugadores.map(j => j.nombre), puestos = ["DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "DEL", "VOL", "DEL"];
  s.st.mios = [{ nombre: nombres[0], numero: 1, pos: "ARQ" }].concat(puestos.map((p, i) => ({ nombre: nombres[i + 1], numero: i + 2, pos: p })));
  const vos = s.st.mios[9];
  Object.assign(vos, { nombre: "VOS", esVos: true, look: W.PampaAvatar.validarLook(look) });
  s.st.rivales = [{ nombre: nombres[20], numero: 1, pos: "ARQ" }].concat(puestos.map((p, i) => ({ nombre: nombres[i + 21], numero: i + 2, pos: p })));
  s.st.ctrl = 9;
  return { E, s, W, AA, vivas, tenidas, numeros, vos, campo: s.st.mios.filter(j => !j.esVos && j.pos !== "ARQ") };
}
const camisetaDe = mapa => (mapa || []).find(m => m.zona === "camiseta");
const LISTA = ["quite", "bloqueo_salto", "bloqueo_piso", "gambeta_gana", "gambeta_pierde", "pared", "pase", "recibiendo", "remate", "volea", "cabezazo", "chilena", "de_espaldas", "celebracion", "cansado"];
const BORDO = CARAS.camisetas.findIndex(c => /Bord/.test(c.n)) + 1;

/* ---------- [1] ---------- */
["jugador", "jugadora"].forEach(genero => {
  const T = partido(genero, { cara: 0, tCam: BORDO }), s = T.s, RAMPA = T.W.PampaAvatar.RAMPAS.camiseta[CARAS.camisetas[BORDO - 1].n];
  const igual = m => m && JSON.stringify(m.rampa) === JSON.stringify(RAMPA);
  let conOtroPelo = 0;
  T.campo.forEach(j => {
    const n = genero + ", la " + j.numero + " " + j.nombre, b = s._pedidoDeBusto(j, false);
    assert(igual(camisetaDe(b.mapa)), "[1] SÍNTOMA: " + n + ": el retrato del cruce sigue de celeste (" + b.clave + ")");
    const corre = s.conSuNumero(s.identidadDe(j, false), j), t = T.tenidas.find(p => p.clave === corre.replace(/_n\d+$/, ""));
    assert(corre.indexOf("_cam" + BORDO) > 0 && t && igual(camisetaDe(t.mapa)), "[1] SÍNTOMA: " + n + " corre de celeste (" + corre + ")");
    if (!t) return;
    /* el pelo del retrato, en los dibujos que tienen zona de pelo */
    const pelo = b.tPelo && ZONAS[t.base] && ZONAS[t.base].zonas.pelo ? "p" + b.tPelo : "";
    assert(t.clave === t.base + "_cam" + BORDO + pelo, "[1] SÍNTOMA: " + n + ": corre con un pelo y en el retrato tiene otro (" + t.clave + ", retrato " + b.clave + ")");
    if (pelo) conOtroPelo++;
    assert(new RegExp("_n" + j.numero + "$").test(corre) || (genero === "jugador" && IDENT.identidades.some(d => "ident_" + d.id === t.base && d.dorsal === j.numero)), "[1] " + n + ": con su número (" + corre + ")");
    LISTA.forEach(id => { const k = s.poseMia(id, j); assert(k && k.indexOf("_cam" + BORDO) > 0, "[1] SÍNTOMA: " + n + " hace '" + id + "' de celeste (" + k + ")"); });
    /* la barrida y el bloqueo del piso están dibujados con la del rival: se visten */
    const destino = T.W.PampaVestir.destinoDelLook({ tCam: BORDO }, CARAS.camisetas);
    ["barrida", "bloqueo"].forEach(id => { const k = s.poseMia(id, j); assert(k === T.W.PampaVestir.claveVestida((genero === "jugadora" ? id + "__jugadora" : id), destino), "[1] " + n + ": '" + id + "' vestida de tu camiseta (" + k + ")"); });
  });
  if (genero === "jugadora") assert(conOtroPelo > 0, "[1] control: en once hay caras repetidas y alguna corre con el pelo teñido (" + conOtroPelo + ")");
  const arq = s.st.mios[0], riv = s.st.rivales[5];
  assert(!camisetaDe(s._pedidoDeBusto(arq, false).mapa) && s.conSuRopa("pose_quite", arq) === "pose_quite", "[1] quien ataja en tu equipo sigue con su buzo");
  assert(s.conSuRopa("pose_quite", riv) === "pose_quite" && camisetaDe(s._pedidoDeBusto(riv, true).mapa).rampa[1] !== RAMPA[1], "[1] el rival, con la suya");
  console.log("[1] " + genero + ": " + T.campo.length + " de campo por " + (LISTA.length + 2) + " poses, la corrida y el retrato con " + CARAS.camisetas[BORDO - 1].n + "; " + conOtroPelo + " con el pelo de su retrato");
});

/* ---------- [2] ---------- */
["jugador", "jugadora"].forEach(genero => {
  const T = partido(genero, { cara: 0, tCam: 0 }), s = T.s;
  let sinTocar = 0;
  T.campo.forEach(j => {
    const pelo = s._pedidoDeBusto(j, false).tPelo;
    if (pelo) return;
    const corre = s.conSuNumero(s.identidadDe(j, false), j), quita = s.poseMia("quite", j);
    assert(corre.indexOf("_cam") < 0 && quita === "pose_quite" + (genero === "jugadora" ? "__jugadora" : ""), "[2] " + genero + ": con la celeste, " + j.nombre + " usa el dibujo tal cual (" + corre + ", " + quita + ")");
    sinTocar++;
  });
  assert(sinTocar >= 5, "[2] " + genero + ": control, hay quien no repite cara (" + sinTocar + ")");
  console.log("[2] " + genero + ": con la celeste, " + sinTocar + " sin una sola textura de más");
});

/* ---------- [3] ---------- */
{
  const T = partido("jugadora", { cara: 0, tCam: BORDO }), s = T.s, j = T.campo[1], P = POSES.poses, B = "_cam" + BORDO;
  s._pedidoDeBusto = () => ({ base: "cara_x", tPelo: 0 });
  T.numeros.length = 0;
  s.conSuNumero("pose_corriendo_melena__jugadora", j);
  assert(T.numeros[0] && T.numeros[0].num === P.corriendo_melena.numero_jugadora, "[3] SÍNTOMA: sin decir la pose (EL TOQUE) corría con el 10 del dibujo");
  s.conSuNumero("pose_corriendo_melena__jugadora", j, "corriendo");
  assert(T.numeros[1].num === P.corriendo_melena.numero_jugadora, "[3] SÍNTOMA: el número con la medida de la corrida de otro pelo");
  const k = s.conSuNumero("pose_quite__jugadora" + B + "_n4", j, "quite", true);
  assert(k === "pose_quite__jugadora" + B, "[3] volver a pedirla no apila copias (" + k + ")");
  const e = s.conSuNumero("pose_gambeta_gana__jugadora", j, "gambeta_gana", true), u = T.numeros[T.numeros.length - 1];
  assert(e === "pose_gambeta_gana__jugadora" + B + "_n" + j.numero + "e" && u.espejo === true && u.base === "pose_gambeta_gana__jugadora" + B, "[3] la figura que se ve espejada lleva el número al revés, sobre la ya vestida (" + e + ")");
  console.log("[3] el número sale del dibujo que dice la clave");
}

/* ---------- [4] ---------- */
["jugador", "jugadora"].forEach(genero => {
  const T = partido(genero, { cara: 0, tCam: BORDO }), s = T.s, cola = [];
  T.W.PampaPrecalentar = { agregar: t => { cola.push(t.clave); return true; }, tiene: () => false };
  T.AA.trabajoDeTinteImagen = (sc, base, clave) => ({ clave: "tinte:" + clave });
  T.AA.trabajoDeTinte = () => null;
  s.armarPrecalentamiento();
  T.tenidas.length = 0;
  T.campo.forEach(j => {
    s.conSuNumero(s.identidadDe(j, false), j);
    const pide = T.tenidas.map(t => t.clave);
    assert(pide.every(k => cola.indexOf("tinte:" + k) >= 0), "[4] " + genero + ": la corrida de " + j.nombre + " ya está preparada al salir a la cancha (" + pide.join(" ") + ")");
  });
  assert(T.tenidas.length > 0, "[4] control: la cancha pidió corridas teñidas");
  console.log("[4] " + genero + ": " + T.tenidas.length + " corridas preparadas antes del partido");
});

/* ---------- [5] ---------- */
{
  const W = { Phaser: { Scene: function () { } }, PF: {}, PampaSFX: null }, ctx = { window: W, Phaser: W.Phaser, console, Math, JSON, Object, Array, String, Number };
  vm.createContext(ctx);
  W.PampaAvatar = require("../logic/avatar.js");
  W.PampaAvatar.setCatalogoManifest(W.PampaAvatar.configDeCaras(CARAS));
  vm.runInContext(PM.leer("phaser/scenes/editor.js"), ctx, { filename: "editor.js" });
  const s = Object.create(W.PampaEditor.prototype);
  s._v2 = true; s.CM = CARAS; s.refrescar = () => { };
  s.personajes = [0, 1, 2].map(i => ({ clave: "p" + i, look: W.PampaAvatar.validarLook({ cara: i, tCam: 2, tPiel: 1 }) }));
  s.sel = 1;
  s.mover("camiseta", 1);
  assert(s.personajes.every(p => p.look.tCam === 3), "[5] SÍNTOMA: cambiar la camiseta de una amistad la dejaba distinta de la tuya (" + s.personajes.map(p => p.look.tCam) + ")");
  s.mover("piel", 1);
  assert(s.personajes[1].look.tPiel === 2 && s.personajes[0].look.tPiel === 1, "[5] la piel sigue siendo de cada quien");
  console.log("[5] una sola camiseta en el editor");
}

/* ---------- [6] ---------- */
{
  const NADA = 0, PELO = 80, PIEL = 160, TELA = 240, cache = {};
  [
    ["pose_remate", 0.34, 0.75, PIEL, "la pierna de atrás"], ["pose_remate__jugadora", 0.34, 0.75, PIEL, "la pierna de atrás"],
    ["pose_chilena", 0.62, 0.57, NADA, "el short blanco"], ["pose_chilena__jugadora", 0.62, 0.57, NADA, "el short blanco"],
    ["pose_de_espaldas", 0.67, 0.21, TELA, "la luz de los hombros"], ["pose_de_espaldas__jugadora", 0.67, 0.21, TELA, "la luz de los hombros"],
    ["pose_pase", 0.62, 0.03, PELO, "la coronilla"],
    ["cara_clasico", 0.003, 0.99, TELA, "la punta del hombro"], ["cara_melena__jugadora", 0.003, 0.99, TELA, "la punta del hombro"],
    ["cara_flequillo", 0.692, 0.437, NADA, "el brillo del ojo"], ["cara_colorado", 0.297, 0.095, PELO, "la punta de un mechón"]
  ].forEach(([k, x, y, zona, que]) => {
    const m = cache[k] || (cache[k] = PNG.leer(fs.readFileSync(path.join(RAIZ, ZONAS[k].mascara)))), v = PNG.pixel(m, Math.round(x * m.ancho), Math.round(y * m.alto))[0];
    assert(v === zona, "[6] " + k + ": " + que + " en " + x + "," + y + " da " + v + " y va " + zona);
  });
  /* la base de la piel es la piel iluminada: con la de la sombra, al cambiar de piel la luz se quemaba */
  ["pose_de_espaldas", "pose_de_espaldas__jugadora"].forEach(k => assert(ZONAS[k].zonas.piel.luz[1] > 190, "[6] SÍNTOMA: " + k + ": los brazos salen casi blancos (base " + ZONAS[k].zonas.piel.luz[1] + ")"));
  console.log("[6] las máscaras, en once puntos");
}

/* ---------- [7] ---------- */
{
  const H = require("../logic/halo.js");
  [["de_espaldas", "assets/_fuente/poses/pose_de_espaldas.png"], ["de_espaldas_sin_pelota", "assets/_fuente/poses/pose_de_espaldas_sin_pelota.png"]].forEach(([id, f]) => {
    const img = PNG.leer(fs.readFileSync(path.join(RAIZ, f))), num = POSES.poses[id].numero, z = H.cajaDeNumero(num, img.ancho, img.alto, 0, 0), d = img.datos;
    const restos = () => { let n = 0; for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) { const i = (y * img.ancho + x) * 4, mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); if (mx < 75 || mx - mn < 40) n++; } return n; };
    const antes = restos();
    H.borrarNumero(d, img.ancho, img.alto, z);
    const quedan = restos();
    assert(antes > 20000 && quedan < 100, "[7] SÍNTOMA: " + id + ": del 10 quedan la línea y la parte en sombra (" + quedan + " de " + antes + " px)");
    console.log("[7] " + id + ": del 10 quedan " + quedan + " px de " + antes);
  });
}

console.log(mal === 0 ? "\n✓ TODOS OK — " + ok + " asserts, 0 fallaron." : "\n✗ " + mal + " FALLARON (" + ok + " ok)");
process.exit(mal === 0 ? 0 : 1);
