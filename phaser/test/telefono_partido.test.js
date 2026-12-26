/* PAMPA STAR · EL PARTIDO EN EL TELÉFONO (25/dic)
   Vistos jugando a 740x360, donde la letra crece 1,5:
     [1] los globos de la tribuna pasaban a tres renglones y tapaban la
         consigna del menú, el retrato de la derecha y VOLVER. En la PC quedan
         donde estaban
     [2] "⇄ MARCAR CON OTRO" se salía de su botón
     [3] la barra del aguante se dibujaba encima de "AGUANTE RIVAL"
     [4] "NADIE PARA RECIBIRLA" se salía de la carta de PASE ALTO, y "de tu
         campo no llega" tocaba los bordes de la de TIRO
     [5] en el remate de frente, lo que no entra arriba bajaba a tapar los
         números de quienes defienden: ahora va en dos renglones
     [6] en la gambeta, el acercamiento agrandaba los nombres y cortaba el
         del rival en el borde
     [7] en la pantalla final, los renglones de goles y remates se pisaban, y
         quedaba el puntito del rótulo del panel
     [8] en el penal en contra la pista más larga, y en el tiro libre con el
         dedo AL PALO DEL ARQUERO, van en tres renglones y se salían por abajo
     [9] el lienzo se centraba dos veces (el CSS y Phaser) y quedaba corrido:
         113 px negros a la izquierda y 38 a la derecha, a 844x390
    [10] la placa con un nombre largo se cortaba contra el borde en el pase, y
         en "te rematan" la tuya pisaba a la del rival
   node phaser/test/telefono_partido.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const M = require("./_metricas.js"), PIEL = require("../logic/piel.js"), GENERO = require("../logic/genero.js");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

const TELEFONOS = { "740x360": 640, "844x390": 693 }, PC = 1280;
const escalaDe = function (visible) { return { width: 960, height: 540, displaySize: { width: visible, height: visible * 540 / 960 } }; };

/* un texto que mide lo que mide de verdad: el avance de la tipografía, el
   size-adjust de 125% que VT323 lleva en index.html, el factor del teléfono,
   el corte de renglón y el alto (1,2 de la letra en VT323, 1,1 en Archivo Black) */
function medido(s, genero) {
  const L = s.BAL.legibilidad.telefono;
  return function (x, y, t, st) {
    const o = { type: "Text", x: x, y: y, ox: 0, oy: 0, visible: true, alpha: 1, active: true, style: st, wrap: st.wordWrap && st.wordWrap.width };
    const px = PIEL.tamTexto(parseFloat(st.fontSize), PIEL.factorDe(s.game), L), propia = /VT323/.test(st.fontFamily);
    const ancho = function (q) { return M.ancho(q, { fuente: propia ? "texto" : "display", px: px }) * (propia ? 1.25 : 1); };
    const mide = function () {
      const ren = [];
      o.text.split("\n").forEach(function (linea) {
        let c = "";
        linea.split(" ").forEach(function (p) { const k = c ? c + " " + p : p; if (o.wrap && c && ancho(k) > o.wrap) { ren.push(c); c = p; } else c = k; });
        ren.push(c);
      });
      o.renglones = ren.length; o.width = Math.max.apply(null, ren.map(ancho)); o.height = Math.ceil(px * (propia ? 1.2 : 1.1)) * ren.length;
      return o;
    };
    o.setText = function (q) { o.text = GENERO.resolver(String(q), genero || "jugador"); return mide(); };
    o.setOrigin = function (a, b) { o.ox = a; o.oy = b == null ? a : b; return o; };
    o.setPosition = function (a, b) { o.x = a; o.y = b; return o; };
    o.setX = function (v) { o.x = v; return o; }; o.setY = function (v) { o.y = v; return o; };
    o.setVisible = function (v) { o.visible = v; return o; };
    o.setColor = o.setFontSize = o.setAlpha = o.setDepth = function () { return o; };
    o.getBounds = function () { const l = o.x - o.ox * o.width, a = o.y - o.oy * o.height; return { x: l, y: a, left: l, top: a, right: l + o.width, bottom: a + o.height, width: o.width, height: o.height }; };
    return o.setText(t);
  };
}
function partido(visible) {
  const E = require("./_partido_de_mentira.js").escena({
    logicaAntes: ["phaser/logic/duel.js", "phaser/logic/lectura.js"],
    logica: ["phaser/logic/cartas.js", "phaser/logic/jugadon.js", "phaser/logic/tiro.js", "phaser/logic/flujo.js", "phaser/logic/penal.js"],
    mixins: ["tribuna", "cartas", "jugadon", "toque", "frente"].map(function (n) { return "phaser/scenes/" + n + "_ui.js"; }), tactil: visible !== PC
  });
  E.W.PF.texto = "'VT323',monospace"; E.W.PF.display = "'Archivo Black'"; E.W.PampaPiel = PIEL;
  E.s.game.scale = escalaDe(visible);
  return E;
}

/* ---------- [1] los globos ---------- */
const TRIBUNA = JSON.parse(fs.readFileSync(path.join(RAIZ, "data/tribuna.json"), "utf8"));
function globos(visible, genero) {
  const E = partido(visible), s = E.s, sale = [];
  s.add.text = medido(s, genero);
  s.add.image = function () { const o = {}; ["setVisible", "setTexture", "setScale", "setPosition", "setMask"].forEach(function (k) { o[k] = function () { return o; }; }); return o; };
  s.add.graphics = function () {
    const g = { cajas: [] };
    ["fillStyle", "lineStyle", "strokeRoundedRect", "fillTriangle", "strokeCircle", "fillCircle"].forEach(function (k) { g[k] = function () { return g; }; });
    g.clear = function () { g.cajas = []; return g; };
    g.fillRoundedRect = function (x, y, w, h) { g.cajas.push({ x: x, y: y, right: x + w, bottom: y + h }); return g; };
    return g;
  };
  s.textures = { exists: function () { return false; } };
  s.tweens.killTweensOf = function () { };
  s.st.mios = [{ nombre: "Guillermina" }]; s.st.goleador = 0;
  TRIBUNA.dialogos.forEach(function (d) {
    d.intercambios.forEach(function (it) {
      s.game.registry.set("tribuna", { personajes: TRIBUNA.personajes, dialogos: [{ evento: d.evento, intercambios: [{ a: it.a, b: it.b }] }] });
      s.estado = "LIBRE"; s.BAL.tribuna = {}; s._masterPartido = null;
      E.W.PampaTribunaUI.montar(s);
      if (!E.W.PampaTribunaUI.comentar(s, d.evento)) { assert(false, "control: comenta " + it.a); return; }
      s._tribuna.globos.forEach(function (b) { sale.push(Object.assign({ dice: b.dice.text, renglones: b.dice.renglones, finTexto: b.dice.getBounds() }, b.g.cajas[0])); });
    });
  });
  return sale;
}
const CONSIGNA = 228;   // hasta dónde sube la consigna del menú con tres renglones (medido a 740x360)
Object.keys(TELEFONOS).forEach(function (k) {
  ["jugador", "jugadora"].forEach(function (g) {
    const L = globos(TELEFONOS[k], g), bajo = L.filter(function (b) { return b.bottom > CONSIGNA; });
    assert(L.length > 600 && !bajo.length, "[1] SÍNTOMA: a " + k + " un globo baja sobre la consigna y el retrato (" + bajo.length + ", hasta " + Math.round(Math.max.apply(null, L.map(function (b) { return b.bottom; }))) + "): " + (bajo[0] || {}).dice);
    assert(L.every(function (b) { return b.y >= 52 && b.x >= 470 && b.right <= 952; }), "[1] a " + k + ": debajo del nombre del torneo, a la derecha de quien corre y adentro de la pantalla");
    assert(L.every(function (b) { return b.finTexto.right <= b.right && b.finTexto.bottom <= b.bottom; }), "[1] a " + k + ": lo que dicen entra en su globo");
  });
});
const enPC = globos(PC, "jugadora");
assert(enPC.every(function (b, i) { return b.right - b.x === 234 && b.x === (i % 2 ? 718 : 690); }) && enPC[0].y === 122, "[1] en la PC, el ancho y el lugar de siempre");

/* ---------- [2] el botón ---------- */
Object.keys(TELEFONOS).concat(["PC"]).forEach(function (k) {
  const E = partido(TELEFONOS[k] || PC), s = E.s;
  s.add.text = medido(s); s.vestirBoton = function () { }; s._vista4 = true;
  const cont = s.add.container; s.add.container = function (x, y) { const c = cont(); c.x = x; c.y = y; return c; };
  s.buildBotonAccion();
  const r = s._btnCambiar[0], t = s._btnCambiar[1];
  assert(/MARCAR CON/.test(t.text) && t.width + 8 <= r.width, "[2] SÍNTOMA: a " + k + " el rótulo (" + Math.round(t.width) + ") se sale del botón (" + r.width + ")");
  assert(r.x - r.width / 2 >= 735 && r.x + r.width / 2 <= 955 && (k !== "PC" || r.width === 150), "[2] a " + k + ": entre el mapa y el borde (" + r.width + ")");
});

/* ---------- [3] el aguante ---------- */
Object.keys(TELEFONOS).concat(["PC"]).forEach(function (k) {
  const E = partido(TELEFONOS[k] || PC), s = E.s;
  s.add.text = medido(s);
  s.buildBotonPausa = function () { s._btnPausa = [0, 0, { getBounds: function () { return { right: 129 }; } }]; };
  s.buildBotonPantalla = function () { return null; };
  s.bordeIzqDelReloj = function () { return 848; };
  s.rivalEntero = "TOLVANERA FC";
  s.buildHUD();
  const MD = s.MEDIDORES, y = (MD.yBarra || MD.yGuts), barra = { left: MD.xBarra - 2, right: MD.xBarra + MD.wBarra + 2, top: y - 7, bottom: y + 7 };
  const alto = Math.ceil(PIEL.tamTexto(13, PIEL.factorDe(s.game), s.BAL.legibilidad.telefono) * 0.72);   // la mayúscula
  s.lblGuts.setText("AGUANTE RIVAL"); s.txtGuts.setText("1000");
  [s.lblGuts, s.txtGuts].forEach(function (t) {
    const b = t.getBounds();
    assert(!(b.left < barra.right && b.right > barra.left && t.y - alto / 2 < barra.bottom && t.y + alto / 2 > barra.top), "[3] SÍNTOMA: a " + k + " la barra tapa " + t.text);
  });
  assert(s.lblGuts.getBounds().right < s.txtGuts.getBounds().left, "[3] a " + k + ": el rótulo no llega al número");
  assert(barra.top >= 499 && barra.bottom <= 540, "[3] a " + k + ": entre el botón de ACCIÓN y el borde");
});

/* ---------- [4] las cartas de la cruz, rayadas ---------- */
Object.keys(TELEFONOS).concat(["PC"]).forEach(function (k) {
  const E = partido(TELEFONOS[k] || PC), s = E.s, st = s.st;
  E.W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.add.text = medido(s);
  s.add.image = function (x, y) { const o = s.add.rectangle(x, y, 132, 132); o.type = "Image"; return o; };
  s.retratoKey = function () { return "retrato"; }; s.hayEscenas = function () { return true; };
  s.materializarDuelo = s.reanudarLibre = s.cameras.main.ignore = function () { };
  const i = st.mios.findIndex(function (j) { return j.pos === "ATA"; });
  st.ctrl = i; st.posesion = "mia"; st.mios[i].esVos = true; st.mios[i].x = 500; st.mios[i].aguante = 0;
  E.W.PampaFlujo.receptorAereo = function () { return null; }; s._nivelCarrera = 1;
  s.abrirMenuAtaque(0, false);
  const textos = s.menuLayer.list.filter(function (o) { return o.type === "Text"; });
  assert(["GAMBETA", "PASE ALTO", "TIRO"].every(function (d) { return textos.some(function (t) { return t.text === d; }); }), "[4] control: la cruz está armada (" + textos.map(function (t) { return t.text; }).join(" / ") + ")");
  Object.keys(s._menuBtns).forEach(function (d) {
    const r = s._menuBtns[d];
    textos.filter(function (t) { return t.x === r.x && Math.abs(t.y - r.y) < r.height / 2; }).forEach(function (t) {
      assert(t.width <= r.width - 8, "[4] SÍNTOMA: a " + k + " \"" + t.text + "\" (" + Math.round(t.width) + ") se sale de su carta (" + r.width + ")");
    });
  });
});

/* ---------- [5] la lectura del remate de frente ---------- */
const TIPOS = JSON.parse(fs.readFileSync(path.join(RAIZ, "phaser/data/balance.json"), "utf8")).frente.tipos;
const LECTURAS = Object.keys(TIPOS).reduce(function (l, t) { return l.concat(["¡buen perfil!", "un poco mordida", "a destiempo"].map(function (c) { return TIPOS[t].n + " · " + c; })); },
  ["AHÍ LLEGA EL ARQUERO", "LIBRE · el arquero se estira", "LO PUEDE ROZAR EL 10 · GUILLERMINA L.", "PENAL · ARRIBA A LA IZQUIERDA · AL ÁNGULO", "SE VA AFUERA"]);
Object.keys(TELEFONOS).concat(["PC"]).forEach(function (k) {
  const E = partido(TELEFONOS[k] || PC), s = E.s, texto = medido(s);
  const fr = {
    rotulo: texto(18, 22, "REMATE · la pelota viene en movimiento\ncon la pelota al pie elegís la pegada", { fontFamily: E.W.PF.texto, fontSize: "13px" }),
    leyenda: texto(18, 90, "Adelante: 3 BRISA, 4 MICAELA L. · arquera: 1 NAHIR", { fontFamily: E.W.PF.texto, fontSize: "13px" }),
    lectura: texto(420, 54, "", { fontFamily: E.W.PF.display, fontSize: "22px" }).setOrigin(0.5),
    botones: [{ b: { visible: true, y: 128, height: 52 } }]
  };
  LECTURAS.forEach(function (l) {
    s.frenteLectura(fr, l);
    const b = fr.lectura.getBounds();
    assert(b.bottom <= 102 && b.top >= 0 && b.left >= fr.rotulo.getBounds().right && b.right <= 952, "[5] SÍNTOMA: a " + k + " \"" + l + "\" no queda arriba (" + [b.left, b.top, b.right, b.bottom].map(Math.round) + ")");
  });
  s.frenteLectura(fr, "SE VA AFUERA");
  assert(fr.lectura.renglones === 1, "[5] a " + k + ": una corta después de una larga vuelve a un renglón");
});

/* ---------- [6] los nombres en el acercamiento ---------- */
(function () {
  const W = { PF: {} };
  new Function("window", fs.readFileSync(path.join(RAIZ, "phaser/scenes/onda_ui.js"), "utf8"))(W);
  const cosa = function (x, y) {
    const o = { x: x, y: y, scale: 1, active: true, visible: true, displayHeight: 300 };
    o.setScale = function (s) { o.scale = s; return o; };
    o.setPosition = function (a, b) { o.x = a; o.y = b; return o; };
    return o;
  };
  const sc = { cineContent: cosa(0, 0), cineBG: cosa(0, 0), cineFondo: cosa(480, 270), placasCine: [cosa(288, 454), cosa(0, 0), cosa(691, 454), cosa(0, 0)] };
  const donde = function () { const c = sc.cineContent; return sc.placasCine.map(function (p) { return [p.x * c.scale + c.x, p.y * c.scale + c.y, p.scale * c.scale].map(function (v) { return Math.round(v * 1000) / 1000; }); }); };
  const antes = JSON.stringify(donde()), C = JSON.parse(fs.readFileSync(path.join(RAIZ, "phaser/data/balance.json"), "utf8")).onda;
  [C.corte_cerca, C.corte_revela].forEach(function (corte) {
    W.PampaOnda.clavar(sc, { C: { corte_cerca: corte, k: 1 }, lineas: [] }, cosa(288, 280), cosa(691, 280), null);
    assert(sc.cineContent.scale === 1 + corte, "[6] control: la escena se acerca (" + sc.cineContent.scale + ")");
    assert(JSON.stringify(donde()) === antes, "[6] SÍNTOMA: con la escena a " + sc.cineContent.scale + " los nombres se mueven: " + JSON.stringify(donde()));
  });
})();

/* ---------- [7] la pantalla final ---------- */
Object.keys(TELEFONOS).concat(["PC"]).forEach(function (k) {
  [2, 9].forEach(function (goles) {
    const E = partido(TELEFONOS[k] || PC), s = E.s, st = s.st;
    s.add.text = medido(s, "jugadora");
    s.panelMarca = s.add.rectangle(42, 294, 12, 12);
    s.nombreRival = "TOLVANERA FC"; s.anotarGoles = function () { };
    st.golesMio = goles; st.golesRival = 1; st.golesVos = 1; st.rematesMios = 12; st.alArcoMios = 10; st.rematesRival = 11; st.alArcoRival = 5; st.atajadasTuArquero = 4;
    s._goles = [{ mio: false, nombre: "DELFI", minuto: 45 }];
    for (let i = 0; i < goles; i++) s._goles.push({ mio: true, nombre: "GUILLERMINA", numero: 7, minuto: 50 + i });
    s._masterPartido = {}; s._saveCarrera = { golesTuyosTemporada: 0, historial: [], temporada: { miClub: "TOAY", tabla: [{ equipo: "TOAY", g: 0 }] } };
    s.pantallaFinal(st);
    const t = s.menuLayer.list.filter(function (o) { return o.type === "Text"; }), ren = t.slice(2), que = "[7] a " + k + " con " + goles + " goles";
    assert(ren.length === 4 && /de la carrera/.test(ren[3].text), que + ", control: goles, goles, remates e hito");
    if (k !== "PC") assert(ren[0].getBounds().top >= t[1].getBounds().bottom - 4, que + ": los goles no pisan el marcador grande");
    for (let i = 1; i < ren.length; i++) assert(ren[i].getBounds().top >= ren[i - 1].getBounds().bottom - 4, "[7] SÍNTOMA: a " + k + " \"" + ren[i].text.slice(0, 30) + "\" pisa el renglón de arriba");
    assert(ren[3].getBounds().bottom <= (k === "PC" ? 465 : 457) && t[0].getBounds().top >= (goles > 2 ? 240 : 280), que + ": entre el dibujo y las salidas (" + Math.round(t[0].getBounds().top) + " a " + Math.round(ren[3].getBounds().bottom) + ")");
    assert(!s.panelMarca.visible, que + ": no queda el puntito del rótulo");
    if (k === "PC" && goles === 2) assert(ren.map(function (o) { return o.y; }).join() === "402,418,434,450" && t[0].y === 352, "[7] en la PC, los lugares de siempre");
  });
});

/* ---------- [8] abajo al medio: la pista del penal y lo que dice el dedo ---------- */
/* acá cuentan la caja y el trazo: son parte del alto */
function conCaja(s, genero) {
  const T = medido(s, genero);
  return function (x, y, t, st) {
    const o = T(x, y, t, st), pone = o.setText;
    o.setText = function (q) { pone(q); o.height += st.strokeThickness * o.renglones + 2 * ((st.padding || {}).y || 0); return o; };
    return o.setText(t);
  };
}
const BALANCE = JSON.parse(fs.readFileSync(path.join(RAIZ, "phaser/data/balance.json"), "utf8")), PISTAS = BALANCE.penal.pista.textos;
Object.keys(TELEFONOS).concat(["PC"]).forEach(function (k) {
  let tres = 0;
  ["jugador", "jugadora"].forEach(function (g) {
    Object.keys(TIPOS).forEach(function (tipo) {
      BALANCE.frente.gesto.palabras.forEach(function (palabra) {
        const E = partido(TELEFONOS[k] || PC), s = E.s;
        s.frenteElegir = function () { };
        const fr = { dedoTxt: conCaja(s, g)(520, 466, "", { fontFamily: E.W.PF.texto, fontSize: "16px", strokeThickness: 5, wordWrap: { width: 380 } }).setOrigin(0.5, 0) };
        s.frenteDedo(fr, { tipo: tipo, mira: { lado: -1 }, curvo: true, palabra: palabra });
        const b = fr.dedoTxt.getBounds();
        if (fr.dedoTxt.renglones > 2) tres++;
        assert(b.bottom <= 540 && b.top >= 420, "[8] SÍNTOMA: a " + k + " \"" + fr.dedoTxt.text.replace("\n", " ") + "\" se sale por abajo (" + Math.round(b.top) + " a " + Math.round(b.bottom) + ")");
        s.frenteDedo(fr, { tipo: "fuerte", mira: { lado: -1 }, palabra: "ALTA" });
        assert(fr.dedoTxt.y === 466, "[8] a " + k + ": con dos renglones vuelve a su lugar");
      });
    });
    Object.keys(PISTAS).forEach(function (dir) {
      PISTAS[dir].forEach(function (texto) {
        const E = partido(TELEFONOS[k] || PC), s = E.s;
        s.add.text = conCaja(s, g);
        const chica = { fontFamily: E.W.PF.texto, fontSize: "13px", strokeThickness: 4 }, renglon = s.add.text(18, 22, "PENAL", chica);
        s._jg = { botones: [] };
        s.jugadonBoton = function (x, y, w, t) { s._jg.botones.push(s.add.text(x, y, t, chica)); return s.add.rectangle(x, y, w, 52); };
        s.frenteDibujar = s.pedirMusica = function () { }; s.cineContent = { add: function () { } };
        const fr = s._fr = { rotulo: renglon, leyenda: renglon, lectura: s.add.text(420, 54, "", chica), botones: [], barra: { x: 731, y: 452, w: 214 } };
        s.penalArqueroUI(fr, { cpu: { pista: { dir: dir, texto: texto }, mira: {}, calidad: 1 } });
        const b = fr.dedoTxt.getBounds();
        if (fr.dedoTxt.renglones > 2) tres++;
        assert(b.bottom <= 540 && b.top >= 420, "[8] SÍNTOMA: a " + k + " la pista \"" + texto + "\" se sale por abajo (" + Math.round(b.top) + " a " + Math.round(b.bottom) + ")");
        if (k === "PC") assert(fr.dedoTxt.y === 452, "[8] en la PC, el lugar de siempre");
      });
    });
  });
  assert(k === "PC" ? !tres : tres >= 2, "[8] a " + k + ", control: hay pistas de tres renglones solo en el teléfono (" + tres + ")");
});

/* ---------- [9] el lienzo, en el medio de la pantalla ---------- */
const HTML = fs.readFileSync(path.join(RAIZ, "phaser/index.html"), "utf8");
const CAJA = /#game\{([^}]*)\}/.exec(HTML)[1], ESCALA = /scale: \{ mode: Phaser\.Scale\.FIT([^}]*)\}/.exec(HTML)[1];
const CENTRA = (/autoCenter: Phaser\.Scale\.(\w+)/.exec(ESCALA) || [])[1];
/* Phaser pone la mitad de lo libre como margen; el flex reparte lo que queda */
function arranca(libre, css, codigo) { const margen = codigo ? Math.floor(libre / 2) : 0; return margen + (css ? (libre - margen) / 2 : 0); }
assert(arranca(151, true, true) === 113, "[9] control: con los dos centrados da los 113 px medidos en la pantalla");
[[844, 390], [740, 360], [1024, 768]].forEach(function (v) {
  const f = Math.min(v[0] / 960, v[1] / 540), x = v[0] - 960 * f, y = v[1] - 540 * f;
  [["x", x, /justify-content:center/, /^CENTER_(BOTH|HORIZONTALLY)$/], ["y", y, /align-items:center/, /^CENTER_(BOTH|VERTICALLY)$/]].forEach(function (e) {
    const d = arranca(e[1], /display:flex/.test(CAJA) && e[2].test(CAJA), e[3].test(CENTRA || ""));
    assert(Math.abs(d - e[1] / 2) <= 1, "[9] SÍNTOMA: a " + v.join("x") + " el lienzo arranca en " + e[0] + "=" + Math.round(d) + " y el medio es " + Math.round(e[1] / 2));
  });
});

/* ---------- [10] las placas con el nombre, en el pase y en "te rematan" ---------- */
const PLANTEL = JSON.parse(fs.readFileSync(path.join(RAIZ, "data/roster_pampeano.json"), "utf8")).jugadores;
Object.keys(TELEFONOS).concat(["PC"]).forEach(function (k) {
  const E = require("./_partido_de_mentira.js").escena({ mixins: ["phaser/scenes/escenas_v9.js"], tactil: k !== "PC" }), s = E.s, T = medido(s);
  E.W.PF.display = "'Archivo Black'"; s.game.scale = escalaDe(TELEFONOS[k] || PC);
  s.add.text = function (x, y, t, st) { const o = T(x, y, t, st); o.displayWidth = o.width + st.padding.left + st.padding.right; o.displayHeight = o.height + st.padding.top + st.padding.bottom; return o; };
  /* la cámara se acerca un poco mientras dura el plano: cuenta el lugar final */
  const cam = function (x) { return 480 + (x - 480) * (1 + E.BAL.cine.camara_viva.acercar_figuras); };
  let marca = null, juntas = 0;
  s.cineContent = s.add.container(); s.marcaDeBando = function (g, x, y) { marca = { x: x, y: y }; return g; };
  ["nombre", "nombre_jugadora"].forEach(function (campo) {
    const noms = PLANTEL.map(function (j) { return j[campo]; }).sort(function (a, b) { return b.length - a.length; });
    noms.forEach(function (n) {
      [[180, false], [180, true], [806, false], [806, true], [810, false], [810, true]].forEach(function (q) {
        const t = s.placaDePlano(q[0], 443, { nombre: n }, q[1]), a = t.x - t.displayWidth / 2, b = t.x + t.displayWidth / 2;
        assert(cam(a) >= 0 && cam(b) <= 960, "[10] SÍNTOMA: a " + k + " \"" + t.text + "\" en x=" + q[0] + " se corta contra el borde (" + Math.round(a) + " a " + Math.round(b) + ")");
        assert(marca.x === a + 16 && marca.y === t.y, "[10] la forma del bando va adentro de la placa");
        if (k === "PC") assert(t.x === q[0] || cam(q[0] + t.displayWidth / 2 + 2) > 960, "[10] en la PC, \"" + t.text + "\" entra y queda en el lugar de siempre");
      });
    });
    noms.slice(0, 10).concat(noms.slice(-10)).forEach(function (rival, i, lista) {
      lista.forEach(function (mia) {
        const r = s.placaDePlano(300, 178, { nombre: rival }, true), t = s.placaDePlano(560, 181, { nombre: mia }, false, r);
        const seTocan = Math.abs(t.x - r.x) < (t.displayWidth + r.displayWidth) / 2;
        if (seTocan) juntas++;
        assert(!seTocan || Math.abs(t.y - r.y) >= (t.displayHeight + r.displayHeight) / 2, "[10] SÍNTOMA: a " + k + " \"" + t.text + "\" pisa a \"" + r.text + "\"");
        assert(seTocan || t.y === 181, "[10] si no se tocan, a la misma altura");
      });
    });
  });
  assert(k === "PC" ? !juntas : juntas > 20, "[10] a " + k + ", control: hay pares que se pisarían solo en el teléfono (" + juntas + ")");
  /* en el acercamiento quedan todas de su tamaño (encuadre recorre placasCine), y
     cuando cae el título se apagan las de su franja: el nombre y la forma */
  const mudo = new Proxy(function () { }, { get: function () { return function () { return mudo; }; } });
  s.placasCine = null; s.cineBig = s.cineSub = mudo;
  s.placaDePlano(180, 443, { nombre: "Delfi" }, false); s.placaDePlano(806, 155, { nombre: "Delfi" }, false);
  s.punch("¡LA CORTÓ!", "", 0xffffff);
  assert((s.placasCine || []).map(function (o) { return o.visible; }).join() === "false,false,true,true", "[10] SÍNTOMA: el nombre de arriba se agranda y se corta en el acercamiento, o se apaga con el título");
});

console.log((mal ? "✗" : "✓") + " telefono_partido: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
