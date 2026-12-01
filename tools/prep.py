"""Imagens do site do Leo Tattoo a partir de _ref/. Rodar da pasta Leo Tattoo."""
import json, os, subprocess, sys
import numpy as np, cv2
from PIL import Image
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REF = os.path.join(RAIZ, "_ref"); SITE = os.path.join(RAIZ, "site")
sys.path.insert(0, REF)
from obras import OBRAS
from sel import fpath
ESR = os.path.expanduser("~/Documents/L R G Z/Ferramentas/ferramentas/realesrgan")
TMP = os.path.join(REF, "tmp")

def out(p):
    p = os.path.join(SITE, p); os.makedirs(os.path.dirname(p), exist_ok=True); return p
def x4(src, nome):
    o = os.path.join(TMP, nome + "-x4.png")
    if not os.path.exists(o):
        i = os.path.join(TMP, nome + ".png"); src.convert("RGB").save(i)
        subprocess.run([os.path.join(ESR, "realesrgan-ncnn-vulkan.exe"), "-i", i, "-o", o, "-n", "realesrgan-x4plus", "-m", os.path.join(ESR, "models")], capture_output=True)
    return Image.open(o)
def corta(im, r, cx=.5, cy=.45):
    w, h = im.size
    if w / h > r:
        nw = round(h * r); x = int(min(max(cx * w - nw / 2, 0), w - nw)); return im.crop((x, 0, x + nw, h))
    nh = round(w / r); y = int(min(max(cy * h - nh / 2, 0), h - nh)); return im.crop((0, y, w, y + nh))
def salva(im, path, w, q=82):
    im = im.convert("RGB")
    if im.width != w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(path, "WEBP", quality=q, method=6); return im

CENTRO = {"h3_02": (.66, .45), "001": (.6, .5), "013": (.5, .5), "004": (.5, .5), "022": (.55, .5), "017": (.5, .5)}
dados = []
for k, f, t in OBRAS:
    im = corta(Image.open(fpath(k)).convert("RGB"), 4 / 5, *CENTRO.get(k, (.5, .45)))
    if im.width < 1100: im = x4(im, "p" + k)
    salva(im, out(f"img/p/{k}.webp"), 720, 80); salva(im, out(f"img/g/{k}.webp"), 1280, 84)
    dados.append({"c": k, "f": f, "t": t})
open(out("js/obras.js"), "w", encoding="utf8").write("window.OBRAS=" + json.dumps(dados, ensure_ascii=False) + ";\n")
print("obras", len(dados))

# hero: a peça inteira em alta (x4) para o zoom
im = Image.open(fpath("007")).convert("RGB")
im = corta(im, 4 / 5, .5, .42)
big = x4(im, "hero007")
big = big.crop((int(big.width * .1), int(big.height * .02), int(big.width * .9), int(big.height * .74)))
salva(big, out("img/hero.webp"), 2400, 88)
salva(big, out("img/hero-m.webp"), 1200, 84)

# desenho × pele (023): folha e pele lado a lado, cada metade 4:5
im = Image.open(fpath("023")).convert("RGB"); w, h = im.size
salva(corta(x4(im.crop((0, 0, int(w * .44), h)), "folha"), 4 / 5, .5, .5), out("img/folha.webp"), 900)
salva(corta(x4(im.crop((int(w * .40), 0, w, h)), "pele"), 4 / 5, .5, .5), out("img/pele.webp"), 900)

# na cadeira: fotos reais dele tatuando
for n, src, cx, cy in (("c1", fpath("h1_01"), .5, .45), ("c2", fpath("005"), .5, .42), ("c3", fpath("012"), .55, .4)):
    im = Image.open(src).convert("RGB")
    if n == "c1": im = im.crop((0, int(im.height * .1), im.width, int(im.height * .92)))
    im = corta(im, 4 / 5, cx, cy)
    if im.width < 1100: im = x4(im, n)
    salva(im, out(f"img/{n}.webp"), 900, 82)

# adornos: traço fineline dele em gelo, alfa = tinta, máscara por polígono
def traco(src, poly, nome, cor=(231, 237, 242)):
    im = cv2.imread(src); H, W = im.shape[:2]
    p = os.path.join(TMP, nome + "-src.png"); cv2.imwrite(p, im)
    big = np.asarray(x4(Image.open(p), nome + "-src").convert("L")).astype(np.float32) / 255
    s = big.shape[1] / W
    blur = cv2.GaussianBlur(big, (0, 0), 45)
    ink = np.clip((0.90 - big / np.maximum(blur, 1e-3)) / 0.32, 0, 1)
    m = np.zeros(big.shape, np.uint8)
    cv2.fillPoly(m, [np.array([(x * W * s, y * H * s) for x, y in poly], np.int32)], 1)
    m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 6)
    ink = ink * m
    b = (ink > .25).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(b)
    keep = np.zeros_like(b)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= 500: keep[lab == i] = 1
    keep = cv2.dilate(keep, np.ones((5, 5), np.uint8))
    ink = cv2.GaussianBlur(ink * keep, (0, 0), 1.2)
    ys, xs = np.nonzero(ink > .05)
    ink = ink[ys.min():ys.max(), xs.min():xs.max()]
    rgba = np.dstack([np.full_like(ink, cor[0]), np.full_like(ink, cor[1]), np.full_like(ink, cor[2]), ink * 255]).astype(np.uint8)
    o = Image.fromarray(rgba, "RGBA"); o.thumbnail((1400, 1400), Image.LANCZOS)
    o.save(out(f"img/orn/{nome}.webp"), "WEBP", quality=90)
# punhal e mariposa (016) e lírios (001)
traco(fpath("016"), [(.33, .02), (.52, .02), (.75, .38), (.78, .5), (.6, .55), (.56, .97), (.46, .97), (.42, .55), (.1, .55), (.1, .33)], "punhal")
traco(fpath("001"), [(.62, .29), (.78, .27), (.86, .4), (.72, .62), (.62, .85), (.42, .98), (.18, .95), (.3, .74), (.47, .64), (.55, .45)], "lirios")

# og
im = Image.open(out("img/hero-m.webp")); c = Image.new("RGB", (1200, 630), (10, 14, 20))
c.paste(corta(im, 1, .5, .4).resize((630, 630)), (570, 0)); c.save(out("img/og.jpg"), quality=84)
print("ok")

# limpeza: risco solto à esquerda do punhal e farpa no pé dos lírios
for nome, box in (("punhal", (0, 0, .08, 1)), ("lirios", (0, .9, .06, 1))):
    o = Image.open(out(f"img/orn/{nome}.webp")); a = np.array(o)
    H, W = a.shape[:2]; a[int(box[1] * H):int(box[3] * H), int(box[0] * W):int(box[2] * W), 3] = 0
    ys, xs = np.nonzero(a[..., 3] > 10)
    Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]).save(out(f"img/orn/{nome}.webp"), "WEBP", quality=90)
