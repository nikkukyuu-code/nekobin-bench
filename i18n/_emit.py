#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
STATE = Path('/tmp/nb_i18n_state.py')

ns = {}
exec(STATE.read_text(), ns)
D, LANGS = ns['D'], ns['LANGS']

import importlib.util
def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m

tok = load('nb_tokens', HERE / '_tokens.py')
expl = load('nb_expl', HERE / '_expl.py')
assert tok.LANGS == LANGS
tok.apply(D, LANGS)
expl.apply(D, LANGS)
nhtml = expl.apply_html_blocks(D, ROOT / 'index.html')
expl.apply_pre(D)

# sanity: every token should resolve
import json as _json
from pathlib import Path as _P
data = _json.loads(_P('/tmp/nb_tokens.json').read_text())
missing = [t for t in data['tokens'] if t not in D]
print('keys', len(D), 'html-blocks', nhtml, 'still-missing tokens', len(missing))
if missing:
    print('MISSING TOKENS:', missing)

# emit locale files
for lang in LANGS:
    rec = {}
    for ja, trans in D.items():
        v = trans.get(lang)
        if v is None or v == '':
            continue
        rec[ja] = v
    if lang == 'en':
        # en must have every key
        miss = [k for k in D if k not in rec]
        if miss:
            print('EN missing', len(miss), 'e.g.', miss[:8])
            # fill with a placeholder? better fail visible. Use Japanese as last resort? No - for html keys etc all should have en.
            for k in miss:
                # if only CJK provided by mistake, skip
                print('  ', k[:80])
    out = HERE / f'{lang}.js'
    body = 'NKI18N.add(%s,%s);\n' % (
        json.dumps(lang, ensure_ascii=False),
        json.dumps(rec, ensure_ascii=False, separators=(',', ':'))
    )
    out.write_text(body)
    print(f'wrote {out.name} keys={len(rec)} bytes={out.stat().st_size}')

STATE.write_text('D=' + repr(D) + '\nLANGS=' + repr(LANGS) + '\n')
print('state saved', len(D))
