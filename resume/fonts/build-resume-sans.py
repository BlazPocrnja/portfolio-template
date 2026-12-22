"""Builds the "Resume Sans" webfonts from TeX Gyre Heros (GUST Font License).

    pip install fonttools brotli skia-pathops
    python build-resume-sans.py <folder with texgyreheros-*.otf> <output folder>

Changes from the originals: renamed, scaled to 98% so the cap height matches
Helvetica Neue, converted to TrueType outlines (Chrome embeds those in PDFs as
normal fonts), and a Medium weight derived by thickening Regular.
"""
import sys
from pathlib import Path

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

UPM = 1020     # source is 1000, so glyphs render at 98%
GROW = 34      # units added to every stem for Medium
CAP = 729      # source cap height, kept constant for Medium

src, out = map(Path, sys.argv[1:3])


def outline(glyph, glyphset, grow):
    path = pathops.Path()
    glyph.draw(path.getPen(glyphSet=glyphset))
    path.simplify()
    if grow and len(list(path.segments)):
        edge = pathops.Path(path)
        edge.stroke(grow, pathops.LineCap.BUTT_CAP, pathops.LineJoin.MITER_JOIN, 4)
        path = pathops.op(path, edge, pathops.PathOp.UNION)
        sy = CAP / (CAP + grow)
        path = path.transform(1, 0, 0, sy, grow / 2, grow / 2 * sy)
    path.convertConicsToQuads()
    pen = TTGlyphPen(None)
    path.draw(Cu2QuPen(pen, max_err=0.5, reverse_direction=True))
    return pen.glyph()


def build(source, style, weight, grow=0):
    font = TTFont(src / source)
    glyphset, order = font.getGlyphSet(), font.getGlyphOrder()
    glyphs = {name: outline(glyphset[name], glyphset, grow) for name in order}
    widths = {name: font["hmtx"][name][0] for name in order}
    widths = {name: w + grow if w and glyphs[name].numberOfContours else w for name, w in widths.items()}

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(font.getBestCmap())
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (widths[n], getattr(glyphs[n], "xMin", 0) or 0) for n in order})
    fb.setupHorizontalHeader(ascent=969, descent=-255)
    fb.setupNameTable({
        "copyright": "Based on TeX Gyre Heros, copyright B. Jackowski and J. M. Nowacki (GUST). Modified and renamed.",
        "familyName": "Resume Sans", "styleName": style, "fullName": f"Resume Sans {style}",
        "psName": f"ResumeSans-{style}", "uniqueFontIdentifier": f"ResumeSans-{style}", "version": "Version 1.0",
        "licenseDescription": "GUST Font License",
    })
    fb.setupOS2(usWeightClass=weight, sTypoAscender=969, sTypoDescender=-255, usWinAscent=1100, usWinDescent=300, sCapHeight=CAP, sxHeight=524)
    fb.setupPost()
    if "GPOS" in font:
        fb.font["GPOS"] = font["GPOS"]
    fb.font.flavor = "woff2"
    fb.save(out / f"resume-sans-{style.lower()}.woff2")


build("texgyreheros-regular.otf", "Regular", 400)
build("texgyreheros-regular.otf", "Medium", 500, GROW)
build("texgyreheros-bold.otf", "Bold", 700)
