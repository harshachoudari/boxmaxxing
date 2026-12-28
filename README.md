# BoxMaxxing — AI Boxing Coach & 30-Day Fight Camp

An interactive shadow boxing web app featuring a personalized adaptive 30-day fight camp, a real-time 3D boxer coach with Teach Mode and muscle highlights, on-device form review with timestamp-pinned coach notes, city/friends/world weekly leagues, crews, XP/streaks/badges, and BoxMaxxing Pro plans.

## Features

- **Meet Your Corner (Adaptive 30-Day Fight Camp)**
  - Personalized camp generation based on goal, experience (`Never Thrown a Punch`, `Coming Back`, `Fight-Fit`), stance (`Orthodox` / `Southpaw`), weekly schedule (`3–6 days/wk`), starting pace, and home city.
  - Structured daily missions (**Warm-Up → Technique → Combos → Burnout**), built-in **Week 3 Recovery & Sharpening Week**, and Day 30 Title Fight.
  - Retunes upcoming days after each Corner Check-In using effort (RPE), recovery state, and clean punch rate.

- **Real-Time 3D Coach & Teach Mode**
  - Articulated Three.js boxer inside a championship boxing ring with orbit/zoom controls and Orthodox/Southpaw mirroring.
  - 10 core techniques (`1`–`6`, Slip Left/Right, Roll, Step & Pivot) and 16 progressive combinations unlocked as you level up.
  - Slow-motion speed (`0.2x`–`1.0x`), step-by-step phase breakdown (`Guard`, `Load`, `Drive`, `Impact`, `Return`), camera presets (`Front`, `Side`, `Rear`, `Top`, `Orbit`), and front/back glowing muscle highlights.

- **Live Shadow Boxing Workout Player**
  - Round timer, live combo callout rail synced with the 3D Coach, pace switcher (**Light / Steady / Sharp / Beast**), punch/PPM/calorie counters, and Web Audio boxing bell, 10-second clapper, punch snaps, and optional browser voice cues.

- **Review Your Form (Local, Privacy-First)**
  - Record via webcam (`MediaRecorder` + on-device canvas motion detection), upload a local video, or explore the interactive demo round replay.
  - Clickable timestamp-pinned coach notes on the timeline scrub bar plus custom note pinning.
  - Raw video never leaves your device — only coaching metadata (scores and pinned notes) is stored locally.

- **City, Friends & World Leagues + Crews**
  - Weekly leaderboards and live City vs City total punch battles.
  - Create a crew, share one-click invite links (`?invite=CODE&crew=NAME`), or join by code.

- **Progression, Streaks & Badges**
  - Tier ladder (`Rookie` → `Hall of Fame`), XP & leveling, 30-day consistency heatmap, Personal Bests, session trend chart, and 14 badges.

- **BoxMaxxing Pro Plans (Demo Mode)**
  - Preview Monthly, Annual (7-day trial), and Corner Founder plans with local demo activation.

## Tech Stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS v4
- Three.js
- Lucide React
- Web Audio API & SpeechSynthesis API

## Getting Started

```bash
pnpm install
pnpm dev
```

Build & lint:

```bash
pnpm build
pnpm lint
```

## License

Private / personal project unless specified otherwise.
