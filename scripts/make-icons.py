# 앱 아이콘을 만든다: python scripts/make-icons.py (Pillow 필요)
from PIL import Image, ImageDraw
def draw(size, pad):
    k = 4; S = size * k; im = Image.new("RGB", (S, S), "#22304a"); d = ImageDraw.Draw(im)
    def p(x, y): return (S * (pad + (1 - 2 * pad) * x), S * (pad + (1 - 2 * pad) * y))
    body = [(.30,.20),(.39,.20),(.44,.27),(.56,.27),(.61,.20),(.70,.20),(.90,.36),(.80,.50),(.71,.44),(.71,.68),(.60,.82),(.40,.82),(.29,.68),(.29,.44),(.20,.50),(.10,.36)]
    d.polygon([p(*q) for q in body], fill="#ffb81c")
    r = .022
    for x in (.45, .55): a, b = p(x - r, .745 - r), p(x + r, .745 + r); d.ellipse([a, b], fill="#22304a")
    return im.resize((size, size), Image.LANCZOS)
draw(192, .08).save("public/icons/icon-192.png"); draw(512, .08).save("public/icons/icon-512.png"); draw(512, .18).save("public/icons/icon-maskable.png")
