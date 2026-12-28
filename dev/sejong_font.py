"""Check the Sejong glyphs, or rebuild with python3 dev/sejong_font.py --build /path/to/NotoSerifCJK-Bold.ttc."""
import argparse
import re
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
out = root / "lib/idiom.woff"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--build", type=Path)
args = parser.parse_args()
chars = set()
for path in (root / "js").glob("sejong*.js"):
    chars.update(re.findall("[一-鿿]", path.read_text()))
if args.build:
    font = TTFont(args.build, fontNumber=1)
    assert font["name"].getDebugName(1) == "Noto Serif CJK KR"
    assert font["name"].getDebugName(2) == "Bold"
    # Retain any older glyphs still needed by other game scenes.
    old = set(TTFont(out).getBestCmap())
    codes = old | {ord(c) for c in chars}
    assert codes <= set(font.getBestCmap())
    options = subset.Options()
    options.layout_features = []
    table = subset.Subsetter(options=options)
    table.populate(unicodes=codes)
    table.subset(font)
    font.flavor = "woff"
    font.save(out)
missing = chars - set(map(chr, TTFont(out).getBestCmap()))
if missing:
    raise SystemExit("Missing characters: " + "".join(sorted(missing)))
print("PASS", len(chars), "Sejong glyphs")
