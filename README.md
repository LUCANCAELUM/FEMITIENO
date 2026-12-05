# FEMITIENO (Web)

FEMITIENO is a privacy-first, local-first web application for understanding menstrual cycles, fertility, pregnancy, and postpartum recovery, ported from the original Flutter project (`LUCANCAELUM/FEMITIENO`).

## Core Principles

1. **Your data stays with you.** All entries, preferences, pregnancy records, and correction history are stored locally in your browser's `localStorage`. There is no account, no analytics, no advertising, and no remote server.
2. **Honesty about uncertainty.** Every field offers a "Not sure" or "Prefer not to say" choice, predictions are always ranges with stated confidence (`cycle-est-1.0.0`), and estimates explain what shaped them.
3. **Education, not diagnosis.** FEMITIENO is a tracker and educational guide. It cannot diagnose conditions, confirm pregnancy, act as contraception, or assess emergencies.

## Features

- **Today**: Cycle estimate summary, "Why am I seeing this?" breakdown, quick logging chips, 1-minute guided check-in, Data Quality Coach, Pregnancy mode, and offline Emergency guidance.
- **Cycle**: Interactive monthly calendar, cycle history and length bar charts, BBT/LH/mucus fertility chart with accessible table view, and the Insights hub (Confidence Map, Pattern Detective, Life Events, Body Literacy Simulator, What-if Learning Lab, and Reproductive Health Passport).
- **Learn**: 12 educational lessons with content-governance badges, interactive quizzes (multiple-choice, true/false, scenario, matching), Myth vs. Fact cards, and a glossary.
- **Companion (MIRA)**: Animated 3D canvas orb avatar with viseme lip-sync, offline lesson lookup, local red-flag detection, chart narration preview, and optional browser speech output/input.
- **Profile**: Light/Dark/System themes (Ivory, Plum, Coral, Teal / Navy palette), English & Kiswahili (draft) localization, Privacy Shield (discreet mode, hide sexual/contraception fields), sample data loader, BBT CSV import, partner summary builder, Health Passport export, local JSON backup/restore, and full local data deletion.

## Running Locally

```bash
npm install
npm run dev
```

The dev server runs on port `3000`.
