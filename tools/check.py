"""Validate the curated archive and update only article dates."""
import json
import posixpath
import re
from collections import Counter
from datetime import date
from fnmatch import fnmatchcase
from html.parser import HTMLParser
from pathlib import Path
from subprocess import check_output
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
def git(*args):
    return check_output(["git", *args], cwd=ROOT).decode("utf-8")


def excluded(path, rules):
    if any(part.startswith(".") for part in path.parts):
        return True
    for rule in rules:
        if rule.endswith("/"):
            if any(fnmatchcase(p.as_posix() if "/" in rule[:-1] else p.name,
                             rule[:-1]) for p in path.parents):
                return True
        elif fnmatchcase(path.as_posix() if "/" in rule else path.name, rule.removeprefix("/")):
            return True
    return False


# Rewrites broke rename tracking, or Git followed a copied template.
FIRST_PUBLICATIONS = {
    "dsp/filter-synth/index.html": "2027-01-01",
    "dsp/filters/frequency-response/index.html": "2025-11-26",  # 2e51110
    "dsp/filters/tpt-filter/index.html": "2025-11-16",  # 0673e2d
    "dsp/collection/index.html": "2025-07-04",  # 453253c
    "misc/tricks/index.html": "2025-06-21",  # 8ae7adc
}


def first_publication(filename):
    if filename in FIRST_PUBLICATIONS:
        return FIRST_PUBLICATIONS[filename]
    history = git("log", "--follow", "--format=%cs", "--", filename).splitlines()
    return history[-1] if history else None


def dates():
    # Read the history once, newest commit first. Keep filenames NUL-delimited.
    result = {}
    log = git("log", "--format=%x00%cs", "--name-only", "-z", "--no-renames")
    for commit in log.split("\0\0"):
        stamp, _, files = commit.lstrip("\0").partition("\0")
        for filename in files.removeprefix("\n").split("\0"):
            if filename:
                result.setdefault(filename, stamp)
    return result


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.links = []
        self.ids = set()
        self.main = False
        self.migration = False
        self.redirect = None
        self.canonical = None
        self.anchors = []
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "main":
            self.main = True
            self.migration = "data-migration" in a
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "a":
            self.anchors.append(a.get("href"))
        if tag == "meta" and a.get("http-equiv", "").lower() == "refresh":
            self.redirect = a.get("content", "").partition("=")[2].strip()
        for key in ("href", "src", "poster"):
            if a.get(key):
                self.links.append((a[key], self.main and tag == "a", self.getpos()[0]))

    def handle_endtag(self, tag):
        if tag == "main":
            self.main = False


def resolve(filename, url, files):
    path = unquote(url.path)
    if not path:
        return filename
    target = posixpath.normpath(posixpath.join(posixpath.dirname(filename), path)).lstrip("/")
    index = posixpath.normpath(posixpath.join(target, "index.html"))
    return index if path.endswith("/") or (target not in files and index in files) else target


def main():
    rules = [s.strip() for s in (ROOT / ".archiveignore").read_text(encoding="utf-8-sig").splitlines()
             if s.strip() and not s.lstrip().startswith("#")]
    files = {f for f in git("ls-files", "-co", "--exclude-standard", "-z").split("\0")
             if f and (ROOT / f).is_file() and not (ROOT / f).is_symlink()}
    expected = {f for f in files if f.endswith(".html") and not excluded(Path(f), rules)}
    pages = {}
    redirects = {}
    errors = []
    entries = Counter()
    roots = {"index.html", "archive.html", "about.html", "home.html", "catalog.html"}
    for f in sorted(expected | roots):
        if f not in files:
            errors.append(f"Missing page: {f}")
            continue
        source = (ROOT / f).read_text(encoding="utf-8-sig")
        page = pages[f] = Page(source)
        if page.migration:
            expected.discard(f)
        if page.redirect is not None:
            expected.discard(f)
            url = urlsplit(page.redirect)
            dest = resolve(f, url, files)
            redirects[f] = dest
            if url.scheme or url.netloc or dest not in files:
                errors.append(f"{f}: invalid redirect to {page.redirect}")
            script = re.search(r"""location\.replace\(["']([^"']+)["']""", source)
            if (not script or script[1] != page.redirect or page.canonical != page.redirect
                    or page.redirect not in page.anchors):
                errors.append(f"{f}: inconsistent redirect targets")

    for f, page in pages.items():
        if f in redirects and redirects[f] in redirects:
            errors.append(f"{f}: redirect chain or loop via {redirects[f]}")
        for value, in_main, line in page.links:
            url = urlsplit(value)
            if url.scheme or url.netloc:
                continue
            dest = resolve(f, url, files)
            if dest not in files:
                errors.append(f"{f}:{line}: missing {value}")
            elif (dest == "archive.html" or page.migration) and dest in pages and url.fragment and unquote(url.fragment) not in pages[dest].ids:
                errors.append(f"{f}:{line}: missing anchor {value}")
            if f == "archive.html" and in_main and url.path and dest != f:
                entries[dest] += 1

    errors.extend(f"Unlisted: {f}" for f in sorted(expected - entries.keys()))
    errors.extend(f"Unexpected entry: {f}" for f in sorted(entries.keys() - expected))
    errors.extend(f"Duplicate: {f}" for f, n in entries.items() if n > 1)
    if errors:
        raise SystemExit("\n".join(errors))

    history = dates()
    article_dates = {f: history.get(f) or date.fromtimestamp((ROOT / f).stat().st_mtime).isoformat()
                     for f in expected & pages.keys()}
    dates_json = json.dumps(article_dates, ensure_ascii=False, indent=2, sort_keys=True)
    script = "// Generated by tools/check.py\nwindow.articleDates = " + dates_json + ";\n"
    published = {f: first_publication(f) for f in sorted(article_dates)}
    script += "window.articlePublished = " + json.dumps(published, ensure_ascii=False, indent=2) + ";\n"
    (ROOT / "assets/js/article-dates.js").write_bytes(script.encode("utf-8"))
    print(f"Checked {len(entries)} entries, {len(article_dates)} articles, {len(redirects)} redirects")


if __name__ == "__main__":
    main()
