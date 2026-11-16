# Docs

Render the PDFs from the repo root (needs pandoc and xelatex):

```shell
pandoc docs/REQUIREMENTS.md -o docs/Requirements_Group3_V3.pdf --pdf-engine=xelatex -V mainfont="Cambria" -V monofont="Consolas"
pandoc docs/PLAN.md -o docs/Plan_Group3.pdf --pdf-engine=xelatex -V mainfont="Cambria" -V monofont="Consolas"
```

`Requirements_Group3.pdf` (V1, 9 Nov) and `Requirements_Group3_V2.pdf` are older versions kept for reference; do not
overwrite them.
