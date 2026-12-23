# The Laugh - source

`build.py` turns `content/` (markdown parts, source tables and JSON data) into the static site at the repo root.

    LAUGH_REPORT=src/content LAUGH_OUT=. STRICT=1 python3 src/build.py
    LAUGH_OUT=. python3 src/og.py <source count>

Footnotes are `[^key]` in the parts; keys map to URLs in `content/frag/*-sources.tsv`.
Datasets (`*-sitcoms.json`, `*-rooms.json`, `*-studies.json`, `*-laughs.json`) become /sitcoms/, /rooms/, /studies/ and /laughs/, each also published as JSON.
The hub's laugh machine lives in `app.js` (voices and claps made with Web Audio, an audience on a canvas) and `style.css` (`.lf`).
