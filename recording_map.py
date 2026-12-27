"""Build the recording archive and homepage overview using the same dataset."""
import json
import math
from datetime import datetime
from zoneinfo import ZoneInfo
import re
from pathlib import Path

VIDEO_ID = re.compile(r"[A-Za-z0-9_-]{11}\Z")
# Only clear "at LOCATION" matches, never a destination or a substring.
AMBIGUOUS = {"Ore", "Ely", "Derby", "Crewe", "Hove", "Brighton", "Hastings", "Eastbourne",
             "Lewes", "Tonbridge", "Redhill", "Bedford", "Newport (South Wales)", "Stratford (London)"}

def match_place(title, places):
    candidates = []
    for p in places:
        name = p["name"]
        term = re.escape(name)
        if name in AMBIGUOUS:
            term += r" (?:railway |train )?station"
        else:
            term += r"(?: (?:railway |train )?station)?"
        if re.search(r"\b(?:at|passing|passes|past|filmed near|recorded near)\s+" + term + r"(?![\w'-])", title, re.I):
            candidates.append(name)
    return candidates[0] if len(candidates) == 1 else None

def build(seed, previous, uploads):
    for data in [seed, previous]:
        if not isinstance(data, dict) or not isinstance(data.get("archive"), dict) or not all(
            VIDEO_ID.fullmatch(i) and isinstance(t,str) and t for i,t in data["archive"].items()):
            raise ValueError("Invalid archive")
    if len(previous["archive"]) < len(seed["archive"]):
        raise ValueError("Previous archive is incomplete")
    archive = {**seed["archive"], **previous["archive"]}
    if not set(seed["archive"]).issubset(previous["archive"]):
        raise ValueError("Previous archive is missing seed recordings")
    recent = {v["id"]: v["title"] for v in uploads}
    archive = {**recent, **{k:v for k,v in archive.items() if k not in recent}}
    places = [{**p, "ids": list(p["ids"])} for p in seed["places"]]
    if not any(p["name"] == "Imperial Wharf" for p in places):
        places.append({"name":"Imperial Wharf", "lat":51.475, "lon":-0.183, "zoom":13, "ids":[]})
    names = {p["name"]:p for p in places}
    seed_ids = set(seed["archive"])
    # Evaluate all non-curated uploads on each run, so new matching rules can also place older pending uploads.
    for i,t in archive.items():
        if i not in seed_ids:
            name = match_place(t, places)
            if name:
                names[name]["ids"].insert(0,i)
    published = {i: date for i, date in seed.get("published", {}).items() if i in archive}
    published.update({i: date for i, date in previous.get("published", {}).items() if i in archive})
    published.update({v["id"]:v["published"] for v in uploads if v.get("published")})
    return {"archive":archive,"published":published,"places":[p for p in places if p["ids"]],"locationEvidence":seed.get("locationEvidence", {})}

def script_json(obj):
    return json.dumps(obj, ensure_ascii=True, separators=(",", ":")).replace("<",r"\u003c")

def overview(places, coasts):
    w,h = 420,245
    lo,hi,bot,top = -10,5,49,60
    project=lambda x,y: (round((x-lo)/(hi-lo)*w,1), round((top-y)/(top-bot)*h,1))
    parts=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="#142831"/>']
    for feature in coasts:
        g=feature["geometry"]
        polygons=[g["coordinates"]] if g["type"]=="Polygon" else g["coordinates"] if g["type"]=="MultiPolygon" else []
        for poly in polygons:
            rings=[]
            for ring in poly:
                if not ring: continue
                rings.append('M'+'L'.join(f'{x} {y}' for x,y in (project(*c[:2]) for c in ring))+'Z')
            if rings: parts.append(f'<path d="{" ".join(rings)}" fill="#31464e" stroke="#61838c" stroke-width="0.8" fill-rule="evenodd"/>')
    for p in reversed(places):
        x,y=project(p["lon"],p["lat"])
        r=round(2+min(5,math.sqrt(len(p["ids"]))*0.65),1)
        parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ffbd55" fill-opacity=".8" stroke="#142831" stroke-width=".8"><title>{len(p["ids"])} recordings</title></circle>')
    return ''.join(parts)+"</svg>\n"

def write(data, docs):
    coasts=json.loads((docs/"coasts.js").read_text().removeprefix("const coastlines=").strip().removesuffix(";"))
    archive, places = data["archive"], data["places"]
    mapped={i for p in places for i in p["ids"]}
    if not mapped.issubset(archive):
        raise ValueError("Pin links to missing upload")
    days = {i: datetime.fromisoformat(t.replace("Z", "+00:00")).astimezone(ZoneInfo("Europe/London")).date().isoformat() for i, t in data.get("published", {}).items()}
    (docs/"places.js").write_text(f"const uploadDays={script_json(days)};\nconst archive={script_json(archive)};\nconst places={script_json(places)};\nconst locationEvidence={script_json(data.get('locationEvidence', {}))};\n")
    (docs/"map-overview.svg").write_text(overview(places,coasts))
    (docs/"recording-archive.json").write_text(script_json({"archive":archive,"published":data.get("published", {})})+"\n")

def seed_data():
    seed = json.loads(Path("recording-seed.json").read_text())
    seed["published"] = json.loads(Path(__file__).with_name("upload-dates.json").read_text())
    return seed

if __name__=="__main__":
    seed=seed_data()
    write(build(seed, seed, []), Path("docs"))
