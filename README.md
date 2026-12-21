<p align="center">
  <img src="./docs/hero-banner.png" alt="COYOTE // OS Nomad Armored Cockpit Hero Banner" width="100%" />
</p>

<h1 align="center">COYOTE // OS</h1>

<p align="center">
  <strong>A browser-based Nomad armored cockpit, 3D CrystalDome optical feed, procedural Web Audio synth engine, and tactile mechanical Cyberdeck.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=three.js&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Web_Audio_API-Procedural_DSP-f59e0b?style=for-the-badge" alt="Web Audio DSP" />
</p>

---

## Why I Built This (Straight Outta the Badlands)

Look, choom—this whole rig started as a late-night **passion project**. I've always been obsessed with two things: the chunky, battle-scarred **CrystalDome** cockpits inside Nomad rides tearing through the Badlands outside Night City, and the stupidly satisfying acoustic *thock* of a custom mechanical keyboard.

So instead of picking one, I bolted them together like an Aldecaldos techie wiring up salvaged Militech chrome in a dusty garage. **COYOTE // OS** is my love letter to the world of Cyberpunk—zero bloated frameworks, zero external `.mp3` files, zero paid APIs, and no corporate Arasaka ICE locking you out. Everything you see and hear is synthesized live in your browser.

---

## Preem Chrome & Features

- **3D CrystalDome Optical Feed (`Three.js`):** Starts powered down behind solid matte-black armor shutters. Flip the **IGNITION** switch (or slam `Enter`), listen to the CHOOH2 turbine spool up, and watch the endless wireframe Badlands highway, overhead highway gantries, Night City skyline monoliths, and retro cyber-sun flicker to life.
- **Tactile 65% Mechanical Cyberdeck:** Every keystroke on your actual physical keyboard depresses the corresponding key on the dash in real time—complete with homing bars on `F` and `J` and **100% procedural Web Audio switch acoustics** (`THOCK`, `CLICKY`, and `RETRO`).
- **Hot-Swappable Modular Dashboard Bays:** Swap hardware modules on the fly with a quick glitch-reboot flicker:
  - **Left Bay:** Live sweeping **LIDAR Radar**, **Tachometer / RPM Boost Cluster**, or a top-down **Armored Chassis Diagnostics** schematic.
  - **Right Bay:** Live **CLI Command Terminal** (with `Up`/`Down` command history), a **3-Station Procedural Synthwave Radio** (*98.7 Body Heat FM*, *103.5 Morro Rock*, *88.1 Night FM*) with a live FFT spectrum visualizer, or a **Tactical Target Lock-On Scanner** tracking Raffen Shiv, Militech convoys, Kang Tao AVs, and Arasaka drones.
- **Physical Dashboard Toggle Rail:** Smash **OVERDRIVE** (widens FOV, triggers warp streaks, cranks the CHOOH2 turbine to 228 MPH), fire an **EMP PULSE**, toggle **ACID RAIN**, or drop into **STEALTH** mode to mask your thermal signature.

---

## Faction Chassis Kits

Need to swap your vibe before rolling past a Night City border checkpoint? One click (or terminal daemon) completely overhauls the CrystalDome shaders, HUD typography, and keycap backlighting:

<p align="center">
  <img src="./docs/factions-preview.png" alt="Faction Chassis Kits — Aldecaldos, Arasaka, Netrunner" width="100%" />
</p>

| Kit | Affiliation | Aesthetic & Vibe |
| :--- | :--- | :--- |
| **`ALDECALDOS`** | Nomad Clan | Dusty amber phosphor, rugged Badlands gunmetal, built for outrunning Wraiths. |
| **`ARASAKA`** | Megacorp | Surgical crimson telemetry, obsidian carbon panels, zero-mercy corpo precision. |
| **`NETRUNNER`** | Deep Net | Acid cyan & ultraviolet optics straight from behind the Blackwall. |

---

## Under the Hood (Systems Architecture)

No ripperdoc required to read this codebase—I kept the architecture clean, modular, and strictly typed so any netrunner can jack in and mod it:

<p align="center">
  <img src="./docs/systems-blueprint.png" alt="COYOTE // OS Systems Architecture and Signal Flow" width="100%" />
</p>

```text
coyote-os/
├── docs/                           # README visual assets
├── src/
│   ├── audio/
│   │   └── synthEngine.ts          # 100% procedural Web Audio DSP (switches, V8 loop, radio, EMP)
│   ├── components/
│   │   ├── CoyoteCockpit.tsx       # Main rig state, focus-safe keyboard pipe, toggle rail
│   │   ├── CrystalDomeCanvas.tsx   # Three.js Badlands world, gantries, acid rain & HUD overlay
│   │   ├── CyberdeckKeyboard.tsx   # Interactive 65% ANSI mechanical deck with homing bars
│   │   └── DashboardBays.tsx       # Hot-swappable Left (Radar/Cluster/Diag) & Right (Term/Radio/Target) bays
│   ├── types.ts                    # Theme kits, radio stations, bogeys & telemetry types
│   ├── App.tsx
│   └── main.tsx
└── package.json
```

---

## Terminal Daemon Commands

Once ignition is live, just start typing directly on your keyboard and hit `Enter` to execute daemons on the Cyberdeck:

| Command | Effect |
| :--- | :--- |
| `help` | Lists all available onboard daemons |
| `overdrive` / `nitro` | Engages CHOOH2 boost injectors (228 MPH + FOV warp + speed streaks) |
| `cruise` | Drops back to Badlands cruising speed |
| `scan` / `ping` | Fires a LIDAR radar sweep across Sector 09 |
| `emp` | Discharges an electromagnetic countermeasure pulse |
| `rain` | Toggles Night City acid rain front |
| `stealth` | Masks thermal signature and dims optical output |
| `radio` | Toggles the procedural Synthwave radio deck |
| `aldecaldos` / `arasaka` / `netrunner` | Hot-swaps the active Faction Chassis Kit |
| `thock` / `clicky` / `retro` | Switches the mechanical key acoustic synthesis profile |
| `status` | Prints live telemetry summary |
| `cls` / `clear` | Wipes the terminal buffer |
| `shutdown` | Cuts ignition and seals the CrystalDome shutters |

---

## Jacking In (How to Run Locally)

Make sure you've got **Node.js (v18+)** installed on your rig, then fire up your terminal:

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/coyote-os.git

# 2. Enter the garage
cd coyote-os

# 3. Install dependencies
npm install

# 4. Boot the dev server
npm run dev
```

Open the local URL Vite prints out (usually `http://localhost:5173`), flip the **IGNITION** switch, turn up your speakers, and burn some chrome.

### Production Build

```bash
npm run build
npm run preview
```

---

<p align="center">
  <em>"Never fade away." &mdash; Built with too much caffeine, TypeScript, and pure Badlands stubbornness.</em>
</p>
