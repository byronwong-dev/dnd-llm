# Realm of the Model

A story-driven fantasy RPG that runs a multi-agent LLM pipeline entirely in your browser — no server, no API key. The right panel makes the orchestration visible: watch three agents hand off work in real time, see memory get compacted when the context window fills, and track token usage turn by turn.

Built as a portfolio project demonstrating in-browser LLM inference, multi-agent orchestration, and context window management.

---

## How it works

Three agents run sequentially each turn, all sharing one in-browser WebLLM engine:

1. **Story Agent** — Game Master. Receives world state + history, streams narration to the screen, emits scene description and quick actions.
2. **Scene Agent** — Map generator. Takes the scene description and produces a 20×12 ASCII grid with a color palette.
3. **Memory Agent** — Triggered when the conversation history hits ≥70% of the selected model's context window. Compacts history into a structured summary so the game can continue indefinitely.

The right panel shows a live DAG of the workflow, per-agent status cards, a memory timeline with compaction markers, and a Recharts token graph.

Game state and story summaries are persisted to `localStorage`, so you can pick up where you left off after closing the tab.

---

## Tech stack

| Layer | Library / Tool |
|---|---|
| Framework | React 19 |
| Language | TypeScript |
| Build tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| In-browser LLM | [@mlc-ai/web-llm](https://github.com/mlc-ai/web-llm) |
| Charts | Recharts |
| Runtime | Node.js 22.15+ (via asdf) |

### Browser requirements

WebLLM uses **WebGPU** for inference. You need:
- Chrome 113+ or Edge 113+ (WebGPU enabled by default)
- ~2–6 GB of free VRAM / unified memory depending on the chosen model
- Models are downloaded once and cached by the browser

---

## Run locally

**Prerequisites:** Node.js 22.15+ and npm. If you use [asdf](https://asdf-vm.com), the `.tool-versions` file pins the correct version automatically.

```bash
# Install the correct Node version (asdf users)
asdf install

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

On the right panel, select a model and click **Load**. The model downloads on first use (~1.6–5 GB depending on choice) and is cached in the browser for subsequent runs.

---

## Available models

| Model | Context | Download size |
|---|---|---|
| Llama 3.1 8B Instruct | 8 192 tokens | ~5 GB |
| Phi 3.5 Mini | 4 096 tokens | ~2.2 GB |
| Gemma 2 2B (default) | 4 096 tokens | ~1.6 GB |
| Mistral 7B v0.3 | 8 192 tokens | ~4.5 GB |

Start with **Gemma 2 2B** for the fastest first-load experience.

---

## Deployment

The project builds to a fully static `/dist` folder — no server required.

### Build

```bash
npm run build
```

Output goes to `dist/`. You can verify it locally with:

```bash
npm run preview
```

### GitHub Pages

1. Push the repo to GitHub.
2. In your repo settings → **Pages**, set the source to **GitHub Actions**.
3. Add `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22.15.0'
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
      - id: deploy
        uses: actions/deploy-pages@v4
```

### Netlify

Drop the `dist/` folder into [app.netlify.com/drop](https://app.netlify.com/drop), or connect the repo and set:

- **Build command:** `npm run build`
- **Publish directory:** `dist`

No other configuration needed — the `base: './'` in `vite.config.ts` ensures all asset paths are relative.

### Vercel

Import the repo on [vercel.com](https://vercel.com). Vercel auto-detects Vite. Override if needed:

- **Build command:** `npm run build`
- **Output directory:** `dist`

---

## Project structure

```
src/
├── agents/
│   ├── storyAgent.ts      streaming Story Agent + JSON retry
│   ├── sceneAgent.ts      Scene Agent (map generation)
│   ├── memoryAgent.ts     Memory Agent (compaction at ≥70% ctx)
│   └── orchestrator.ts    sequential turn flow
├── components/
│   ├── game/              GamePanel, ANSIMap, StoryLog, PlayerInput
│   └── dashboard/         EnginePanel, DAGFlow, AgentCard,
│                          MemoryTimeline, MetricsGraph, StatPills
├── hooks/
│   ├── useGameState.ts    world state reducer + localStorage
│   ├── useEngine.ts       WebLLM engine lifecycle + stats
│   └── useMetrics.ts      per-agent status, turn history
└── lib/
    ├── webllm.ts          MLCEngine singleton + model list
    ├── worldState.ts      typed state shape + reducer actions
    ├── tokenCounter.ts    token estimation + 70% threshold
    ├── persistence.ts     localStorage helpers
    └── prompts.ts         system prompts with JSON schemas
```
