# /// script
# requires-python = ">=3.11"
# dependencies = ["mutagen>=1.47,<2", "pillow>=11,<14"]
# ///
"""Inspect local book copies and prepare a verified, separate ABS import folder."""

import argparse
import collections
import ctypes
import hashlib
import io
import json
import math
import os
import re
import shutil
import stat
import subprocess
import sys
from pathlib import Path

from mutagen import id3
from mutagen.mp4 import MP4, MP4Cover
from PIL import Image, ImageDraw

AUDIO = {".mp3", ".m4b", ".m4a"}
IMAGES = {".jpg", ".jpeg", ".png"}
LANG = {
    "Chinese": "zho",
    "English": "eng",
    "Japanese": "jpn",
    "French": "fra",
    "German": "de",
    "Spanish": "spa",
}
LIMIT = 32 * 1024 * 1024


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def local(value, new=False):
    p = Path(value)
    require(
        p.is_absolute()
        and p != Path(p.anchor)
        and ".." not in p.parts
        and not str(p).startswith(("\\\\", "//")),
        "Use an absolute local staging path",
    )
    if sys.platform == "win32":
        require(
            ctypes.windll.kernel32.GetDriveTypeW(p.anchor) in (2, 3)
            and ":" not in str(p)[2:],
            "Local drive required",
        )
    for q in [*reversed(p.parents), p]:
        if q == p and new:
            require(not os.path.lexists(q), f"Output already exists: {q}")
            break
        s = q.lstat()
        require(
            not stat.S_ISLNK(s.st_mode)
            and not getattr(s, "st_file_attributes", 0) & 1024,
            f"Link or reparse point: {q}",
        )
        if sys.platform == "darwin" and q.parent != q and os.path.ismount(q):
            raise ValueError("Use local staging on the system disk, outside mounts")
    return p


def children(root):
    result = {}
    for p in root.iterdir():
        s = p.lstat()
        require(
            stat.S_ISREG(s.st_mode) and not getattr(s, "st_file_attributes", 0) & 1024,
            f"Only flat regular files allowed: {p}",
        )
        require(p.name.casefold() not in result, "Case collision")
        result[p.name.casefold()] = p
    return list(result.values())


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def fingerprint(obj):
    return hashlib.sha256(
        json.dumps(obj, sort_keys=True, allow_nan=False).encode()
    ).hexdigest()


def run(args):
    r = subprocess.run(
        args, stdin=subprocess.DEVNULL, check=False, capture_output=True, timeout=1800
    )
    require(
        not r.returncode and not r.stderr,
        r.stderr[-500:].decode(errors="replace") or "Media tool failed",
    )
    return r.stdout


def input_args(p):
    return [
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-format_whitelist",
        "mp3,mov,mp4,m4a,3gp,3g2,mj2",
        "-i",
        str(p),
    ]


def media(p, decode=False, track=None):
    opts = input_args(p)
    mapping = "0:a:0" if track is None else f"0:a:{track}"
    data = json.loads(
        run(
            [
                "ffprobe",
                *opts,
                "-show_entries",
                "stream=codec_name,codec_type,sample_rate,channels,start_time,duration:stream_disposition=attached_pic:chapter=start_time,end_time:chapter_tags=title:format=duration",
                "-of",
                "json",
            ]
        )
    )
    audio = [s for s in data["streams"] if s["codec_type"] == "audio"]
    video = any(
        s["codec_type"] == "video" and not s["disposition"]["attached_pic"]
        for s in data["streams"]
    )
    if track is None:
        require(len(audio) == 1 and not video, f"Review media streams: {p}")
        a = audio[0]
    else:
        require(
            video and 0 <= track < len(audio) and audio[track]["codec_name"] == "aac",
            "Select an AAC track in a video",
        )
        a = audio[track]
    duration = float(a.get("duration") or data["format"]["duration"])
    require(math.isfinite(duration) and duration > 0, "Missing duration")
    if decode:
        run(["ffmpeg", "-xerror", *opts, "-map", mapping, "-f", "null", "-"])
    h = (
        run(
            [
                "ffmpeg",
                *opts,
                "-map",
                mapping,
                "-c:a",
                "copy",
                "-f",
                "hash",
                "-hash",
                "sha256",
                "-",
            ]
        )
        .decode()
        .strip()
    )
    require(
        re.fullmatch(r"SHA256=[a-fA-F0-9]{64}", h)
        and h.split("=")[1] != hashlib.sha256(b"").hexdigest(),
        "No audio payload",
    )
    return {
        "codec": a["codec_name"],
        "channels": a["channels"],
        "rate": a["sample_rate"],
        "start": float(a.get("start_time", 0)),
        "duration": duration,
        "sha256": h.split("=")[1],
        "chapters": [
            (
                round(float(c["start_time"]) * 1000),
                round(float(c["end_time"]) * 1000),
                c.get("tags", {}).get("title", ""),
            )
            for c in data.get("chapters", [])
        ],
    }


def image(data, resize=False):
    require(len(data) <= LIMIT, "Oversized image")
    with Image.open(io.BytesIO(data)) as im:
        require(im.width * im.height <= 40000000, "Oversized image")
        im = im.convert("RGB")
        if not resize:
            return hashlib.sha256(
                im.convert("L").resize((32, 32)).tobytes()
            ).hexdigest()
        im.thumbnail((640, 640), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=85, optimize=True)
        return buf.getvalue()


def tags(p):
    if p.suffix.lower() == ".mp3":
        try:
            return id3.ID3(p)
        except id3.ID3NoHeaderError:
            return id3.ID3()
    t = MP4(p)
    if t.tags is None:
        t.add_tags()
    return t


def pictures(t):
    return (
        [x.data for x in t.getall("APIC")]
        if isinstance(t, id3.ID3)
        else list(t.get("covr", []))
    )


def groups(values):
    return [v for v in values.values() if len(v) > 1]


def audit(roots, decode, sheet=None):
    thumbnails = {}

    def observe(data):
        key = image(data)
        if sheet and key not in thumbnails:
            require(
                len(thumbnails) < 200, "Split the audit into smaller contact sheets"
            )
            with Image.open(io.BytesIO(data)) as im:
                im.thumbnail((160, 160))
                thumbnails[key] = im.convert("RGB")
        return key

    art = collections.defaultdict(set)
    audio = collections.defaultdict(list)
    results = []
    for root in roots:
        files = children(root)
        nums = collections.defaultdict(list)
        book = {
            "folder": str(root),
            "tracks": [],
            "images": [],
            "other": [],
            "errors": [],
        }
        results.append(book)
        for p in sorted(files):
            try:
                if p.suffix.lower() in IMAGES:
                    require(p.stat().st_size <= LIMIT, "Oversized image")
                    key = observe(p.read_bytes())
                    art[key].add(str(root))
                    book["images"].append([p.name, key])
                elif p.suffix.lower() in AUDIO:
                    info = media(p, decode)
                    audio[info["sha256"]].append(str(p))
                    pics = [observe(x) for x in pictures(tags(p))]
                    for key in pics:
                        art[key].add(str(root))
                    match = re.match(r"^(\d{1,5})(?!\d)", p.stem)
                    if match:
                        nums[int(match[1])].append(p.name)
                    book["tracks"].append(
                        dict(name=p.name, bytes=p.stat().st_size, art=pics, **info)
                    )
                else:
                    book["other"].append(p.name)
            except Exception as e:  # noqa: BLE001 - report each unreadable track
                book["errors"].append([p.name, str(e)])
        book["duplicateNumbers"] = groups(nums)
        book["internalGaps"] = (
            sorted(set(range(min(nums), max(nums))) - set(nums)) if nums else []
        )
        if not book["tracks"]:
            book["errors"].append("No supported audio")
    if sheet:
        require(
            thumbnails and sheet.suffix.lower() == ".jpg",
            "Need artwork and a new .jpg path",
        )
        page = Image.new("RGB", (850, 185 * ((len(thumbnails) + 4) // 5)), "white")
        draw = ImageDraw.Draw(page)
        for i, (key, thumb) in enumerate(thumbnails.items()):
            x, y = i % 5 * 170, i // 5 * 185
            page.paste(thumb, (x, y))
            draw.text((x, y + 161), key[:12], fill="black")
        with sheet.open("xb") as output:
            page.save(output, "JPEG", quality=90)
    return {
        "books": results,
        "sharedArtwork": [sorted(v) for v in groups(art)],
        "samePayload": groups(audio),
    }


def timeline(chapters):
    return [
        (round(float(c["start"]) * 1000), round(float(c["end"]) * 1000), c["title"])
        for c in chapters
    ]


def order_chap(path, ids):
    # Mutagen sorts equal-priority frames by size. Some readers ignore CTOC.
    with path.open("r+b") as f:
        header = f.read(10)
        require(header[:6] == b"ID3\x03\x00\x00", "Unsupported ID3 header")
        size = sum(v << (7 * (3 - j)) for j, v in enumerate(header[6:10]))
        data = f.read(size)
        pos = 0
        frames = []
        chap = {}
        while pos < size and data[pos]:
            end = pos + 10 + int.from_bytes(data[pos + 4 : pos + 8], "big")
            require(end <= size, "Invalid ID3 frame")
            frame = data[pos:end]
            if frame.startswith(b"CHAP"):
                chap[frame[10:].split(b"\0", 1)[0].decode()] = frame
            else:
                frames.append(frame)
            pos = end
        new = b"".join(frames + [chap[k] for k in ids])
        require(len(new) == pos, "Invalid chapters")
        f.seek(10)
        f.write(new)


def sync(p, m, row, count, cover, write=False):
    t = tags(p)
    mp3 = isinstance(t, id3.ID3)
    a = ", ".join(m["authors"])
    v = ", ".join(m.get("narrators") or [])
    g = ", ".join(m.get("genres") or [])
    n = row["number"]
    album = m["title"]
    title = row["title"]
    desc = m.get("description")
    year = str(m.get("publishedYear") or "")
    lang = m.get("language")
    lang = LANG.get(lang, lang)
    extra = {
        "NARRATOR": v,
        "NARRATEDBY": v,
        "ASIN": m.get("asin"),
        "ISBN": m.get("isbn"),
        "DESCRIPTION": desc,
    }
    if m.get("series"):
        series = m["series"][0]
        name, sep, num = series.rpartition(" #")
        extra.update(
            SERIES=name if sep else series,
            SERIES_PART=num if sep else "",
            SERIES_INDEX=num if sep else "",
        )

    def field(key, value):
        if write:
            t[key] = value
        elif t.get(key) != value:
            raise ValueError("Tag mismatch: " + key)

    if mp3:
        values = {
            "TIT2": title,
            "TALB": album,
            "TPE1": a,
            "TPE2": a,
            "TCOM": v,
            "TCON": g,
            "TRCK": f"{n}/{count}",
            "TLAN": lang,
            "TDRC": year,
            "TPUB": m.get("publisher"),
        }
        for key, val in values.items():
            if val:
                field(key, getattr(id3, key)(encoding=1, text=[val]))
        for k, val in extra.items():
            if val:
                field("TXXX:" + k, id3.TXXX(encoding=1, desc=k, text=[str(val)]))
        if desc:
            if write:
                for key in list(t):
                    if key.startswith("COMM::"):
                        del t[key]
            comment = id3.COMM(encoding=1, lang=lang or "und", desc="", text=[desc])
            field(comment.HashKey, comment)
        chapters = m.get("chapters") if count == 1 else None
        if write:
            t.delall("APIC")
            t.add(id3.APIC(encoding=1, desc="", mime="image/jpeg", type=3, data=cover))
            if chapters:
                t.delall("CTOC")
                t.delall("CHAP")
                ids = []
                for j, (start, end, label) in enumerate(timeline(chapters)):
                    key = f"ch{j + 1:04}"
                    ids.append(key)
                    t.add(
                        id3.CHAP(
                            element_id=key,
                            start_time=start,
                            end_time=end,
                            start_offset=0xFFFFFFFF,
                            end_offset=0xFFFFFFFF,
                            sub_frames=[id3.TIT2(encoding=1, text=[label])],
                        )
                    )
                t.add(
                    id3.CTOC(
                        element_id="toc", flags=3, child_element_ids=ids, sub_frames=[]
                    )
                )
            # Leave technical comments (iTunSMPB/iTunNORM etc.) and rights intact.
            t.save(p, v2_version=3, padding=lambda _: 2048)
            if chapters:
                order_chap(p, ids)
        else:
            require(
                len(t.getall("APIC")) == 1 and t.getall("APIC")[0].type == 3,
                "Expected front cover",
            )
            if chapters:
                require(
                    [
                        str(t["CHAP:" + k].sub_frames["TIT2"])
                        for k in t["CTOC:toc"].child_element_ids
                    ]
                    == [c["title"] for c in chapters],
                    "Chapter order mismatch",
                )
    else:
        for k, val in {
            "©nam": title,
            "©alb": album,
            "©ART": a,
            "aART": a,
            "©wrt": v,
            "©gen": g,
            "©day": year,
            "desc": desc,
            "ldes": desc,
            "©cmt": desc,
        }.items():
            if val:
                field(k, [val])
        extra.update(LANGUAGE=lang, PUBLISHER=m.get("publisher"))
        for k, val in extra.items():
            if val:
                field("----:com.apple.iTunes:" + k, [str(val).encode()])
        field("trkn", [(n, count)])
        field("stik", [2])
        if write:
            t["covr"] = [MP4Cover(cover, imageformat=MP4Cover.FORMAT_JPEG)]
            t.save(padding=lambda _: 2048)
    if not write:
        require(pictures(t) == [cover], "Cover mismatch")


def prepare(src, dst, order):
    require(
        src != dst and src not in dst.parents and dst not in src.parents,
        "Separate folders required",
    )
    files = children(src)
    audio = {p.name: p for p in files if p.suffix.lower() in AUDIO}
    covers = [p for p in files if p.suffix.lower() in IMAGES]
    meta = src / "metadata.json"
    require(
        audio and len(covers) == 1 and meta in files and len(files) == len(audio) + 2,
        "Stage only audio, metadata.json and one JPEG or PNG",
    )
    require(
        meta.stat().st_size <= LIMIT and covers[0].stat().st_size <= LIMIT,
        "Oversized sidecar",
    )
    m = json.loads(meta.read_bytes().decode("utf-8-sig"))
    require(
        isinstance(m.get("title"), str) and m["title"].strip() and m.get("authors"),
        "Missing title or authors",
    )
    for field in ["authors", "narrators", "genres", "series"]:
        values = m.get(field, [])
        require(
            isinstance(values, list)
            and all(isinstance(x, str) and x.strip() for x in values),
            "Invalid " + field,
        )
    require(len(m.get("series", [])) <= 1, "Review multiple series")
    if m.get("language"):
        require(
            re.fullmatch("[a-z]{3}", LANG.get(m["language"], m["language"])),
            "Unsupported language",
        )
    if order:
        require(
            order.is_file()
            and order.stat().st_size <= LIMIT
            and src not in order.parents
            and dst not in order.parents,
            "Use a separate order file",
        )
    cover = image(covers[0].read_bytes(), True)
    if order:
        names = json.loads(order.read_bytes().decode("utf-8-sig"))
    else:
        require(len(audio) == 1, "Supply --order with the reviewed filename sequence")
        names = list(audio)
    require(
        isinstance(names, list)
        and len(names) == len(audio)
        and set(names) == set(audio),
        "Order must include each audio filename once",
    )
    chapters = m.get("chapters") or []
    rows = []
    elapsed = 0
    for i, name in enumerate(names):
        p = audio[name]
        info = media(p)
        title = (
            m["title"]
            if len(names) == 1
            else (chapters[i]["title"] if len(chapters) == len(names) else p.stem)
        )
        require(isinstance(title, str) and title.strip(), "Missing track title")
        if len(names) > 1 and len(chapters) == len(names):
            require(
                abs(float(chapters[i]["start"]) - elapsed) < 0.1
                and abs(float(chapters[i]["end"]) - elapsed - info["duration"]) < 0.1,
                "Chapter boundaries disagree with track order",
            )
        elapsed += info["duration"]
        row = {"file": name, "number": i + 1, "title": title, "audio": info}
        try:
            sync(p, m, row, len(names), cover)
            row["action"] = "copy"
        except (KeyError, ValueError):
            row["action"] = "tag"
        rows.append(row)
    if chapters:
        last = 0
        for a, b, label in timeline(chapters):
            require(
                last <= a < b <= elapsed * 1000 + 100
                and isinstance(label, str)
                and label.strip(),
                "Invalid chapter timeline",
            )
            last = b
        if len(rows) == 1:
            require(
                len(chapters) <= 255 or audio[names[0]].suffix.lower() != ".mp3",
                "Too many chapters for one CTOC",
            )
            if rows[0]["audio"]["chapters"] != timeline(chapters):
                require(
                    audio[names[0]].suffix.lower() == ".mp3",
                    "MP4 chapter change requires separate review",
                )
                rows[0]["action"] = "tag"
    seen = collections.defaultdict(list)
    for row in rows:
        seen[row["audio"]["sha256"]].append(row["file"])
    manifest = {
        "version": 1,
        "source": str(src),
        "destination": str(dst),
        "metadata": m,
        "cover": covers[0].name,
        "embeddedCoverSha256": hashlib.sha256(cover).hexdigest(),
        "files": {
            p.name: {"bytes": p.stat().st_size, "sha256": digest(p)} for p in files
        },
        "tracks": rows,
        "samePayload": groups(seen),
    }
    return manifest, cover


def verify_audio(before, after, name, expected):
    for k in ["codec", "channels", "rate", "sha256"]:
        require(before[k] == after[k], f"{name}: changed {k}")
    for k in ["duration", "start"]:
        require(abs(before[k] - after[k]) < 0.001, f"{name}: changed {k}")
    require(after["chapters"] == expected, f"{name}: chapter mismatch")


def process(manifest, cover, write):
    src = Path(manifest["source"])
    dst = Path(manifest["destination"])
    tracks = {r["file"]: r for r in manifest["tracks"]}
    m = manifest["metadata"]
    if write:
        require(not manifest["samePayload"], "Resolve repeated audio before staging")
        dst.mkdir()
    else:
        require(
            {p.name for p in children(dst)} == set(manifest["files"]),
            "Output set changed",
        )
    results = []
    for name, record in manifest["files"].items():
        target = dst / name
        row = tracks.get(name)
        if write:
            with local(src / name).open("rb") as f, target.open("xb") as out:
                shutil.copyfileobj(f, out)
            require(digest(target) == record["sha256"], "Source changed or copy failed")
            if row and row["action"] == "tag":
                sync(target, m, row, len(tracks), cover, True)
        if row:
            sync(target, m, row, len(tracks), cover)
            before = row["audio"]
            after = media(target)
            expected = (
                timeline(m["chapters"])
                if len(tracks) == 1 and m.get("chapters")
                else before["chapters"]
            )
            verify_audio(before, after, name, expected)
            if target.suffix.lower() == ".mp3":
                old = tags(src / name)
                new = tags(target)
                for key in old:
                    if key.startswith(("COMM:iTun", "TCOP", "TXXX:replaygain")):
                        require(old[key] == new.get(key), "Lost technical tag " + key)
        h = digest(target)
        if not row or row["action"] == "copy":
            require(h == record["sha256"], "Unchanged file mismatch")
        results.append({"file": name, "sha256": h, "bytes": target.stat().st_size})
    return results


def extract(src, dst, track, approval):
    require(
        src.is_file()
        and src.suffix.lower() in {".mov", ".mp4", ".m4v"}
        and dst.suffix.lower() == ".m4b",
        "Expected MP4/MOV video and a new .m4b path",
    )
    before = media(src, track=track)
    plan = {
        "source": str(src),
        "sha256": digest(src),
        "destination": str(dst),
        "audioTrack": track,
        "audio": before,
    }
    token = fingerprint(plan)
    if approval is None:
        return {"plan": plan, "PlanSha256": token}
    require(token == approval, "Video plan changed or unapproved")
    run(
        [
            "ffmpeg",
            "-nostdin",
            "-n",
            *input_args(src),
            "-map",
            f"0:a:{track}",
            "-map_chapters",
            "0",
            "-c:a",
            "copy",
            "-f",
            "mp4",
            str(dst),
        ]
    )
    after = media(dst)
    verify_audio(before, after, src.name, before["chapters"])
    require(digest(src) == plan["sha256"], "Source video changed")
    return {"verified": str(dst), "audio": after, "sha256": digest(dst)}


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="mode", required=True)
    a = sub.add_parser("audit")
    a.add_argument("books", nargs="+")
    a.add_argument("--decode", action="store_true")
    a.add_argument("--sheet")
    for mode in ["plan", "stage", "verify"]:
        a = sub.add_parser(mode)
        a.add_argument("source")
        a.add_argument("output")
        a.add_argument("--order")
        if mode == "stage":
            a.add_argument("--confirmed-plan-sha256", required=True)
    a = sub.add_parser("extract")
    a.add_argument("source")
    a.add_argument("output")
    a.add_argument("--audio-track", type=int, required=True)
    a.add_argument("--confirmed-plan-sha256")
    args = parser.parse_args()
    if args.mode == "extract":
        result = extract(
            local(args.source),
            local(args.output, True),
            args.audio_track,
            args.confirmed_plan_sha256,
        )
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    if args.mode == "audit":
        roots = [local(x) for x in args.books]
        sheet = local(args.sheet, True) if args.sheet else None
        require(
            not sheet or not any(root in sheet.parents for root in roots),
            "Keep sheet outside all books",
        )
        report = audit(roots, args.decode, sheet)
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 2 if any(b["errors"] for b in report["books"]) else 0
    manifest, cover = prepare(
        local(args.source),
        local(args.output, args.mode != "verify"),
        local(args.order) if args.order else None,
    )
    token = fingerprint(manifest)
    if args.mode == "plan":
        result = {"plan": manifest, "PlanSha256": token}
    else:
        if args.mode == "stage":
            require(args.confirmed_plan_sha256 == token, "Plan changed or unapproved")
        result = {
            "verified": process(manifest, cover, args.mode == "stage"),
            "PlanSha256": token,
        }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001 - CLI error boundary
        print(
            f"Failed: {exc}. Keep any partial staging folder for review.",
            file=sys.stderr,
        )
        sys.exit(1)
