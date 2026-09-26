<!-- synced from splain@21f9096 CHANGELOG.md — edit THERE, then re-run bin/sync-docs.sh -->

# Changelog

Splain is **pre-release**: nothing has been tagged, so everything lives under
Unreleased. Entries are grouped by capability rather than date — the goal is that a
newcomer can read this top to bottom and know what exists and how proven it is.
(Suites at last update: package Pest 112 · vitest 72 · browser e2e 40 Playwright tests · host
integration 20+ — all run by CI on every push, across PHP 8.3/8.4 × Filament v3/v4. The
Studio's own tests live with the Studio, in the separate `splain/pro` package.)

## [Unreleased]

### Playback (free)
- The overlay engine: driver.js spotlight walkthroughs and page tours over the host's
  real UI — decision branches, modal-scoped steps, completion controls (`advance_on`),
  cross-page hand-off with resume, and a diagnosability ring buffer
  (`window.Splain.log`).
- Reveal-driven anchoring: when a step's target lives behind a tab, a row/action
  dropdown, or a modal, the step lists the trigger(s) to open first and the engine
  clicks its way in before spotlighting — server-rendered (Livewire) and client-side
  (Alpine) panels alike, nesting included. The reveal chain is idempotent: a panel
  that's already open is skipped rather than toggled shut.
- Morph resilience: driver.js decorates the live DOM at runtime, so a Livewire
  re-render (a poll, an event, a websocket reconnect) would otherwise strip the
  spotlight mid-step. The engine re-asserts the current step's highlight after a
  morph — on both tours and walkthroughs — so a guide can't silently go dark on a
  re-rendering page.
- Host-native skin: the launcher and popovers wear the host app's own Filament
  classes and palette (verified on three different design systems).
- Privacy Mode: blur/block masks for demos and screen recordings — explicitly a
  presentation aid, not a security control.
- Framework-agnostic core proven: the engine runs with zero Filament/Livewire via the
  standalone adapter (`SplainStandalone.mount`), browser-verified incl. decision
  branching (`examples/standalone/`).
- Filament v3, v4 **and** v5 in the constraint (`^3.3 || ^4.0 || ^5.0`, Livewire 3 or 4); the CI
  matrix runs the PHP suite on all three majors at both their floor (`--prefer-lowest`)
  and latest on every push, the workbench e2e drives the playback card + launcher in a
  real browser on each, and the package has been installed from scratch — docs steps
  1–5 — and a walkthrough played end to end on a virgin app of every major (v5: Filament
  5.8 · Laravel 13 · Livewire 4). Reveal-driven steps, tours and Privacy Mode are
  browser-verified on v3/v4 hosts and not yet exercised on v5 (see Known limits).

### Authoring & trust (free core, Studio pro)
- Guides are JSON with a validator (`ValidateGuide`) shared by CLI, Studio, and
  playback — what the checker validates is literally what plays (`GuideSegments`).
- `splain:check` — structural validation + review debt; `--strict` gates on warnings.
- `splain:check --drift` — the anchor gate in CI: fails the build when a
  code change deletes/renames a `data-splain` marker any guide depends on (all
  selector sites, compound selectors included). When a marker is emitted dynamically
  (interpolated into the template) a source scan can't confirm it, so instead of a
  false "rotted" the gate stays strict but points the author at the fix — declare the
  literal in the array feeding the template. Recipe + GitHub Action in
  `docs/ci.md` / `examples/ci/`.
- Guides-as-code round trip: `splain:export` (canonical, byte-stable on any DB) and
  `splain:import` (validates, lands drafts, never demotes a published guide).
- The Studio (pro): guide inventory with live check results, on-page design mode,
  review inbox, and a publish gate requiring zero errors, zero open flags, and a
  named human sign-off. The attestation affirms **workflow truth** — "how this task
  is really done here, not just a path the interface allows."

### Onboarding tracks & progress
- Tracks: ordered guide paths (free data + learner checklist with next-step);
  server-side progress: durable cross-device completion, **off by default**, storing
  a pointer to the host's user — never a copy of PII, no sync timestamps.
- Pro: visual track builder, assignment, and the onboarding completion report
  (aggregate by default; per-person double-gated — employee-monitoring caution).
- Erasure + retention commands (`splain:progress:forget` / `:prune`).
- Offline-safe recording: completions drop a pending marker until the server
  confirms persistence; unconfirmed ones re-sync on a later visit as dateless
  self-attested rows (never forged timestamps) — a network blip can't silently
  diverge the learner's ✓ from the admin report.

### Introspection & generation
- `splain:introspect` — leak-safe, source-text-only reading of the host's surfaces:
  routes, stable anchors, columns, fields, actions, confirmation flows (follows
  `table()`/`form()` delegation).
- `splain:suggest` — deterministic coverage-gap report: which pages have no guide,
  ranked by transparent code-derived signals.
- Generation (free, **bring-your-own model**): `splain:generate` runs the host's model
  through a validator-in-the-loop and a mechanical anchor flagger; drafts land
  unpublished with `needs_review` flags. Reference OpenAI-compatible adapter binds
  only when the host configures endpoint+key+model (fully-local endpoints supported);
  Splain ships no key and no default endpoint.

### Developer experience
- `splain:doctor` — one-shot install diagnostics (tables, asset freshness, panel
  registration, guide health, config warnings) with deploy-safe exit codes.
- Strict-CSP support: nonce propagation across every emitted/injected element
  (Laravel `Vite::useCspNonce()` picked up automatically), proven by a CI harness.
- RTL hosts: the launcher chrome anchors with logical properties and mirrors
  cleanly under `dir="rtl"` (browser-verified on two engines, Chromium and WebKit).
- Static analysis in CI: Larastan (level 6) + `tsc --noEmit`; browser e2e across
  chromium, mobile-chromium (touch), and webkit, incl. an axe-core WCAG AA audit.

### Engineering
- Arch fences (Pest): the core is framework-agnostic; nothing in this package may
  import the Studio or its version-split hub (which live in the separate `splain/pro`
  package) — the commercial boundary is enforced as architecture, and the free suite
  passes with no pro code present.
- Generation is an optional leaf: with no `splain.generation.*` config it binds
  nothing, and the rest of the package never depends on it.
- CI: the full PHP 8.3/8.4/8.5 × Filament ^3.3/^4.0/^5.0 grid at latest, each major at its floor, plus two
  Laravel 11 legs (Filament 3 and 4 — the declared floor of the Laravel range, which no
  other leg reaches because 11 is EOL and Composer blocks it by default), the Pest suite
  on MySQL 8.4 / MariaDB 11.4 / PostgreSQL 16 + 17, + Pint + esbuild + vitest + headless
  Playwright e2e with the workbench host on every Filament major.
- Workbench: a package-owned runnable Filament host (`bin/serve-workbench.sh`) that
  CI drives end-to-end — the real playback card against live Livewire. Its first boot
  caught two shipped bugs no other harness could see. (The Studio's design-mode
  edit→save→persist e2e moved to `splain/pro` with the Studio.)
- Bundle-size budgets (`npm run budget`, chained onto every build): the free
  playback payload stays ~12 KB gzipped over the wire.
- Four proving grounds: a production-shaped host (Filament v3 + MySQL), a virgin
  v3 app, a virgin v4 app, and the CI-driven workbench.

### Known limits (honest scope)
- Licensed **Apache-2.0** (`LICENSE`), but no public tag and not on Packagist yet.
- Filament v5: the PHP suite passes at floor + latest in CI, the workbench e2e runs on a
  real v5 panel every push, and a clean install + walkthrough (launcher → spotlight →
  Next → Done) is verified on a virgin v5 app. Not yet exercised on v5: reveal-driven
  steps (tabs, dropdowns, modals), tours, and Privacy Mode — those are verified on v3/v4.
- Drift-checking verifies literal markers; an interpolated marker gets an actionable
  "declare the literal" hint rather than a silent pass or a false failure.
- No third-party production adopter yet — the fresh-app installs are the closest proxy.
