/* ============================================================================
   PAMPA STAR · LOS PEINADOS DE LOS MODELOS SON LOS DE LOS RETRATOS
   (assets/modelos/*.glb, herramientas/blender/personajes.py, scenes/modelos3d.js)

   25/dic: la melena, el flequillo y la clásica se veían como una gorra de baño
   y no se parecían al retrato de esa misma persona (Rodri: "prohibido dejarlo
   incoherente"). Se rehicieron en Blender. La tela de cada modelo es una sola:
   si la lista de casillas de color del script y la del juego no van en el mismo
   orden, el pelo sale del color de otra cosa.

   Corré:  node phaser/test/peinados3d.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8"); }

var JS = leer("phaser/scenes/modelos3d.js"), PY = leer("herramientas/blender/personajes.py");
function lista(texto, nombre) {
  var m = new RegExp("\\b" + nombre + "\\s*=\\s*\\[([^\\]]*)\\]").exec(texto);
  return m ? m[1].match(/[a-z_]+/g) : [];
}
var CASILLAS = lista(JS, "CASILLAS"), deBlender = lista(PY, "CASILLAS");
assert(CASILLAS.length > 0 && CASILLAS.join() === deBlender.join(), "las casillas de color van en el mismo orden en el juego (" + CASILLAS + ") y en Blender (" + deBlender + ")");
assert(CASILLAS.indexOf("vincha") >= 0, "la vincha tiene su casilla");

var cortes = {};
(/CORTE_DE\s*=\s*\{([^}]*)\}/.exec(JS) || ["", ""])[1].replace(/([a-z]+):\s*"([a-z]+)"/g, function (t, cara, corte) { cortes[cara] = corte; });
var CARAS = JSON.parse(leer("data/caras_manifest.json")).caras;
CARAS.forEach(function (c) { assert(!!cortes[c.id], "la cara " + c.id + " no tiene corte de pelo en el modelo"); });
assert(cortes.colorado !== cortes.clasico, "el colorado va corto y parado: no comparte peinado con el clásico");

/* un GLB: la cabecera, el JSON y los datos */
function glb(f) {
  var b = fs.readFileSync(path.join(RAIZ, f)), n = b.readUInt32LE(12), J = JSON.parse(b.toString("utf8", 20, 20 + n));
  return { J: J, bin: b.subarray(20 + n + 8) };
}
function lee(G, i) {
  var a = G.J.accessors[i], v = G.J.bufferViews[a.bufferView], n = { VEC2: 2, VEC3: 3 }[a.type], de = (v.byteOffset || 0) + (a.byteOffset || 0), paso = v.byteStride || n * 4, r = [];
  for (var k = 0; k < a.count; k++) { var q = []; for (var c = 0; c < n; c++) q.push(G.bin.readFloatLE(de + k * paso + c * 4)); r.push(q); }
  return r;
}
["jugador", "jugadora", "arquero", "arquera"].forEach(function (quien) {
  var G = glb("assets/modelos/" + quien + ".glb"), mallas = {};
  G.J.nodes.forEach(function (n) { if (n.mesh != null && /^pelo_/.test(n.name)) mallas[n.name.slice(5)] = G.J.meshes[n.mesh]; });
  Object.keys(cortes).forEach(function (cara) { assert(!!mallas[cortes[cara]], quien + ": falta el peinado pelo_" + cortes[cara] + " (cara " + cara + ")"); });
  Object.keys(mallas).forEach(function (corte) {
    var usa = {};
    mallas[corte].primitives.forEach(function (p) {
      lee(G, p.attributes.TEXCOORD_0).forEach(function (uv) {
        var x = uv[0] * 256, y = uv[1] * 256;
        usa[y < 128 ? "fuera" : CASILLAS[Math.floor((y - 128) / 32) * 8 + Math.floor(x / 32)] || "fuera"] = true;
      });
    });
    var debe = corte === "melena" ? "pelo,vincha" : "pelo";
    assert(Object.keys(usa).sort().join() === debe, quien + ": pelo_" + corte + " pinta con " + Object.keys(usa).sort() + " y tiene que ser " + debe);
  });
  assert(!mallas.melena || !mallas.puas || JSON.stringify(mallas.melena) !== JSON.stringify(mallas.puas), quien + ": cada peinado es su propia malla");
});

console.log((mal ? "✗" : "✓") + " peinados3d: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
