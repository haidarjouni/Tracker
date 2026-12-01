"""Generate the Tracker logo masters as filled outlines (no strokes, no text).

Run:  python build_logo.py   -> writes SVGs into ./final
Geometry is built from exact lines + circular arcs with round caps, so every
stroke becomes a closed filled path. Overlapping pieces are separate <path>s
(nonzero overlap would be fine visually, separate paths keep holes safe).
"""
import math
import os

OUT = os.path.join(os.path.dirname(__file__), "final")

INK = "#0D1113"     # dark background / light-mode text
PAPER = "#F2F5F4"   # light text on dark
AMBER = "#FFB547"   # brand accent: logo dot, actions, PRs (dark mode)
AMBER_LIGHT = "#D97706"  # dot on light backgrounds (#FFB547 is too pale on white)
# UI-only colours (not in the logo): mint #5EEAD4 = data, signal green #34D399 = goal hit


def f(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def pt(p):
    return f"{f(p[0])} {f(p[1])}"


# ---- primitives -------------------------------------------------------------
# Each primitive: dict(kind, params). Kept abstract so we can scale/translate.

def cap(p, q):
    return {"k": "cap", "p": p, "q": q}


def arc(c, r, a1, a2):
    """Centreline arc from angle a1 to a2 (degrees, screen coords: y down)."""
    return {"k": "arc", "c": c, "r": r, "a1": a1, "a2": a2}


def ring(c, r):
    return {"k": "ring", "c": c, "r": r}


def dot(c, r):
    return {"k": "dot", "c": c, "r": r}


def transform(prims, s, tx, ty):
    T = lambda p: (p[0] * s + tx, p[1] * s + ty)
    out = []
    for g in prims:
        g = dict(g)
        for key in ("p", "q", "c"):
            if key in g:
                g[key] = T(g[key])
        if "r" in g:
            g["r"] = g["r"] * s
        out.append(g)
    return out


def polar(c, r, a):
    return (c[0] + r * math.cos(math.radians(a)), c[1] + r * math.sin(math.radians(a)))


def path_d(g, hw):
    if g["k"] == "cap":
        (px, py), (qx, qy) = g["p"], g["q"]
        L = math.hypot(qx - px, qy - py)
        dx, dy = (qx - px) / L, (qy - py) / L
        nx, ny = -dy * hw, dx * hw
        a, b = (px + nx, py + ny), (qx + nx, qy + ny)
        c, d = (qx - nx, qy - ny), (px - nx, py - ny)
        return (f"M{pt(a)}L{pt(b)}A{f(hw)} {f(hw)} 0 0 0 {pt(c)}"
                f"L{pt(d)}A{f(hw)} {f(hw)} 0 0 0 {pt(a)}Z")
    if g["k"] == "arc":
        c, r, a1, a2 = g["c"], g["r"], g["a1"], g["a2"]
        inc = a2 > a1
        large = 1 if abs(a2 - a1) > 180 else 0
        so, si, sc = (1, 0, 1) if inc else (0, 1, 0)
        ro, ri = r + hw, r - hw
        return (f"M{pt(polar(c, ro, a1))}"
                f"A{f(ro)} {f(ro)} 0 {large} {so} {pt(polar(c, ro, a2))}"
                f"A{f(hw)} {f(hw)} 0 0 {sc} {pt(polar(c, ri, a2))}"
                f"A{f(ri)} {f(ri)} 0 {large} {si} {pt(polar(c, ri, a1))}"
                f"A{f(hw)} {f(hw)} 0 0 {sc} {pt(polar(c, ro, a1))}Z")
    if g["k"] == "ring":
        (cx, cy), r = g["c"], g["r"]
        def circ(rad):
            return (f"M{f(cx - rad)} {f(cy)}A{f(rad)} {f(rad)} 0 1 0 {f(cx + rad)} {f(cy)}"
                    f"A{f(rad)} {f(rad)} 0 1 0 {f(cx - rad)} {f(cy)}Z")
        return circ(r + hw) + circ(r - hw)
    if g["k"] == "dot":
        (cx, cy), r = g["c"], g["r"]
        return (f"M{f(cx - r)} {f(cy)}A{f(r)} {f(r)} 0 1 0 {f(cx + r)} {f(cy)}"
                f"A{f(r)} {f(r)} 0 1 0 {f(cx - r)} {f(cy)}Z")
    raise ValueError(g)


def samples(g, hw):
    """Points on the ink boundary, for bounding boxes."""
    if g["k"] == "cap":
        pts = [g["p"], g["q"]]
        rad = hw
    elif g["k"] == "arc":
        a1, a2 = sorted((g["a1"], g["a2"]))
        pts = [polar(g["c"], g["r"], a1 + (a2 - a1) * i / 90) for i in range(91)]
        rad = hw
    elif g["k"] == "ring":
        pts, rad = [g["c"]], g["r"] + hw
    else:
        pts, rad = [g["c"]], g["r"]
    out = []
    for x, y in pts:
        out += [(x - rad, y - rad), (x + rad, y + rad)]
    return out


def bbox(prims, hw):
    pts = [p for g in prims for p in samples(g, hw)]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def paths(prims, hw, fill, rule_for_ring=True):
    out = []
    for g in prims:
        rule = ' fill-rule="evenodd"' if g["k"] == "ring" and rule_for_ring else ""
        out.append(f'<path fill="{fill}"{rule} d="{path_d(g, hw)}"/>')
    return "".join(out)


# ---- symbol: the trend t ---------------------------------------------------

def symbol_raw(sw=28, dot_r=18, gap=14, tail=24):
    """Lowercase t: stem drops, turns through a smooth arc into a 45deg rising
    tail, which ends on a data point (the dot)."""
    hw = sw / 2
    stem_x, top, turn_y, R = 100, 40, 150, 50
    c = (stem_x + R, turn_y)
    end = polar(c, R, 45)
    u = (math.cos(math.radians(-45)), math.sin(math.radians(-45)))  # up-right
    tip = (end[0] + u[0] * tail, end[1] + u[1] * tail)
    d = hw + gap + dot_r
    dot_c = (tip[0] + u[0] * d, tip[1] + u[1] * d)
    letter = [
        cap((62, 92), (150, 92)),            # crossbar
        cap((stem_x, top), (stem_x, turn_y)),  # stem
        arc(c, R, 180, 45),                  # bowl of the turn
        cap(end, tip),                       # rising tail
    ]
    return letter, [dot(dot_c, dot_r)], hw


def fit(letter, dots, hw, box=256, margin=24, optical_lift=3):
    x0, y0, x1, y1 = bbox(letter + dots, hw)
    s = (box - 2 * margin) / max(x1 - x0, y1 - y0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    tx, ty = box / 2 - cx * s, box / 2 - optical_lift - cy * s
    return transform(letter, s, tx, ty), transform(dots, s, tx, ty), hw * s


# ---- wordmark: monoline lowercase "tracker" ---------------------------------

def glyphs():
    t = [cap((0, 80), (52, 80)), cap((20, 36), (20, 160)), arc((60, 160), 40, 180, 45)]
    r = [cap((0, 80), (0, 200)), arc((44, 124), 44, 180, 280)]
    a = [ring((60, 140), 60), cap((120, 80), (120, 200))]
    c = [arc((60, 140), 60, 315, 45)]
    k = [cap((0, 30), (0, 200)), cap((64, 80), (0, 144)), cap((26, 118), (26 + 82 / math.tan(math.radians(60)), 200))]  # leg at exactly 60deg
    e = [cap((0, 140), (120, 140)), arc((60, 140), 60, 360, 45)]
    return {"t": t, "r": r, "a": a, "c": c, "k": k, "e": e}


KERN = {("t", "r"): 22, ("r", "a"): 12, ("a", "c"): 22, ("c", "k"): 24,
        ("k", "e"): 16, ("e", "r"): 24}


def wordmark_raw(word="tracker", hw=11):
    G, prims, cursor, prev = glyphs(), [], 0.0, None
    for ch in word:
        g = G[ch]
        x0, _, x1, _ = bbox(g, hw)
        if prev:
            cursor += KERN.get((prev, ch), 24)
        prims += transform(g, 1, cursor - x0, 0)
        cursor += x1 - x0
        prev = ch
    return prims, hw


# ---- assembly ---------------------------------------------------------------

def svg(view, body, title="Tracker logo"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}">'
            f"<title>{title}</title>{body}</svg>\n")


def write(name, text):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as fh:
        fh.write(text)


def symbol_body(letter, dots, hw, c_letter, c_dot):
    return paths(letter, hw, c_letter) + paths(dots, hw, c_dot)


def lockups(c_word, c_letter, c_dot):
    L, D, shw = fit(*symbol_raw())
    W, whw = wordmark_raw()
    wx0, wy0, wx1, wy1 = bbox(W, whw)
    sx0, sy0, sx1, sy1 = bbox(L + D, shw)
    # horizontal: symbol ink height = 1.2x wordmark ink height, centred on it
    s = 1.2 * (wy1 - wy0) / (sy1 - sy0)
    wc = (wy0 + wy1) / 2
    Ls = transform(L, s, -sx0 * s, wc - (sy0 + sy1) / 2 * s)
    Ds = transform(D, s, -sx0 * s, wc - (sy0 + sy1) / 2 * s)
    gapx = 0.32 * (sx1 - sx0) * s
    Wh = transform(W, 1, (sx1 - sx0) * s + gapx - wx0, 0)
    body = symbol_body(Ls, Ds, shw * s, c_letter, c_dot) + paths(Wh, whw, c_word)
    x0, y0, x1, y1 = bbox(Ls + Ds + Wh, whw)
    pad = 0.12 * (y1 - y0)
    horiz = svg(f"{f(x0 - pad)} {f(y0 - pad)} {f(x1 - x0 + 2 * pad)} {f(y1 - y0 + 2 * pad)}", body)
    # stacked: symbol 1.6x wordmark ink height, centred above
    s2 = 1.6 * (wy1 - wy0) / (sy1 - sy0)
    ww = wx1 - wx0
    sw_ = (sx1 - sx0) * s2
    tx = wx0 + ww / 2 - sw_ / 2 - sx0 * s2
    ty = wy0 - 0.35 * (wy1 - wy0) - sy1 * s2
    Ls2, Ds2 = transform(L, s2, tx, ty), transform(D, s2, tx, ty)
    body2 = symbol_body(Ls2, Ds2, shw * s2, c_letter, c_dot) + paths(W, whw, c_word)
    x0, y0, x1, y1 = bbox(Ls2 + Ds2 + W, whw)
    pad = 0.1 * (y1 - y0)
    stacked = svg(f"{f(x0 - pad)} {f(y0 - pad)} {f(x1 - x0 + 2 * pad)} {f(y1 - y0 + 2 * pad)}", body2)
    x0, y0, x1, y1 = bbox(W, whw)
    pad = 0.12 * (y1 - y0)
    word = svg(f"{f(x0 - pad)} {f(y0 - pad)} {f(x1 - x0 + 2 * pad)} {f(y1 - y0 + 2 * pad)}",
               paths(W, whw, c_word), "Tracker wordmark")
    return horiz, stacked, word


def icon(L, D, hw, bg, c_letter, c_dot, size=1024, inner=0.62, radius=None):
    """Square icon: mark scaled into the inner safe area on a solid tile."""
    s = size * inner / 256
    off = size * (1 - inner) / 2
    Lt, Dt = transform(L, s, off, off), transform(D, s, off, off)
    rect = f'<rect width="{size}" height="{size}" fill="{bg}"' + (f' rx="{radius}"' if radius else "") + "/>" if bg else ""
    return svg(f"0 0 {size} {size}", rect + symbol_body(Lt, Dt, hw * s, c_letter, c_dot))


def main():
    os.makedirs(OUT, exist_ok=True)
    L, D, hw = fit(*symbol_raw())
    Ls, Ds, hws = fit(*symbol_raw(sw=38, dot_r=24, gap=18, tail=14))  # 16-32 px cut

    # masters (black)
    write("tracker-symbol.svg", svg("0 0 256 256", symbol_body(L, D, hw, "#000", "#000")))
    write("tracker-symbol-small.svg", svg("0 0 256 256", symbol_body(Ls, Ds, hws, "#000", "#000")))
    h, st, w = lockups("#000", "#000", "#000")
    write("tracker-horizontal.svg", h); write("tracker-stacked.svg", st); write("tracker-wordmark.svg", w)

    # colour: for dark backgrounds (primary) and light backgrounds
    write("tracker-symbol-on-dark.svg", svg("0 0 256 256", symbol_body(L, D, hw, PAPER, AMBER)))
    write("tracker-symbol-on-light.svg", svg("0 0 256 256", symbol_body(L, D, hw, INK, AMBER_LIGHT)))
    h, st, _ = lockups(PAPER, PAPER, AMBER)
    write("tracker-horizontal-on-dark.svg", h); write("tracker-stacked-on-dark.svg", st)
    h, st, _ = lockups(INK, INK, AMBER_LIGHT)
    write("tracker-horizontal-on-light.svg", h); write("tracker-stacked-on-light.svg", st)
    write("tracker-symbol-amber.svg", svg("0 0 256 256", symbol_body(L, D, hw, AMBER, AMBER)))

    # Expo app assets (rendered to PNG separately)
    write("app-icon.svg", icon(L, D, hw, INK, PAPER, AMBER, inner=0.6))
    write("android-foreground.svg", icon(L, D, hw, None, PAPER, AMBER, inner=0.5))
    write("android-background.svg", svg("0 0 1024 1024", f'<rect width="1024" height="1024" fill="{INK}"/>'))
    write("android-monochrome.svg", icon(L, D, hw, None, "#000", "#000", inner=0.5))
    write("splash-icon.svg", icon(L, D, hw, None, PAPER, AMBER, inner=1.0))
    write("favicon-tile.svg", icon(Ls, Ds, hws, INK, PAPER, AMBER, size=256, inner=0.78, radius=56))


if __name__ == "__main__":
    main()
