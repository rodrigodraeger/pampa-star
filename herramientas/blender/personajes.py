"""PAMPA STAR · los personajes de la cancha 3D, armados por código en Blender.

    blender --background --python herramientas/blender/personajes.py

Escribe en assets/modelos/ cuatro GLB: jugador, jugadora, arquero y arquera.
Cada uno trae el cuerpo (una malla con esqueleto), los pelos del manifiesto de
caras (mallas sueltas colgadas del hueso de la cabeza: el juego muestra una) y
cuatro animaciones: quieto, correr, patear y festejar.

Las proporciones son las del muñeco por código (phaser/scenes/muneco3d.js):
cabeza grande, de dibujo. El color no viaja en el archivo: toda la malla usa
un solo lienzo de 256x256 que el juego pinta por jugador (phaser/scenes/
modelos3d.js). Arriba va la tela del torso (el frente en u = 0,75 y la espalda
en u = 0,25); abajo, una fila de casillas de color liso y la cara.

Las medidas se escriben en los ejes de three (x derecha, y arriba, z frente) y
se pasan a los de Blender al crear la malla.
"""
import math
import os

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

SALIDA = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "modelos"))
CPS = 30
A_BLENDER = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))

# las casillas de color liso: fila de 32 px debajo de la tela, en un lienzo de 256
CASILLAS = ["piel", "pelo", "manga", "brazo", "antebrazo", "mano", "pantalon", "medias", "botines", "vincha"]
CARA = (0.5, 0.625, 0.375, 0.375)   # u, v, ancho, alto de la cara en el lienzo (v desde arriba)


def uv_casilla(nombre):
    i = CASILLAS.index(nombre)
    return ((i % 8) * 32 + 16) / 256.0, (128 + (i // 8) * 32 + 16) / 256.0


class Malla:
    """Junta piezas de revolución en una sola malla, cada una pegada a un hueso."""

    def __init__(self):
        self.verts, self.caras, self.uvs, self.huesos = [], [], [], []

    def torno(self, perfil, seg, pos, hueso, uv, escala=(1, 1, 1), giro=None, doblar=None):
        """perfil: [(radio, alto)] de abajo hacia arriba; radio 0 en una punta la cierra."""
        base = len(self.verts)
        anillos = []
        alto0, alto1 = perfil[0][1], perfil[-1][1]
        for r, y in perfil:
            n = 1 if r == 0 else seg
            fila = []
            for j in range(n):
                a = 2 * math.pi * j / seg
                v = Vector((r * math.cos(a) * escala[0], y * escala[1], r * math.sin(a) * escala[2]))
                if doblar:
                    v = doblar(v)
                if giro is not None:
                    v = giro @ v
                fila.append(len(self.verts))
                self.verts.append(v + Vector(pos))
                self.huesos.append(hueso)
            anillos.append(fila)
        for i in range(len(perfil) - 1):
            a, b = anillos[i], anillos[i + 1]
            t0 = (perfil[i][1] - alto0) / (alto1 - alto0)
            t1 = (perfil[i + 1][1] - alto0) / (alto1 - alto0)
            for j in range(seg):
                k = (j + 1) % seg
                u0, u1 = 1 - j / seg, 1 - (j + 1) / seg
                if len(a) == 1 and len(b) == 1:
                    continue
                if len(a) == 1:
                    cara, cuv = [a[0], b[j], b[k]], [((u0 + u1) / 2, t0), (u0, t1), (u1, t1)]
                elif len(b) == 1:
                    cara, cuv = [a[j], b[0], a[k]], [(u0, t0), ((u0 + u1) / 2, t1), (u1, t0)]
                else:
                    cara, cuv = [a[j], b[j], b[k], a[k]], [(u0, t0), (u0, t1), (u1, t1), (u1, t0)]
                self.caras.append(cara)
                self.uvs.append(self._uv(uv, cuv, cara))
        return base

    def _uv(self, uv, cuv, cara):
        if uv == "tela":
            return [(u, (1 - t) * 0.5) for u, t in cuv]
        if uv == "cara":
            c = sum((self.verts[i] for i in cara), Vector()) / len(cara)
            if c.z > CABEZA.z + 0.02:
                return [(CARA[0] + ((self.verts[i].x / RADIO) * 0.5 + 0.5) * CARA[2],
                         CARA[1] + (0.5 - ((self.verts[i].y - CABEZA.y) / RADIO) * 0.5) * CARA[3]) for i in cara]
            uv = "piel"
        return [uv_casilla(uv)] * len(cara)

    def bola(self, r, pos, hueso, uv, escala=(1, 1, 1), seg=8, anillos=5, giro=None):
        perfil = [(r * math.sin(math.pi * i / anillos), -r * math.cos(math.pi * i / anillos)) for i in range(anillos + 1)]
        perfil[0], perfil[-1] = (0, -r), (0, r)
        return self.torno(perfil, seg, pos, hueso, uv, escala, giro)

    def tubo(self, r_arriba, r_abajo, y_arriba, y_abajo, pos, hueso, uv, seg=8, escala=(1, 1, 1)):
        """un tubo con las puntas redondeadas: se encastra con la pieza de al lado"""
        q = min(r_arriba, r_abajo) * 0.5
        perfil = [(0, y_abajo - q), (r_abajo * 0.8, y_abajo - q * 0.5), (r_abajo, y_abajo),
                  (r_arriba, y_arriba), (r_arriba * 0.8, y_arriba + q * 0.5), (0, y_arriba + q)]
        return self.torno(perfil, seg, pos, hueso, uv, escala)

    def tira(self, ruta, anchos, grueso, hueso, uv):
        """un mechón chato que sigue `ruta` (puntos) y mira para afuera del cráneo; ancho 0 lo cierra en punta"""
        anillos = []
        for i, p in enumerate(ruta):
            t = (ruta[min(i + 1, len(ruta) - 1)] - ruta[max(i - 1, 0)]).normalized()
            afuera = p - CABEZA
            afuera = (afuera - t * afuera.dot(t)).normalized()
            lado = t.cross(afuera) * anchos[i]
            puntos = [p] if anchos[i] == 0 else [p - lado, p + afuera * grueso, p + lado, p - afuera * grueso * 0.6]
            anillos.append(list(range(len(self.verts), len(self.verts) + len(puntos))))
            self.verts += puntos
            self.huesos += [hueso] * len(puntos)
        caras = [anillos[0]]
        for a, b in zip(anillos, anillos[1:]):
            for j in range(4):
                k = (j + 1) % 4
                caras.append([a[j], b[j], b[k], a[k]] if len(b) > 1 else [a[j], b[0], a[k]])
        for c in caras:
            self.caras.append(c)
            self.uvs.append([uv_casilla(uv)] * len(c))

    def objeto(self, nombre):
        me = bpy.data.meshes.new(nombre)
        me.from_pydata([tuple(A_BLENDER @ v) for v in self.verts], [], self.caras)
        capa = me.uv_layers.new(name="UVMap")
        n = 0
        for c, cuv in zip(self.caras, self.uvs):
            for q in range(len(c)):
                capa.data[n].uv = (cuv[q][0], 1 - cuv[q][1])
                n += 1
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        ob = bpy.data.objects.new(nombre, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


RADIO = 0.3
CABEZA = Vector((0, 1.76, 0))

# dónde gira cada hueso (ejes de three) y de quién cuelga
def huesos_de(hombro):
    return [
        ("cadera", None, (0, 0.84, 0)),
        ("torso", "cadera", (0, 0.90, 0)),
        ("cabeza", "torso", (0, 1.50, 0)),
        ("hombroI", "torso", (-hombro, 1.36, 0)), ("codoI", "hombroI", (-hombro, 1.07, 0)),
        ("hombroD", "torso", (hombro, 1.36, 0)), ("codoD", "hombroD", (hombro, 1.07, 0)),
        ("piernaI", "cadera", (-0.115, 0.72, 0)), ("rodillaI", "piernaI", (-0.115, 0.36, 0)),
        ("piernaD", "cadera", (0.115, 0.72, 0)), ("rodillaD", "piernaD", (0.115, 0.36, 0)),
    ]


def cuerpo(mujer, guantes):
    m = Malla()
    hombro = 0.28 if mujer else 0.32
    brazo = 0.9 if mujer else 1.0
    # la cadera y el pantalón
    m.torno([(0, -0.2), (0.17, -0.17), (0.25 if mujer else 0.24, -0.07), (0.2 if mujer else 0.21, 0.07), (0, 0.09)],
            10, (0, 0.84, 0), "cadera", "pantalon", (1, 1, 0.8))
    # el torso: la única pieza con dibujo (rayas y número)
    if mujer:
        perfil = [(0, -0.03), (0.185, 0.0), (0.16, 0.14), (0.205, 0.3), (0.225, 0.42), (0.18, 0.5), (0.085, 0.535), (0, 0.54)]
    else:
        perfil = [(0, -0.03), (0.2, 0.0), (0.205, 0.14), (0.245, 0.32), (0.26, 0.43), (0.2, 0.5), (0.09, 0.535), (0, 0.54)]
    m.torno(perfil, 12, (0, 0.90, 0), "torso", "tela", (1, 1, 0.78))
    m.tubo(0.075, 0.085, 0.14, 0.0, (0, 1.42, 0), "torso", "piel", 7)
    # la cabeza, grande, con las orejas
    m.bola(RADIO, tuple(CABEZA), "cabeza", "cara", (1, 1.04, 0.98), 14, 9)
    for s in (-1, 1):
        m.bola(0.07, (s * RADIO * 0.98, CABEZA.y - 0.03, 0), "cabeza", "piel", (0.6, 1, 0.8), 6, 4)
    for s, L in ((-1, "I"), (1, "D")):
        x = s * hombro
        m.tubo(0.1 * brazo, 0.09 * brazo, 0.03, -0.17, (x, 1.36, 0), "hombro" + L, "manga")
        m.tubo(0.07 * brazo, 0.066 * brazo, -0.15, -0.3, (x, 1.36, 0), "hombro" + L, "brazo", 7)
        m.tubo(0.066 * brazo, 0.055 * brazo, 0.0, -0.25, (x, 1.07, 0), "codo" + L, "antebrazo", 7)
        if guantes:
            # el guante: puño ancho y la mano grande y chata
            m.tubo(0.075, 0.07, -0.19, -0.25, (x, 1.07, 0), "codo" + L, "mano", 7)
            m.bola(0.12, (x, 1.07 - 0.34, 0.01), "codo" + L, "mano", (0.55, 1.05, 0.95), 7, 4)
        else:
            m.bola(0.075, (x, 1.07 - 0.29, 0), "codo" + L, "mano", (0.85, 1, 1), 6, 4)
        x = s * 0.115
        m.tubo(0.125, 0.115, 0.02, -0.17, (x, 0.72, 0), "pierna" + L, "pantalon")
        m.tubo(0.1, 0.085, -0.12, -0.37, (x, 0.72, 0), "pierna" + L, "piel")
        m.tubo(0.085, 0.082, 0.0, -0.08, (x, 0.36, 0), "rodilla" + L, "piel")
        m.tubo(0.088, 0.072, -0.07, -0.3, (x, 0.36, 0), "rodilla" + L, "medias")
        m.bola(1, (x, 0.36 - 0.31, 0.055), "rodilla" + L, "botines", (0.075, 0.06, 0.15), 7, 4)
    return m, hombro


# ── EL PELO: cada corte es el del retrato dibujado (assets/poses/caras) ──
def mechon(m, direc, largo, ancho, dobla=(0, 0, 0), centro=None, chato=1.0):
    """un mechón suelto en punta que sale del cráneo"""
    v = Vector(direc).normalized()
    giro = Vector((0, 1, 0)).rotation_difference(v).to_matrix()
    d = Vector(dobla)

    def doblar(p):
        k = (p.y / largo) ** 2 if p.y > 0 else 0
        return p + d * (k * largo)

    perfil = [(0, -ancho * 0.3), (ancho, 0), (ancho * 0.72, largo * 0.4), (ancho * 0.36, largo * 0.75), (0, largo)]
    pos = (centro if centro is not None else CABEZA + v * RADIO * 0.78)
    m.torno(perfil, 5, tuple(pos), "cabeza", "pelo", (chato, 1, 1), giro, doblar)


def casco(m, hasta, atras, grueso=1.07):
    """la tapa de pelo pegada al cráneo: de la coronilla hasta el ángulo `hasta`, volcada hacia atrás"""
    r = RADIO * grueso
    n = 5
    perfil = [(r * math.sin(hasta * (n - i) / n) if i < n else 0, r * math.cos(hasta * (n - i) / n)) for i in range(n + 1)]
    perfil.insert(0, (0, perfil[0][1] - 0.01))
    giro = Euler((atras, 0, 0)).to_matrix()
    m.torno(perfil, 12, (CABEZA.x, CABEZA.y + 0.012, CABEZA.z - 0.012), "cabeza", "pelo", (1, 1.04, 1), giro)


def en_cabeza(az, th, r):
    """un punto a `r` radios del centro. En grados: az, desde el frente hacia la derecha; th, desde la coronilla"""
    a, t = math.radians(az), math.radians(th)
    return CABEZA + Vector((math.sin(t) * math.sin(a), math.cos(t) * 1.04, math.sin(t) * math.cos(a) * 0.98)) * RADIO * r


def peinado(m, az0, th0, az1, th1, ancho=0.085, vuelo=0.16):
    """un mechón peinado sobre el cráneo, de (az0, th0) a la punta en (az1, th1); vuelo: cuánto se despega"""
    ruta, anchos = [], []
    for i in range(6):
        s = i / 5
        ruta.append(en_cabeza(az0 + (az1 - az0) * s ** 1.5, th0 + (th1 - th0) * s, 1.07 + vuelo * math.sin(math.pi * s * 0.85)))
        anchos.append(ancho * min(1, 0.6 + s) * (1 - s * s))
    m.tira(ruta, anchos, 0.04, "cabeza", "pelo")


def colgado(m, az, largo, ancho, abre):
    """un mechón que sale de abajo de la vincha y cuelga `largo`, con la punta corrida `abre` para afuera"""
    arriba, medio = en_cabeza(az, 70, 1.1), en_cabeza(az, 92, 1.17)
    afuera = Vector((math.sin(math.radians(az)), 0, math.cos(math.radians(az)))) * abre
    baja = Vector((0, -largo, 0))
    m.tira([arriba, medio, medio + baja * 0.55 + afuera * 0.4, medio + baja + afuera], [ancho, ancho, ancho * 0.8, 0], 0.045, "cabeza", "pelo")


def cola(m, en_puntas):
    """la cola de caballo: el pelo tirante hacia el nudo, arriba y atrás, y la cola que cae a un costado para que se vea de frente"""
    nudo = CABEZA + Vector((-0.1, 0.2, -0.26))
    for s in (-1, 1):
        for desde in ((60, 82), (80, 100), (112, 116), (148, 120)):
            a, b = en_cabeza(s * desde[0], desde[1], 1.06), nudo
            medios = [CABEZA + (a.lerp(b, q) - CABEZA).normalized() * RADIO * 1.14 for q in (0.3, 0.6)]
            m.tira([a] + medios + [b], [0.05, 0.075, 0.07, 0.04], 0.035, "cabeza", "pelo")
    m.bola(0.085, tuple(nudo), "cabeza", "pelo", (1, 1, 1), 6, 4)
    if en_puntas:
        # la colorada: abierta en abanico, cada mechón con su punta
        for x, y, z in ((-0.36, 0.0, -0.06), (-0.37, -0.17, -0.02), (-0.31, -0.33, -0.04), (-0.21, -0.44, -0.08), (-0.1, -0.46, -0.14)):
            fin = Vector((x, y, z))
            ruta = [nudo, nudo + Vector((x * 0.3, 0.07, -0.09)), nudo + Vector((x * 0.62, y * 0.3 + 0.05, z * 0.6 - 0.07)), nudo + Vector((x * 0.85, y * 0.68 + 0.01, z * 0.8 - 0.03)), nudo + fin]
            m.tira(ruta, [0.05, 0.08, 0.085, 0.055, 0], 0.05, "cabeza", "pelo")
        return
    for ruta in (((-0.08, 0.07, -0.08), (-0.17, 0.0, -0.09), (-0.22, -0.16, -0.06), (-0.21, -0.36, -0.02), (-0.16, -0.54, 0.02)),
                 ((-0.03, 0.06, -0.12), (-0.09, -0.02, -0.17), (-0.13, -0.18, -0.16), (-0.12, -0.38, -0.11), (-0.06, -0.56, -0.07))):
        m.tira([nudo] + [nudo + Vector(q) for q in ruta], [0.06, 0.09, 0.1, 0.095, 0.07, 0], 0.07, "cabeza", "pelo")


PUAS = [
    ((0, 1, 0.1), 0.3, 0.13, (0.25, 0, 0)), ((-0.5, 1, 0), 0.28, 0.13, (-0.3, 0, 0)), ((0.5, 1, 0.05), 0.28, 0.13, (0.3, 0, 0)),
    ((-0.95, 0.75, -0.1), 0.26, 0.12, (-0.1, 0.3, 0)), ((0.95, 0.75, -0.1), 0.26, 0.12, (0.1, 0.3, 0)),
    ((-1, 0.25, -0.35), 0.22, 0.11, (0, 0.35, 0)), ((1, 0.25, -0.35), 0.22, 0.11, (0, 0.35, 0)),
    ((0, 0.9, -0.7), 0.28, 0.14, (0, 0.3, 0)), ((-0.6, 0.6, -0.9), 0.26, 0.13, (0, 0.3, 0)), ((0.6, 0.6, -0.9), 0.26, 0.13, (0, 0.3, 0)),
    ((0, 0.2, -1), 0.22, 0.13, (0, 0.4, 0)), ((-0.7, 0, -0.9), 0.2, 0.12, (0, 0.4, 0)), ((0.7, 0, -0.9), 0.2, 0.12, (0, 0.4, 0)),
]


def pelo(corte, mujer):
    m = Malla()
    lados = (-1, 1)
    if corte == "rapado":
        casco(m, 1.3, -0.3, 1.025)
    elif corte == "corto" and not mujer:
        # el clásico: la raya al costado y el flequillo en puntas
        casco(m, 1.48, -0.55, 1.05)
        for az0, az1, th1 in ((-44, -66, 98), (-36, -46, 82), (-30, -26, 88), (-24, -4, 77), (-14, 18, 86), (4, 40, 78), (24, 62, 96)):
            peinado(m, az0, 16, az1, th1, 0.09, 0.2)
        for d, dobla in (((0.35, 1, -0.45), (0.5, 0, 0)), ((-0.3, 0.9, -0.75), (-0.4, 0.1, 0)), ((0.1, 0.7, -1), (0.2, 0.2, 0))):
            mechon(m, d, 0.19, 0.11, dobla)
        for s in lados:
            for az0, az1, th1 in ((70, 80, 106), (92, 106, 102), (118, 132, 120), (146, 156, 126)):
                peinado(m, s * az0, 18, s * az1, th1, 0.09, 0.12)
        peinado(m, 180, 18, 180, 128, 0.1, 0.12)
    elif corte == "puas" and not mujer:
        # el colorado: corto y parado
        casco(m, 1.48, -0.5, 1.05)
        for q in PUAS:
            mechon(m, *q)
        for az, th in ((-52, 84), (-30, 74), (-8, 70), (14, 73), (36, 77), (56, 86)):
            peinado(m, az * 0.7, 22, az, th, 0.075, 0.2)
        for s in lados:
            peinado(m, s * 72, 25, s * 80, 104, 0.07, 0.1)
    elif corte in ("corto", "puas"):
        # la clásica y la colorada: el flequillo abierto, dos mechones a los costados y la cola
        casco(m, 1.5, -0.5, 1.05)
        for az0, az1, th1 in ((-8, -60, 98), (-6, -40, 82), (-3, -20, 74), (4, 0, 70), (6, 20, 74), (8, 40, 82), (10, 60, 98)):
            peinado(m, az0, 18, az1, th1, 0.08, 0.2 if corte == "puas" else 0.14)
        for s in lados:
            peinado(m, s * 40, 25, s * 72, 128, 0.055, 0.14)
        cola(m, corte == "puas")
    elif corte == "flequillo":
        # las puntas llegan a los ojos y el pelo tapa las orejas
        casco(m, 1.6, -0.45, 1.05)
        baja = -8 if mujer else 0
        for az0, az1, th1 in ((-34, -62, 112), (-26, -40, 93), (-16, -20, 86), (-6, 2, 95), (6, 20, 86), (18, 40, 94), (32, 62, 112)):
            peinado(m, az0, 14, az1, th1 + baja, 0.085, 0.2)
        for s in lados:
            peinado(m, s * 66, 18, s * 84, 122, 0.085, 0.24)
            if not mujer:
                for az0, az1 in ((92, 108), (118, 132), (146, 156)):
                    peinado(m, s * az0, 18, s * az1, 132, 0.095, 0.2)
        if mujer:
            cola(m, False)
        else:
            peinado(m, 180, 18, 180, 136, 0.1, 0.2)
    elif corte == "rulos":
        casco(m, 1.5, -0.4)
        for i in range(24):
            a = i * 2.399
            hh = 0.12 + (i / 24) * 1.45
            rr = RADIO * 1.08
            z = math.sin(a) * math.sin(hh) * rr - 0.04
            y = math.cos(hh) * rr + 0.02
            if z > RADIO * 0.55 and y < RADIO * 0.55:
                continue
            m.bola(0.105 + (i % 3) * 0.012, (math.cos(a) * math.sin(hh) * rr, CABEZA.y + y, z), "cabeza", "pelo", (1, 1, 1), 5, 3)
        if mujer:
            # la cola de rulos, atrás y a un costado
            for x, y, z, r in ((-0.2, 0.2, -0.32, 0.12), (-0.34, 0.12, -0.3, 0.125), (-0.41, -0.02, -0.27, 0.12), (-0.27, -0.02, -0.38, 0.12), (-0.36, -0.16, -0.27, 0.11), (-0.29, -0.28, -0.27, 0.09)):
                m.bola(r, (x, CABEZA.y + y, z), "cabeza", "pelo", (1, 1, 1), 5, 3)
    elif corte == "melena":
        # la vincha blanca por encima de todo; abajo de ella, el flequillo y el pelo hasta los hombros
        casco(m, 1.25, 0, 1.08)
        rv = RADIO * 1.2
        m.torno([(0, -0.04), (rv, -0.04), (rv * 0.96, 0.04), (0, 0.04)], 16, (0, CABEZA.y + 0.14, 0), "cabeza", "vincha", (1, 1, 0.98), Euler((0.12, 0, 0)).to_matrix())
        for i in range(14):
            peinado(m, i * 25.7, 8, i * 25.7 + 9, 78, 0.09, 0.12)
        for az, th in ((-50, 99), (-29, 88), (-10, 94), (12, 87), (31, 93), (51, 100)):
            peinado(m, az, 75, az * 1.08, th, 0.06, 0.07)
        # el largo de atrás frena arriba del número de la espalda
        largos = (0.53, 0.56, 0.48, 0.42, 0.44) if mujer else (0.2, 0.26, 0.27, 0.29, 0.31)
        for az, largo, ancho in zip((64, 88, 113, 140, 166), largos, (0.06, 0.08, 0.09, 0.095, 0.095)):
            for s in lados:
                colgado(m, s * az, largo, ancho, 0.01 if mujer else 0.07)
    elif corte == "mohicano":
        # la franja sola, de la frente a la nuca: los costados van rapados
        for i in range(11):
            a = -0.85 + i * 0.28
            mechon(m, (0, math.cos(a), -math.sin(a)), 0.25 - abs(i - 4) * 0.012, 0.115, (0, 0, -0.2), None, 0.62)
    return m


CORTES = ["corto", "puas", "rulos", "melena", "rapado", "flequillo", "mohicano"]


# ── LAS ANIMACIONES: las poses de muneco3d.posar, cuadro por cuadro ──
def pose_base():
    p = {h: [0.0, 0.0, 0.0] for h in ("cadera", "torso", "cabeza", "hombroI", "hombroD", "codoI", "codoD", "piernaI", "piernaD", "rodillaI", "rodillaD")}
    p["hombroI"][2], p["hombroD"][2] = -0.12, 0.12
    p["codoI"][0] = p["codoD"][0] = -0.15
    p["sube"] = 0.0
    return p


def quieto(f, arco):
    p, a = pose_base(), 2 * math.pi * f
    z = math.sin(a * 2)
    if arco:
        # en guardia: rodillas flojas, el cuerpo adelante y las manos abiertas
        p["sube"] = -0.1 + z * 0.012
        p["torso"][0] = 0.32
        p["cabeza"][0] = -0.25
        for L, s in (("I", -1), ("D", 1)):
            p["pierna" + L] = [-0.55, 0, s * 0.3]
            p["rodilla" + L][0] = 0.85
            p["hombro" + L] = [-0.45 + z * 0.04, 0, s * 0.75]
            p["codo" + L][0] = -0.7
        p["cabeza"][1] = math.sin(a) * 0.3
    else:
        p["torso"][0] = z * 0.015
        p["hombroI"][0], p["hombroD"][0] = z * 0.05, -z * 0.05
        p["cabeza"][1] = math.sin(a) * 0.25
    return p


def correr(f, arco):
    p, a = pose_base(), 2 * math.pi * f
    s, c, amp = math.sin(a), math.cos(a), 0.95
    p["piernaI"][0], p["piernaD"][0] = s * amp, -s * amp
    p["rodillaI"][0], p["rodillaD"][0] = max(0, -c) * amp * 1.3, max(0, c) * amp * 1.3
    p["hombroI"][0], p["hombroD"][0] = -s * amp * 0.9, s * amp * 0.9
    p["codoI"][0] = p["codoD"][0] = -1.3
    p["sube"] = abs(c) * 0.07
    p["torso"][0], p["torso"][1] = 0.22, s * 0.12
    p["cabeza"][0] = -0.15
    return p


def patear(f, arco):
    p = pose_base()
    if f < 0.45:
        golpe = -0.9 * (f / 0.45)
    elif f < 0.6:
        golpe = -0.9 + 2.3 * ((f - 0.45) / 0.15)
    else:
        golpe = 1.4 * (1 - (f - 0.6) / 0.4)
    p["piernaD"][0] = -golpe
    p["rodillaD"][0] = 1.1 * (f / 0.5) if f < 0.5 else 0.1
    p["piernaI"][0] = 0.12
    p["torso"][0], p["torso"][1] = -golpe * 0.12, -golpe * 0.25
    p["hombroI"][0], p["hombroD"][0] = -golpe * 0.8, golpe * 0.5
    p["hombroI"][2] = -0.12 - 0.38 * math.sin(math.pi * f)
    return p


def festejar(f, arco):
    p, a = pose_base(), 2 * math.pi * f
    s = abs(math.sin(a))
    p["sube"] = s * 0.3
    p["hombroI"][2] = -2.6 + math.sin(a * 2) * 0.2
    p["hombroD"][2] = 2.6 - math.sin(a * 2) * 0.2
    p["rodillaI"][0] = p["rodillaD"][0] = s * 0.5
    p["piernaI"][0] = p["piernaD"][0] = -s * 0.25
    p["cabeza"][0] = -0.25
    return p


# nombre, función, segundos
ANIMACIONES = [("quieto", quieto, 4.0), ("correr", correr, 0.6), ("patear", patear, 1.2), ("festejar", festejar, 1.0)]


def animar(arm, arco):
    arm.animation_data_create()
    descanso = {b.name: b.bone.matrix_local.to_3x3() for b in arm.pose.bones}
    for b in arm.pose.bones:
        b.rotation_mode = "QUATERNION"
    for nombre, fn, seg in ANIMACIONES:
        acc = bpy.data.actions.new(nombre)
        arm.animation_data.action = acc
        cuadros = round(seg * CPS)
        antes = {}
        for f in range(cuadros + 1):
            p = fn(f / cuadros, arco)
            for b in arm.pose.bones:
                r = p[b.name]
                # el giro de three (XYZ) es el ZYX de Blender; se pasa a los ejes del hueso
                R = A_BLENDER @ Euler(r, "ZYX").to_matrix() @ A_BLENDER.transposed()
                B = descanso[b.name]
                q = (B.transposed() @ R @ B).to_quaternion()
                if b.name in antes and q.dot(antes[b.name]) < 0:
                    q.negate()
                antes[b.name] = q
                b.rotation_quaternion = q
                b.keyframe_insert("rotation_quaternion", frame=f)
                if b.name == "cadera":
                    b.location = B.transposed() @ (A_BLENDER @ Vector((0, p["sube"], 0)))
                    b.keyframe_insert("location", frame=f)
        pista = arm.animation_data.nla_tracks.new()
        pista.name = nombre
        pista.strips.new(nombre, 0, acc)
        arm.animation_data.action = None
        for b in arm.pose.bones:
            b.rotation_quaternion = (1, 0, 0, 0)
            b.location = (0, 0, 0)


def armar(nombre, mujer, guantes):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = CPS
    mat = bpy.data.materials.new("lienzo")
    m, hombro = cuerpo(mujer, guantes)
    ob = m.objeto("cuerpo")
    ob.data.materials.append(mat)

    datos = bpy.data.armatures.new("esqueleto")
    arm = bpy.data.objects.new("esqueleto", datos)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for h, padre, donde in huesos_de(hombro):
        e = datos.edit_bones.new(h)
        e.head = A_BLENDER @ Vector(donde)
        e.tail = e.head + Vector((0, 0, 0.1))
        if padre:
            e.parent = datos.edit_bones[padre]
    bpy.ops.object.mode_set(mode="OBJECT")

    for h, _, _ in huesos_de(hombro):
        ob.vertex_groups.new(name=h)
    for i, h in enumerate(m.huesos):
        ob.vertex_groups[h].add([i], 1.0, "REPLACE")
    ob.parent = arm
    ob.modifiers.new("esqueleto", "ARMATURE").object = arm

    # los pelos: mallas sin pesos, colgadas del hueso de la cabeza
    bpy.context.view_layer.update()
    for corte in CORTES:
        p = pelo(corte, mujer).objeto("pelo_" + corte)
        p.data.materials.append(mat)
        p.parent = arm
        p.parent_type = "BONE"
        p.parent_bone = "cabeza"
        p.matrix_parent_inverse = (arm.matrix_world @ Matrix.Translation(arm.pose.bones["cabeza"].tail)
                                   @ arm.pose.bones["cabeza"].matrix.to_3x3().to_4x4()).inverted()

    animar(arm, guantes)

    os.makedirs(SALIDA, exist_ok=True)
    ruta = os.path.join(SALIDA, nombre + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=ruta, export_format="GLB", export_yup=True, export_apply=False,
        export_texcoords=True, export_normals=True, export_tangents=False, export_materials="EXPORT",
        export_skins=True, export_animations=True, export_animation_mode="NLA_TRACKS",
        export_frame_range=False, export_force_sampling=True, export_optimize_animation_size=True,
        export_morph=False, export_cameras=False, export_lights=False,
    )
    print("PERSONAJE %s: %d vertices, %.1f KB" % (nombre, len(m.verts), os.path.getsize(ruta) / 1024))


for nombre, mujer, guantes in (("jugador", False, False), ("jugadora", True, False), ("arquero", False, True), ("arquera", True, True)):
    armar(nombre, mujer, guantes)
