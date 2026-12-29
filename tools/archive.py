"""Run python tools/archive.py from anywhere in this Git checkout."""
from collections import Counter
from datetime import date
from fnmatch import fnmatchcase
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from subprocess import check_output
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
TYPES = {".html": "文章", ".md": "笔记", ".pdf": "文档",
         **dict.fromkeys(".c .cpp .h .hpp .py .ps1 .cmake".split(), "代码")}


def git(*args):
    return check_output(["git", *args], cwd=ROOT).decode("utf-8")


class Title(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.redirect = False
        self.text = ""

    def handle_starttag(self, tag, attrs):
        if tag == "meta" and dict(attrs).get("http-equiv") == "refresh":
            self.redirect = True
        self.active = tag == "title" and not self.text

    def handle_endtag(self, tag):
        if tag == "title":
            self.active = False

    def handle_data(self, data):
        if self.active:
            self.text += data


def name_for(path):
    if path.suffix.lower() != ".html":
        return path.name
    title = Title()
    title.feed(path.read_text(encoding="utf-8-sig", errors="replace"))
    if title.redirect:
        return None
    name = " ".join(title.text.split())
    if name.lower() in {"", "fix me", "document"}:
        return path.parent.name if path.name == "index.html" else path.name
    return name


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


def render(tree, depth=0):
    lines = []
    for name, value in sorted(tree.items(), key=lambda pair: (
            not isinstance(pair[1], dict), pair[0].casefold())):
        if isinstance(value, dict):
            contents, count = render(value, depth + 1)
            state = " open" if depth == 0 else ""
            lines.append(f'<details{state}><summary>{escape(name)}/ <small>{count}</small></summary>'
                         f'<div class="branch">{contents}</div></details>')
        else:
            lines.append(value)
    html = "\n".join(lines)
    return html, html.count('<div class="entry">')


def main():
    ignore = ROOT / ".archiveignore"
    rules = [s.strip() for s in ignore.read_text(encoding="utf-8-sig").splitlines()
             if s.strip() and not s.lstrip().startswith("#")] if ignore.exists() else []
    history = dates()
    tree = {}
    counts = Counter()
    for filename in git("ls-files", "-co", "--exclude-standard", "-z").split("\0"):
        rel = Path(filename)
        path = ROOT / rel
        kind = TYPES.get(rel.suffix.lower())
        if not kind or excluded(rel, rules) or not path.is_file() or path.is_symlink():
            continue
        name = name_for(path)
        if name is None:
            continue
        branch = tree
        for part in rel.parts[:-1]:
            branch = branch.setdefault(part, {})
        stamp = history.get(filename) or date.fromtimestamp(path.stat().st_mtime).isoformat()
        branch[rel.name] = (
            f'<div class="entry"><a href="./{quote(filename)}">{escape(name)}</a>'
            f'<small>{kind}</small><time datetime="{stamp}">{stamp}</time></div>')
        counts[kind] += 1
    contents, count = render(tree)
    summary = " · ".join(f"{k} {counts[k]}" for k in ("文章", "代码", "笔记", "文档") if counts[k])
    template = (ROOT / "tools/archive.template.html").read_text(encoding="utf-8")
    html = template.replace("<!-- counts -->", summary).replace("<!-- tree -->", contents)
    (ROOT / "archive.html").write_bytes(html.encode("utf-8"))
    print(f"archive.html: {count} files")


if __name__ == "__main__":
    main()
