---
title: "Project 3 – Working Plan"
subtitle: "Group 3, WS 2026/27 – companion to Requirements V3"
date: "16 Nov 2026"
geometry: margin=2.2cm
fontsize: 10pt
colorlinks: true
---

This is the working plan: what exists, what is decided, and what happens in which week. Requirements, decisions
and task definitions (T0–T15, D1–D7) are in [REQUIREMENTS.md](REQUIREMENTS.md). Task numbers here refer to that
document.

# 1. Where we are (16 Nov 2026)

| Area | State |
|--------------|--------------------------------------------------------------|
| Direction | One keyboard in one body: full QWERTZ, about 50 keys, 24 mm target pitch, curved rows, fixed right-thumb cluster |
| Team agreement | **Open.** V3 is ready to send (section 7); answer requested by Fri 20 Nov |
| User | Tried the printed, unwired H3A board. Finding: layout unfamiliar, wants normal QWERTZ positions |
| In hand | Raspberry Pi Pico (RP2040, headers, micro-USB), more than 30 Choc V1 switches, 3D printer access |
| To order | About 25 Choc V1 switches, 60 diodes 1N4148, wire, M2 screws |
| CAD | V0–V6 exist but none matches the new direction. Reused: `hardware/common/` (switch, cap, plate cutout), keyguard and palm rest idea from V2/V4 |
| Firmware | QMK `h3a` and `h3a_5x4`; one-shot modifiers and Edit layer are written. Nothing has run on hardware |
| Repo | No LICENSE; `.idea/`, `__pycache__/`, `*.bak` still tracked; duplicates in the repo root |

# 2. How we got here

| Date | Step |
|---------|----------------------------------------------------------------|
| 20 Oct | H3A layout (Half-QWERTZ, frequency pairs) chosen from a movement model; first CAD on Cherry MX |
| 31 Oct | Choc V1 versions V0–V4: keyguard, big keys 5×4, dished caps, one-finger board |
| Nov | V5 split left, V6 palm rest with thumb module and PCB plan |
| 8 Nov | Repo restructured; Requirements V1: macro pad plus two-hand keyboard, web configurator and flasher |
| 16 Nov | Requirements V2 from the team: one integrated keyboard with normal and mirrored layout; configurator optional |
| 16 Nov | User feedback and review lead to V3: full QWERTZ, no Mirror, one curved body with larger keys |

# 3. Open before the start

| # | Question | Who answers | Needed by |
|---|------------------------------------------|-------------|-----------|
| 1 | Does the team accept V3 and the decisions D1–D7? | all | Fri 20 Nov |
| 2 | Which person is Inf-1, Inf-2, Med-1, Med-2? | all | Fri 20 Nov |
| 3 | Do the others take T1, T2, T3, T6, T12, T13, T14 completely? | Inf-2, Med-1, Med-2 | Fri 20 Nov |
| 4 | Can the user meet in W1, before 20 Dec, in the break and on 4 – 5 Jan? | Med-1 or Med-2 | Fri 27 Nov |
| 5 | Key pitch, cap size, arc radius, tilt, thumb position | the user, in T1 | W1 |

# 4. Week by week

| Week | Dates | Goal | Tasks | Gate at the end of the week |
|----|-----------|------------------|---------|------------------------------|
| W0 | 16 – 29 Nov | Agree, order, prepare the first session | T0, T1a, T1b | Parts ordered, test pieces printed, session dates booked |
| W1 | 30 Nov – 6 Dec | User session and measurements | T1, T2, T3, T4, T5 | Pitch, curve and thumb position are numbers; baseline recorded |
| W2 | 7 – 13 Dec | Freeze layout and geometry; CAD and firmware | T5, T6, T7, T9 | Keymap approved; CAD segments ready; matrix test with loose switches passes |
| W3 | 14 – 20 Dec | Build iteration 1 | T7, T8, T9, T10, T12 | The user has typed on the complete keyboard; change list written |
| W4 | 21 – 27 Dec | Break: light work | T11 | Changed parts reprinted |
| W5 | 28 Dec – 3 Jan | Break: finish iteration 2 | T11 | Final keyboard assembled and working (Sun 3 Jan) |
| W6 | 4 – 10 Jan | Evaluate, document, prepare the talk | T13, T14, T15 | Evaluation report Thu 7 Jan; rehearsal Fri 8 Jan; all ready Sun 10 Jan |
| W7 | 11 – 15 Jan | Present and release | T15, T14 | Presentation Mon 11 Jan; final release Fri 15 Jan |

**Fixed dates:** Wed 16 Dec decision flat or curved for iteration 1 · Sun 20 Dec iteration 1 with the user ·
Sun 3 Jan final keyboard · Mon 4 – Tue 5 Jan evaluation (6 Jan is a public holiday) · Mon 11 Jan 09:00
presentation, HF 9904.

# 5. Technical path (firmware, CAD, electronics)

In order. Each step ends with a check.

## W0 (now)

1. Send V3 and the message in section 7 to the team.
2. Order the parts (T1a).
3. Model one parametric test strip: five Choc cutouts, keyguard, pitch as parameter. Print it at 19, 21.5 and
   24 mm with matching caps. *Check:* switches clip in, caps do not touch the guard.
4. Model one row segment with arc radius and tilt as parameters. Print two variants. *Check:* neighbouring caps
   do not collide at the tighter radius.
5. Flash the Pico with any QMK build and short two matrix pins with a wire. *Check:* a character appears on the PC.
   This proves the toolchain before any soldering.

## W1

6. Write the pin map and wiring diagram for 5 rows × 11 columns (T4): rows GP0–GP4, columns GP5–GP15.
7. Join the session if possible; take the measurements home as CAD parameters (T5).
8. Print the layout at full size on paper and check it against her reach. *Check:* signed off by Med-1.

## W2

9. New QMK keyboard definition and QWERTZ keymap; copy the one-shot modifiers and the Edit layer from
   `software/h3a_qmk/keyboards/h3a_5x4/keymaps/one_finger/keymap.c` (T9). *Check:* it compiles and the UF2 enumerates.
10. CAD V7 in `hardware/versions/7_qwertz_curved/`: segments, thumb cluster, keyguard, palm rest, Pico mount (T7).
    *Check:* no interference in the assembly; every segment fits the print bed.

## W3

11. Wed 16 Dec: if the height curve is not finished, print the flat version with arc rows.
12. Print, hand-wire row by row, run the matrix test after each row (T8). *Check:* all keys register.
13. Flash, assemble, test with the user by Sun 20 Dec (T10).

## W4–W5

14. Work through the change list only (T11). No new features.

## W6–W7

15. Deliver photos, wiring diagram, print settings and the UF2 for the build guide (T14). Prepare the live demo (T15).

# 6. Order list

| Part | Quantity | Note |
|--------------------------|----------|------------------------------------------|
| Kailh Choc V1 switch | 25 | With the 30 in hand: about 50 needed plus spares |
| Diode 1N4148 (through-hole) | 60 | One per switch plus spares |
| Wire, 0.2 – 0.25 mm², two colours | 10 m each | Rows and columns in different colours |
| M2 self-tapping screws, 6 and 10 mm | 30 each | Segments, keyguard, Pico mount |
| Micro-USB cable | 2 | One spare for the demo |
| Filament | 1 kg | Body, keyguard, caps, two iterations |

The switch type (force) can still change after T1; check before ordering whether she wants lighter or heavier keys
than the ones in hand.

# 7. Message to the team (to send with V3)

> Hallooo! Danke für V2, die Richtung passt für mich: eine Tastatur, Web-Konfigurator nur als "Could".
>
> Ich habe darauf aufbauend eine V3 gemacht (PDF im Anhang). Die wichtigsten Änderungen:
>
> - **Volles QWERTZ statt gespiegeltem Layout.** Die Nutzerin hat das gedruckte Board ausprobiert und fand das
>   Layout ungewohnt; sie möchte die normalen Tastenpositionen. Das Umschalten zwischen zwei Layouts fällt damit weg.
> - **Ein Gehäuse**, mit festem Tastenblock für den rechten Daumen auf der rechten Seite.
> - **Größere Tasten und gebogene Reihen**, damit sie mit einem Finger besser trifft und weniger weit greifen muss.
> - Pico und 30 Switches sind schon da; ich bestelle diese Woche die restlichen Teile.
>
> Der Nachteil: Das Board wird breiter (ca. 26 cm), und das gebogene Gehäuse ist neues CAD. Deshalb drucke ich vorab
> Teststücke in drei Tastengrößen, damit sie beim ersten Termin selbst wählen kann.
>
> Was ich von euch bräuchte, **bitte bis Freitag, 20.11.**:
>
> 1. Seid ihr mit V3 einverstanden, vor allem mit den Entscheidungen D1–D7 auf Seite 3?
> 2. Wer ist Inf-2, Med-1 und Med-2? Firmware, CAD und Elektronik liegen aktuell bei mir. Nutzeranalyse (T1),
>    State of the Art (T2), Repo-Cleanup (T3), Evaluation (T12/T13) und Doku (T14) müssten bitte komplett bei euch
>    liegen, sonst geht es sich zeitlich nicht aus.
> 3. Kann jemand mit der Nutzerin Termine fixieren: erste Dezemberwoche, vor dem 20.12. und am 4./5. Jänner
>    (der 6. ist Feiertag)?
>
> Wenn bis Freitag kein Einwand kommt, bestelle ich und starte mit den Teststücken.

# 8. Documents

| File | Content |
|--------------------------------------|------------------------------------------------|
| `docs/REQUIREMENTS.md`, `Requirements_Group3_V3.pdf` | Current requirements, decisions and tasks (V3) |
| `docs/PLAN.md`, `Plan_Group3.pdf` | This plan |
| `docs/Requirements_Group3_V2.pdf` | V2 from the team (integrated keyboard, mirrored layout) |
| `docs/Requirements_Group3.pdf` | V1 (macro pad plus two-hand keyboard) |
| `docs/H3A_Project_Summary.md` | Earlier H3A layout study and Cherry MX stack; background only |
| `docs/learnings/` | Choc V1 stack-up (still valid), layout options V0–V6 (background), SolidCraft workflow |

Render the PDFs from `docs/`:

    pandoc REQUIREMENTS.md -o Requirements_Group3_V3.pdf --pdf-engine=xelatex -V mainfont="Cambria" -V monofont="Consolas"
    pandoc PLAN.md -o Plan_Group3.pdf --pdf-engine=xelatex -V mainfont="Cambria" -V monofont="Consolas"
