"""MkDocs hook: docs/assets/tracker/steps.json の整合性をビルド時に検証する。

検証内容:
  (a) item id の重複がない
  (b) ref のページが存在する
  (c) ref のアンカー id がそのページの見出し(h1-h6)に存在する
違反は全件まとめて PluginError で失敗させる。
環境変数 SKIP_STEPS_VALIDATION=1 で検証をスキップできる。
"""
import json
import logging
import os
from html.parser import HTMLParser
from pathlib import Path

from mkdocs.exceptions import PluginError

log = logging.getLogger("mkdocs.hooks.validate_steps")

STEPS_REL = "assets/tracker/steps.json"
_HEADINGS = {"h1", "h2", "h3", "h4", "h5", "h6"}
_VOID = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "source", "track", "wbr",
}
_SCOPES = ("song", "album")

_headings = {}  # src_uri -> {id: トップレベル(深さ0)の見出しか}
_total_pages = 0
_docs_dir = None


def _skip():
    return os.environ.get("SKIP_STEPS_VALIDATION", "").strip() not in ("", "0")


class _HeadingCollector(HTMLParser):
    """page.content はトップレベル要素の並び。深さ 0 の見出しだけを top=True にする。"""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = {}
        self.depth = 0

    def handle_starttag(self, tag, attrs):
        if tag in _HEADINGS:
            for k, v in attrs:
                if k == "id" and v:
                    self.ids[v] = self.depth == 0
        if tag not in _VOID:
            self.depth += 1

    def handle_startendtag(self, tag, attrs):
        # <tag/> 形式は開閉が一体なので深さを変えない（見出しなら記録だけ）
        if tag in _HEADINGS:
            for k, v in attrs:
                if k == "id" and v:
                    self.ids[v] = self.depth == 0

    def handle_endtag(self, tag):
        if tag not in _VOID and self.depth > 0:
            self.depth -= 1


def on_config(config, **kwargs):
    global _docs_dir, _total_pages
    _docs_dir = Path(config["docs_dir"])
    _headings.clear()
    _total_pages = 0
    return config


def on_files(files, config, **kwargs):
    global _total_pages
    _total_pages = len(files.documentation_pages())
    return files


def on_page_content(html, page, config, files, **kwargs):
    parser = _HeadingCollector()
    parser.feed(html)
    parser.close()
    _headings[page.file.src_uri] = parser.ids
    return html


def _nonempty_str(v):
    return isinstance(v, str) and v.strip() != ""


def _check_dup(kind, value, seen, where, errors):
    if value in seen:
        errors.append(f"{kind} id 重複: '{value}' ({seen[value]} と {where})")
    else:
        seen[value] = where


def on_post_build(config, **kwargs):
    if _skip():
        log.info("SKIP_STEPS_VALIDATION 指定のため検証をスキップしました")
        return
    path = Path(config["docs_dir"]) / STEPS_REL
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise PluginError(f"[validate_steps] {path} が見つかりません")
    except json.JSONDecodeError as e:
        raise PluginError(f"[validate_steps] steps.json の JSON 構文エラー: {e}")

    # mkdocs serve --dirty などで一部のページしか収集できていない場合は (b)(c) を検証できない
    partial = len(_headings) < _total_pages
    if partial:
        log.warning(
            "収集できたページが %d/%d 件のため、ref の検証 (b)(c) をスキップしました"
            " (--dirty ではフルビルドで検証してください)", len(_headings), _total_pages
        )

    errors = []
    seen_items, seen_phases, seen_stages = {}, {}, {}
    try:
        phases = data["phases"]
        if not isinstance(phases, list):
            raise PluginError("[validate_steps] steps.json の phases が配列ではありません")
        for pi, phase in enumerate(phases):
            if not isinstance(phase, dict):
                errors.append(f"phases[{pi}] がオブジェクトではありません")
                continue
            pid = phase.get("id")
            if not _nonempty_str(pid):
                errors.append(f"phases[{pi}] に id がありません")
                pid = f"phases[{pi}]"
            else:
                _check_dup("phase", pid, seen_phases, f"phases[{pi}]", errors)
            if not _nonempty_str(phase.get("title")):
                errors.append(f"phase '{pid}' の title がありません")
            if phase.get("scope") not in _SCOPES:
                errors.append(f"phase '{pid}' の scope は 'song' か 'album' である必要があります: {phase.get('scope')!r}")
            for si, stage in enumerate(phase["stages"]):
                if not isinstance(stage, dict):
                    errors.append(f"{pid} の stages[{si}] がオブジェクトではありません")
                    continue
                sid = stage.get("id")
                if not _nonempty_str(sid):
                    errors.append(f"{pid} の stages[{si}] に id がありません")
                    sid = f"stages[{si}]"
                else:
                    _check_dup("stage", sid, seen_stages, f"{pid}/{sid}", errors)
                if not _nonempty_str(stage.get("title")):
                    errors.append(f"stage '{pid}/{sid}' の title がありません")
                for ii, item in enumerate(stage["items"]):
                    if not isinstance(item, dict):
                        errors.append(f"{pid}/{sid} の items[{ii}] がオブジェクトではありません")
                        continue
                    iid = item.get("id")
                    if not _nonempty_str(iid):
                        errors.append(f"{pid}/{sid} の items[{ii}] に id がありません")
                        iid = f"items[{ii}]"
                    where = f"{pid}/{sid}/{iid}"
                    if iid in seen_items:
                        errors.append(f"(a) item id 重複: '{iid}' ({seen_items[iid]} と {where})")
                    else:
                        seen_items[iid] = where
                    if not _nonempty_str(item.get("title")):
                        errors.append(f"item title がありません [{where}]")
                    ref = item.get("ref", "")
                    if not isinstance(ref, str):
                        errors.append(f"(c) ref が文字列ではありません: {ref!r} [{where}]")
                        continue
                    page, sep, anchor = ref.partition("#")
                    if not page or not sep or not anchor:
                        errors.append(f"(c) ref の形式が不正 (ページ#アンカー): '{ref}' [{where}]")
                        continue
                    if partial:
                        continue
                    if page not in _headings:
                        errors.append(f"(b) ref のページが存在しません: {page} [{where}]")
                    elif anchor not in _headings[page]:
                        errors.append(f"(c) アンカーが見出しにありません: {page}#{anchor} [{where}]")
                    elif not _headings[page][anchor]:
                        errors.append(
                            f"(c) 見出しが記事直下にありません (admonition/details 等の内側): {page}#{anchor} [{where}]"
                        )
    except (KeyError, TypeError, AttributeError) as e:
        raise PluginError(f"[validate_steps] steps.json の構造が不正です: {e!r}")

    if errors:
        body = "\n".join(f"  - {e}" for e in errors)
        raise PluginError(
            f"[validate_steps] steps.json の検証エラー {len(errors)} 件:\n{body}\n"
            "(一時的にスキップするには SKIP_STEPS_VALIDATION=1)"
        )
    log.info("OK: %d 項目を検証しました%s", len(seen_items), " (ref 検証はスキップ)" if partial else "")
