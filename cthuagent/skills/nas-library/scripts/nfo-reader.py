"""Parse a bounded batch from stdin. Never open media paths or resolve DTDs."""
import hashlib
import unicodedata
import json
import re
import sys
import xml.etree.ElementTree as ET


def parse(text):
    if re.search(r"<!\s*(?:DOCTYPE|ENTITY)\b", text, re.I) or "\0" in text:
        raise ValueError("Forbidden XML declaration")
    text = re.sub(r"<\?xml\s+[^?]*\?>", "", text)
    doc = ET.fromstring("<records>" + text + "</records>")
    if not len(doc) or (doc.text or "").strip() or len(doc) > 500:
        raise ValueError("Expected 1 to 500 NFO records")
    records = []
    for element in doc:
        if (element.tail or "").strip():
            raise ValueError("Unexpected text outside record")
        row = {"type": element.tag}
        for tag in ("title", "year", "premiered", "aired", "season", "episode", "lockdata"):
            row[tag] = (element.findtext(tag) or "").strip()[:512]
        plot = unicodedata.normalize("NFC", (element.findtext("plot") or "").strip())
        row["plot"] = bool(plot)
        row["SummaryHash"] = hashlib.sha256(plot.encode("utf-8")).hexdigest()
        ids = {}
        for tag in ("tmdb", "tvdb", "imdb"):
            values = [node.text for node in element.findall(tag + "id")]
            values.extend(node.text for node in element.findall("uniqueid")
                          if node.get("type", "").lower() == tag)
            ids[tag] = sorted({v.strip()[:100] for v in values if v and v.strip()})
        row["ids"] = ids
        records.append(row)
    return records


results = []
for text in json.load(sys.stdin.buffer):
    try:
        results.append({"records": parse(text)})
    except (ValueError, ET.ParseError) as exc:
        results.append({"error": str(exc)[:180]})
json.dump(results, sys.stdout, ensure_ascii=True)
