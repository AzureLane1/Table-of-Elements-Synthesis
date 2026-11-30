#!/usr/bin/env python3
"""Bundles Table of Elements Synthesis into a single self-contained offline HTML file."""
import os
import re
import sys

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read_repo(rel_path):
    with open(os.path.join(REPO_ROOT, rel_path), "r", encoding="utf-8") as f:
        return f.read()


def build_bundle(out_path, strip_external_fonts=True):
    modules = [
        ("elements", "src/data/elements.js", []),
        ("wavefunction", "src/utils/wavefunction.js", []),
        ("compounds", "src/data/compounds.js", [("elements", "./elements.js")]),
        ("globeView", "src/views/globeView.js", [("elements", "../data/elements.js")]),
        ("treeView", "src/views/treeView.js", [("elements", "../data/elements.js")]),
        ("waveView", "src/views/waveView.js", [("elements", "../data/elements.js"), ("wavefunction", "../utils/wavefunction.js")]),
        ("inspector", "src/components/inspector.js", [("elements", "../data/elements.js"), ("compounds", "../data/compounds.js"), ("wavefunction", "../utils/wavefunction.js")]),
        ("synthesisLab", "src/components/synthesisLab.js", [("elements", "../data/elements.js"), ("compounds", "../data/compounds.js")]),
        ("main", "src/main.js", [
            ("elements", "./data/elements.js"),
            ("compounds", "./data/compounds.js"),
            ("globeView", "./views/globeView.js"),
            ("treeView", "./views/treeView.js"),
            ("waveView", "./views/waveView.js"),
            ("inspector", "./components/inspector.js"),
            ("synthesisLab", "./components/synthesisLab.js"),
        ]),
    ]

    bundle_parts = ["'use strict';\n"]
    for name, path, deps in modules:
        code = read_repo(path)
        dep_map = {imp_path: dep_name for dep_name, imp_path in deps}

        def repl_import(m):
            bindings = m.group(1)
            imp_path = m.group(2)
            return f"const {bindings} = __mod_{dep_map[imp_path]};"

        code = re.sub(r"import\s+(\{[\s\S]*?\})\s+from\s+['\"]([^'\"]+)['\"]\s*;", repl_import, code)

        exports = []

        def repl_export(m):
            kind = m.group(1)
            ident = m.group(2)
            exports.append(ident)
            return f"{kind} {ident}"

        code = re.sub(
            r"^export\s+(const|let|var|async\s+function|function|class)\s+([A-Za-z_$][\w$]*)",
            repl_export,
            code,
            flags=re.M,
        )

        if name == "main":
            bundle_parts.append(f"// === {path} ===\n(() => {{\n{code}\n}})();\n")
        else:
            exp_str = ", ".join(exports)
            bundle_parts.append(
                f"// === {path} ===\nconst __mod_{name} = (() => {{\n{code}\nreturn {{ {exp_str} }};\n}})();\n"
            )

    bundled_js = "\n".join(bundle_parts)
    html = read_repo("index.html")
    css = read_repo("styles.css")

    if strip_external_fonts:
        html = re.sub(r'\s*<link[^>]*fonts\.google[^>]*>\s*', '\n', html)
        html = re.sub(r'\s*<link[^>]*fonts\.gstatic[^>]*>\s*', '\n', html)

    # Remove relative manifest/icon/css/script links for pure single-file portability
    html = re.sub(r'\s*<link[^>]*rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*', '\n', html)
    html = html.replace('<link rel="stylesheet" href="./styles.css" />', f'<style>\n{css}\n</style>')
    html = html.replace('<script type="module" src="./src/main.js"></script>', f'<script>\n{bundled_js}\n</script>')

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Built {out_path} ({len(html):,} bytes)")


if __name__ == "__main__":
    dest = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO_ROOT, "dist", "Table-of-Elements-Synthesis-Offline.html")
    build_bundle(dest)
