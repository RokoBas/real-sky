"""Build offline place shards from GeoNames (via the all-the-cities and cities.json npm packages, CC BY 4.0).
Output: static/geo/<key>.json, key = first two folded letters of the name. Entry: [name, lat, lon, cc, admin1, pop]."""
import json, os, sys, unicodedata, collections
atc = json.load(open(sys.argv[1]))           # [name, lat, lon, cc, admin1code, pop, fcode]
cj = json.load(open(sys.argv[2]))            # cities.json entries
adm = {a['code']: a['name'] for a in json.load(open(sys.argv[3]))}
out = sys.argv[4]
SPECIAL = str.maketrans({'đ': 'd', 'Đ': 'd', 'ł': 'l', 'Ł': 'l', 'ø': 'o', 'Ø': 'o', 'ß': 'ss', 'æ': 'ae', 'Æ': 'ae', 'œ': 'oe', 'Œ': 'oe', 'ı': 'i', 'ħ': 'h', 'Ħ': 'h', 'þ': 'th', 'Þ': 'th', 'ð': 'd', 'Ð': 'd'})
def fold(s):
    s = s.translate(SPECIAL)
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))
    return s.lower().strip()
def key(s):
    f = ''.join(c for c in fold(s) if c.isalnum())[:2]
    return f if len(f) == 2 and f.isascii() else '_'
seen = set(); rows = []
for n, lat, lon, cc, a1, pop, fc in atc:
    k = (fold(n), cc, round(lat, 1), round(lon, 1)); seen.add(k)
    rows.append([n, round(lat, 4), round(lon, 4), cc, adm.get(f'{cc}.{a1}', ''), pop])
added = 0
for c in cj:
    lat, lon = float(c['lat']), float(c['lng'])
    k = (fold(c['name']), c['country'], round(lat, 1), round(lon, 1))
    if k in seen: continue
    seen.add(k); added += 1
    rows.append([c['name'], round(lat, 4), round(lon, 4), c['country'], adm.get(f"{c['country']}.{c['admin1']}", ''), 0])
shards = collections.defaultdict(list)
for r in rows: shards[key(r[0])].append(r)
os.makedirs(out, exist_ok=True)
for k, v in shards.items():
    v.sort(key=lambda r: -r[5])
    json.dump(v, open(os.path.join(out, k + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'places,', added, 'extra from cities.json,', len(shards), 'shards')
