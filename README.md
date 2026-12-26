# Minimalist Rules for TRMNL

Shows one short rule about owning less, with a line drawing, on a [TRMNL](https://trmnl.com) e-ink display.
Fifty rules in English, French and Dutch.

## Options

| Option | Choices |
|---|---|
| New rule every | hour, day, week (Monday), month |
| Language | English, Français, Nederlands |
| Second language | none, or any of the three, shown together with the first (not in the quarter-screen layout) |
| Show illustration | on, off |

Rules change on the clock of your TRMNL account's time zone and come round again after all fifty.

## Install

1. Download [minimalist-rules.zip](https://github.com/tngvndrm/trmnl-minimalist-rules/releases/latest/download/minimalist-rules.zip). GitHub's green Code > Download ZIP button gives a different file that TRMNL can't import.
2. In TRMNL, open Private Plugin, choose **Import new** and pick the zip.
3. Set the options and add it to your playlist.

## Change the rules

Edit `decluttering_rules.json` and push. TRMNL reads the file through jsDelivr, which can take up to a day to show a change.
Titles fit up to 40 characters and texts up to 140. `glyph` is the name of a drawing in `src/shared.liquid`.

## Develop

- Preview: `docker run --rm -p 4567:4567 -v "$PWD:/plugin" trmnl/trmnlp serve`, then open http://localhost:4567
- Package: `zip -j minimalist-rules.zip src/*`
- Test: `node --test tests/transform.test.mjs`

`src/transform.js` runs on TRMNL and returns only the current rule. TRMNL skips redrawing when a plugin's data is unchanged, so the rule has to be picked there and not in the templates.
