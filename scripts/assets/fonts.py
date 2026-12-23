"""Cuts the interface font and the icon font down to what the app uses.

Needs: pip install fonttools brotli. Run after adding an icon: python scripts/assets/fonts.py
"""
import json
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
NATIVE = ROOT / "assets" / "fonts"
WEB = ROOT / "public" / "fonts"
VENDOR = ROOT / "node_modules" / "@expo" / "vector-icons" / "build" / "vendor" / "react-native-vector-icons"
TEXT = ROOT / "node_modules" / "@expo-google-fonts" / "be-vietnam-pro"

# Latin with Vietnamese, punctuation, the dong sign and arrows. Japanese falls back to the system font.
RANGES = [(0x20, 0x7E), (0xA0, 0x17F), (0x1A0, 0x1B0), (0x300, 0x323), (0x1EA0, 0x1EF9), (0x2010, 0x2026), (0x20AB, 0x20AC), (0x2190, 0x2193), (0x2212, 0x2212)]


def cut(source, target, codepoints, flavor=None, family=None):
    options = subset.Options(flavor=flavor, layout_features=["*"], name_IDs=["*"], notdef_outline=True)
    font = subset.load_font(str(source), options)
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=codepoints)
    cutter.subset(font)
    if family:
        for record in font["name"].names:
            if record.nameID in (1, 4, 6, 16):
                record.string = family
    target.parent.mkdir(parents=True, exist_ok=True)
    subset.save_font(font, str(target), options)
    print(target.relative_to(ROOT), target.stat().st_size)


if __name__ == "__main__":
    text = [code for start, end in RANGES for code in range(start, end + 1)]
    for weight, folder in ((400, "400Regular"), (600, "600SemiBold"), (700, "700Bold")):
        source = TEXT / folder / f"BeVietnamPro_{folder}.ttf"
        cut(source, NATIVE / f"BeVietnamPro_{weight}.ttf", text)
        cut(source, WEB / f"be-vietnam-pro-{weight}.woff2", text, flavor="woff2")

    glyphs = json.loads((VENDOR / "glyphmaps" / "Ionicons.json").read_text())
    used = json.loads((ROOT / "src" / "theme" / "icons.json").read_text())
    missing = [name for name in used if name not in glyphs or used[name] != glyphs[name]]
    if missing:
        used = {name: glyphs[name] for name in used}
        (ROOT / "src" / "theme" / "icons.json").write_text(json.dumps(used, indent=2) + "\n")
    cut(VENDOR / "Fonts" / "Ionicons.ttf", NATIVE / "TripwiseIcons.ttf", list(used.values()), family="TripwiseIcons")
    assert TTFont(NATIVE / "TripwiseIcons.ttf")["maxp"].numGlyphs > len(used) - 1
