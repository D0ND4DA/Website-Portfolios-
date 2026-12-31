# Website Portfolios

Portfolio site built with **Vite + React 19 + TypeScript**, **Tailwind CSS v4**, and
**Framer Motion v13**.

## Getting started

```bash
npm install
npm run dev      # dev server on http://localhost:5173
npm run build    # typecheck + production build to dist/
npm run preview  # serve the production build
npm run typecheck
npm test         # trading game engine tests
```

## The Pit (`/pit/`)

A futures trading game on its own page, in plain JavaScript modules with no dependencies.

| File | Role |
| --- | --- |
| `pit/engine.js` | Price simulator, order matching, account, scoring, indicators. No DOM. Campaign days and contract specs are the `LEVELS` and `MARKETS` tables at the top. |
| `pit/engine.test.js` | Engine tests (`npm test`). |
| `pit/chart.js` | Canvas candle chart with draggable orders, pan and zoom. |
| `pit/crowd.js` | The traders, drawn from live order flow, and the jacket list. |
| `pit/app.js` | Screens, controls, main loop. Progress is kept in `localStorage`. |

The chart carries the indicators from `trading/indicator_strategy.py`: VWMA 21/72, WMA 200, the
three MACDs with SMA signal lines, and Heikin Ashi candles with fills at real prices.
All prices and news are simulated.

## The motion system

Animation is centralised rather than scattered across components, so the whole
site shares one set of timings.

| File | Role |
| --- | --- |
| `src/lib/motion.ts` | Shared `Variants` and `Transition` presets — `fadeUp`, `fadeIn`, `scaleIn`, `stagger()`, `ease`, `snap`. |
| `src/lib/useMotionPreference.ts` | `useVariants()` swaps in inert variants when the visitor prefers reduced motion. |
| `src/components/Reveal.tsx` | `<Reveal>` and `<StaggerGroup>` — scroll-triggered entrances via `whileInView`. |
| `src/components/AnimatedText.tsx` | Word-by-word headline entrance, with the full string kept in the a11y tree. |
| `src/components/ScrollProgress.tsx` | Top progress bar from `useScroll` smoothed through `useSpring`. |

### Framer Motion features in use

- **`whileInView` + `viewport={{ once: true }}`** — sections animate in once as you
  reach them (`Reveal`, `StaggerGroup`).
- **Variant propagation and staggering** — parents drive children through
  `hidden`/`visible` states; see `stagger()` in `src/lib/motion.ts`.
- **`layoutId` shared layout** — the nav pill and the work-filter pill slide between
  tabs, and a project card's cover and title tween into the detail overlay
  (`ProjectCard.tsx` → `ProjectModal.tsx`).
- **`AnimatePresence`** — exit animations for the mobile drawer, the filtered project
  grid (`mode="popLayout"`), and the case-study modal.
- **`useScroll` + `useTransform`** — hero parallax, where the copy and the ambient
  gradient move at different rates.
- **`useMotionValueEvent`** — the nav background reacts to scroll offset without
  re-rendering on every frame.
- **`whileHover` / `whileTap`** — button and card affordances, using the shared
  `snap` spring.

### Accessibility

`useReducedMotion` is respected throughout via `useVariants`. Under
`prefers-reduced-motion: reduce`, entrance animations, parallax, and the scroll cue
are disabled while all content stays visible and interactive. The case-study modal
traps focus on open, closes on <kbd>Escape</kbd>, and restores body scroll on exit.

## Adding a project

Append an entry to `projects` in `src/lib/projects.ts`. `cover` is a two-stop
gradient; `tags` must be drawn from `categories` for the filter to pick it up.

## 21st.dev components (MCP)

`.mcp.json` wires the [21st.dev](https://21st.dev) MCP server into this project, so
Claude Code can search the 21st component registry and pull component source
directly into `src/components/`. It's a good fit here — 21st ships React +
Tailwind + shadcn components, which is exactly this stack.

The config holds **no secret**; it reads an env var:

```json
{
  "mcpServers": {
    "21st": {
      "type": "http",
      "url": "https://21st.dev/api/mcp",
      "headers": { "x-api-key": "${API_KEY_21ST}" }
    }
  }
}
```

### Finishing the connection

1. Grab a key at <https://21st.dev/settings/api-keys> (starts with `21st_sk_…`).
2. Export it, then start Claude Code from this directory:

   ```bash
   export API_KEY_21ST="21st_sk_…"   # add to your shell profile to persist
   claude
   ```

   Claude Code prompts once to approve the project-scoped server; `/mcp` shows it
   as connected.
`API_KEY_21ST` must be in the **process environment** — Claude Code expands
`${...}` in `.mcp.json` from the environment, it does not read a `.env` file.
(Vite's `.env` handling is separate and applies only to `import.meta.env` in
`src/`.) If the variable is unset, the server still loads but authenticates with
the literal string `${API_KEY_21ST}` and every call fails; `claude mcp list`
flags it as a missing-variable warning.

### Alternative: keep the key out of your shell too

Local scope overrides project scope, so you can register a personal copy that
wins over `.mcp.json` without touching the repo or exporting anything:

```bash
claude mcp add --transport http 21st https://21st.dev/api/mcp \
  --header "x-api-key: 21st_sk_…"
```

That writes to `~/.claude.json` under this project's path — private to you, never
committed. The committed `.mcp.json` still serves anyone else who clones the repo.

### Cloud sessions

Claude Code **cloud** sessions cannot hold this credential safely. Per the
[cloud environment docs](https://code.claude.com/docs/en/cloud-environments#set-environment-variables),
environment variables there are readable by anyone using the environment and
there is no secrets store — the docs say explicitly not to put API keys in them.
Use 21st.dev from local Claude Code instead.

If you accept that tradeoff anyway, note that a `.mcp.json` server's traffic goes
over the session network (unlike claude.ai connectors, which tunnel through
Anthropic), so the environment's network access must permit `21st.dev`.

Prefer the CLI? `npx @21st-dev/cli@latest login` stores a token in `~/.config/21st`
and `npx @21st-dev/cli@latest init --client claude --write` merges this same block
into `.mcp.json` without clobbering other servers.

> Note: `@21st-dev/magic` is superseded — it is now a thin compatibility proxy to
> the same endpoint configured above.

### What the server exposes

Verified against the live endpoint: **35 tools**. The ones that matter for this
project:

| Tool | Use |
| --- | --- |
| `search` | Search components, themes, and templates (metadata). **Free.** |
| `get_component` | Pull a component's full source + demo. **Metered.** |
| `get_theme` | Fetch a theme's `:root` / `.dark` CSS tokens. Free. |
| `search_logo` | Brand/UI SVG logos from svgl.app. Free, no login. |
| `generate` / `iterate_generation` / `get_take` | Generate UI from a prompt, then refine a variant. |
| `get_usage` | Current tier and remaining daily quota. |

Search and metadata calls are free; retrieving component **code** is the metered
action. Free accounts get a small daily allowance — check it with `get_usage`.

Because 21st components are React + Tailwind + shadcn, pulled-in code drops into
`src/components/` with little adaptation. Keep animation on the shared vocabulary
in `src/lib/motion.ts` rather than whatever timings a fetched component ships
with, so the page stays one system.
