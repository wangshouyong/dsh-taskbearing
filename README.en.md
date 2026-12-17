# dsh-taskbearing

[中文](README.md) | **English**

**dsh-taskbearing — a direction board for you, not a toolbox for the AI.**
It turns what you and the agent did together into a board you can always read, audit and hand off: what was wanted (verbatim originals), where it stands (dual status lines), why the direction changed (trace chain), and what is waiting for your call (pinned rulings). **The AI keeps the books; you keep the direction.**

> 这是本仓库 README 的英文版；中文版见 [README.md](README.md)（正文数据与接口契约见 `docs/`，目前为中文）。

---

## 0.3.0: keep the project's direction on the board

- **Project goals**: the AI can read, propose and revise pending goals; each explicit confirmation creates a version with its rationale preserved.
- **Rulings in chat**: respond naturally with approval, rejection or changes. The genuine wording, basis and turn are recorded; clicking in the panel is only a fallback.
- **Ruling reuse**: one effective decision can be referenced by applicable parent/child tasks instead of being asked again.
- **Task-chain direction review**: inspect current work, next work and the whole route, rather than letting individually plausible steps drift away from the goal.
- **One sidebar**: fixed tabs for the task board, goals and rulings; goal and ruling rows reuse the task list, with full evidence behind the detail action.

Project data lives in the workspace's `project.json` and is included in workspace exports. See [`docs/schema-v2.en.md`](docs/schema-v2.en.md), section 13.

## What it solves (from the human side)

- **Lost direction**: dozens of turns in, you forget the original goal or why the direction changed → verbatim baseline + requirement tree.
- **Next-day gap**: a new session cannot pick up sub-step progress → task board + one-click handoff copy.
- **No idea what to do first**: many tasks, and it is unclear which ones are waiting for your ruling → pinned "needs ruling" + three views.
- **"Abandoned" vs "temporarily shelved"**: hard to tell apart → dual status lines + recycle bin (reversible).
- **Can't trust agent-written progress**: invented paths, self-declared status → completion gates + path hard checks + trace chain make every word on the board trustworthy.

Design principle: **people set the direction, the AI keeps the books, the board is read by people.** Judgement stays with the human and the AI; the plugin only enforces format, completeness and factual checks — **to make the board trustworthy for you, not to decide for you**.

## Typical scenarios

> Six real workflows, ordered by how often you will hit them.

### Scenario 1: "I know I discussed this somewhere"

You remember a design discussion, but you cannot find the ID or context — you search the code, search past sessions, and still nothing; so you ask the AI again, and it has long forgotten. With dsh-taskbearing you ask one question:

> I remember discussing this — which session was it in, or which task-board ID can I jump to?

![One question finds the original discussion](docs/images/find-context-chat.png)

- **Exact original words + session**: it does not "remember" — the original words are read back **verbatim** from the session log, while the session and turn come from the task-board trace chain. The screenshot shows that exact line (seq 149), the time (17:13) and the session link.
- **Honest when nothing was recorded**: if it was only discussed and never written to the board, it says "no matching ID, no ruling, nothing landed" instead of making one up (the lower half of the screenshot is exactly that case).
- **One-click jump**: click "jump to turn 97" in the trace chain to return to the scene — it really scrolls and verifies visibility, and **closes the detail dialog once the jump succeeds** (a short banner tells you which turn you landed on, including "resolved by time" corrections); failures keep the dialog open with the reason instead of claiming "located" when it is not.

![Task detail: trace-chain jump + file anchors + copy ID](docs/images/find-context-board.png)

- **File anchors**: the files changed back then (`ledger_ingest.py`, …) are clickable in the detail panel — no repo archaeology needed.
- **IDs are searchable**: even if the AI only says `R-033-T-6`, the panel search accepts full IDs and trailing short numbers, and the detail panel can copy the ID in one click.

### Scenario 2: Pick up where you left off the next day

Open a new session and the board already shows the requirement tree, pinned rulings and done counts — no need to recall yesterday:

![Task board: requirement tree + pinned + status](docs/images/takeover-board.png)

When you are ready to continue, click "copy handoff" in a task detail and paste it into the new session:

![Detail footer: copy handoff](docs/images/takeover-handoff.png)

- Handoff = task path + dual status + trace chain + AI detail + your note;
- the next session's AI can continue from it instead of you retelling "where we stopped".

### Scenario 3: The AI cannot declare victory

Ask the AI to mark a task done without a completion note — or with invented paths — and the plugin **rejects it before writing**, returning everything in one error: what is missing / the exact format / an example / the next step:

![Hard-check error: four elements](docs/images/gate-rejected.png)

- Three gates: completion note (build vs research standard) + requirement rollup + whole ancestor chain in one batch;
- file paths referenced in a detail must really exist.

### Scenario 4: What waits for your ruling stays pinned

When the list grows, tasks that need your ruling (or conflict) are pinned across levels; everything else folds, so the first screen answers "what needs me now":

![Pinned: needs ruling](docs/images/pinned-rulings.png)

### Scenario 5: One-off questions stay out of the list

A quick question the AI turned into a task? Drop it into the recycle bin from the row — the whole subtree hides, restorable any time, status untouched, no reason required:

![Drop to recycle bin (restorable)](docs/images/trash-row.png)
![Recycle bin: restorable; requirements cannot be physically deleted](docs/images/trash-drawer.png)

### Scenario 6: Old sessions get a board too

A workspace that predates the plugin has no board — the panel counts its historical sessions and offers "backfill from history / not now"; nothing is written until you choose:

![Empty state: no board data yet + backfill choice](docs/images/backfill-idle.png)

- Backfill runs through the AI (init first, then `compass_import` preview→apply); original words are fetched verbatim by the plugin, never written by the AI.

## Features

> The mechanisms below are mostly "**why this board can be trusted**" (agent-side discipline); you do not have to maintain them by hand.

- **Requirement tree**: requirement → task → step, organized by ownership, with mid-order insertion (`after`/`before`) and re-parenting.
- **Dual status lines**: execution line (not started / in progress / blocked / done) + verdict line (needs ruling / conflict / abandoned / superseded).
- **Verbatim user-original baseline**: the requirement's original words must match the session message **verbatim** (current session: the AI passes `original_text` and the plugin verifies it character by character; cross-session: the plugin reads it back from the session log), with version appending.
- **Traceability**: every change records session / time / turn / note; the detail panel can jump back to the original session and highlight the original turn.
- **Sidebar task board**: three views (current only / active only / full history), pinned rulings, detail & notes (auto-save), one-click handoff copy.
- **Cross-session collision hint**: a tiny marker when another session touched the task within the last 30 minutes (historical changes are not flagged).
- **File anchors**: file paths in notes become clickable anchors; existence is checked first — **missing paths are dimmed and copy-on-click instead of throwing "file not found"**.
- **Path hard check on detail writes**: before writing a detail note the plugin runs `fs.existsSync()` on every recognized path; **any missing path rejects the whole write** with remediation guidance ("verify the real tree, use real paths, never invent paths"). The tri-state UI only covers historical data.
- **Three completion gates**: marking a task done requires a completion note (build-type vs research-type standards, three sections, one per line); a requirement aggregated to "done" requires a requirement summary first (acceptance scope / conclusion / remaining risks); writing any detail requires updating the **entire ancestor chain** (parent task, grandparent, requirement) in the same call — missing one rejects the whole write.
- **Trustworthy turns & traceability**: turn comes from three sources — host `turn/start` event → current session log → empty; **it never guesses from message counts**. Before jumping, the plugin verifies the turn against the session log (legacy wrong turns are restored from the authoritative `at` timestamp); subagent sessions jump to the corresponding turn of the **parent session**.
- **Session availability verification**: historical sessions missing from the client session list are verified via the session log (no more false "session unavailable").
- **Health self-check**: `compass_status.health` mechanically reports suspected duplicate tasks, executed nodes without details, and stale parent chains (child detail newer than its ancestors).
- **"No data yet" empty state for old sessions**: a session created before the plugin existed (workspace has no board data yet) no longer shows "read failed / old host"; the panel detects the workspace's history sessions and offers **"backfill history"** / **"not now"** — nothing is written and no AI message is sent unless you click. Backfill runs `compass_init → compass_import(preview) → apply`, with original words still read verbatim by the plugin.
- **Detail and panel auto-refresh**: details/traceability written by the AI while a detail dialog is open update automatically (your in-progress note draft is never overwritten); the panel refreshes immediately when it becomes visible again — no need to close and reopen.
- **Recycle bin (v1.33)**: one-off questions also end up on the list — a trash button on each row drops the node into the recycle bin: **only a delete marker, no exec/verdict state change, no reason required, no trace entry**; the whole subtree hides with it (gone from all three views, search, counts and the pinned list). The top-bar "Recycle bin (N)" restores items exactly as they were, and tasks/steps can be purged (backed up to `data/trash/` for 30 days first); **requirements keep their baseline originals and trace chain, so they can only stay in the bin, never be purged**. This is not the same as the verdict "abandoned": that is a decision (AI-written, needs a reason, enters the trace chain); the recycle bin is your personal cleanup (panel-written, no reason, reversible).
- **Turn jumps really scroll**: "jump to turn N" uses the host's own turn navigation to load history, then scrolls the chat scroller to the target and highlights it; it then verifies the target actually entered the viewport and says "highlighted but could not scroll" honestly instead of reporting "jumped, highlighted, but the view did not move".
- **Panel robustness**: styles declare their owner and self-heal within ~2s if the host hot-reloads another plugin and deletes them; the client bundle is written atomically so hot reload never reads a half-written file.
- **Lifecycle management**: the settings dialog lists all local board data, detects orphaned original paths (project moved/deleted) and allows manual cleanup; it is **not a workspace switcher**.
- **Local-first data**: everything lives in `$DSH_HOME/storages/compass/<workspace-name>-<hash>/`; no network upload.

- **Step-level board-freshness reminder (B-64)**: when the AI forgets to write to the board, the plugin injects one mechanical reminder into **every step** of its context (counts only turns with tool activity — pure Q&A / read-only turns excluded; disappears once the board is written); it **only reminds, never blocks** any tool.
- **Node-ID lookup (B-65)**: when the AI mentions `R-033-T-6` / `T-6`, the panel can resolve it — the search box accepts full IDs and trailing short numbers, matched rows show their node ID, and the detail dialog has one-click "copy ID".

## Screenshots

| Sidebar task board (current only) | Node detail: traceability + detail / notes |
|---|---|
| ![Sidebar task board](docs/images/task-board.png) | ![Node detail: traceability, detail and notes](docs/images/node-detail.png) |

> Screenshots come from a real DSH session (local data, unrelated context removed). "Jump to turn N" in the traceability chain verifies the turn against the session log before locating it.

## Requirements

- Node.js **≥ 22.15** (session-log decoding uses Node built-in zstd; the plugin runs inside the DSH process, so the DSH-bundled runtime governs in practice)
- DSH (DeepSeek Harness) **0.2.x** (host/client facet and right-sidebar tab system)

## Install

The plugin consists of a host facet and a client facet, loaded as a plugin of a DSH profile.

1. Put the package into the DSH profile you use (either way):
   ```bash
   cd "$DSH_HOME/profiles/<profile>"
   # option 1: official npm registry (recommended: pinned, traceable)
   npm install dsh-taskbearing
   # option 2: install straight from GitHub (tracks main, always latest commit)
   npm install github:wangshouyong/dsh-taskbearing
   # option 3: download the GitHub Release tarball and install locally (same artifact as npm)
   #   https://github.com/wangshouyong/dsh-taskbearing/releases
   npm install ./dsh-taskbearing-<version>.tgz
   # or link locally during development (Windows junction / Unix symlink)
   #   <profile>/node_modules/dsh-taskbearing -> path to this repo
   ```
2. Register the plugin in the profile's `cordis.patch.yml`:
   ```yaml
   - insert:
       - id: dsh-taskbearing
         name: 'dsh-taskbearing'
   ```
3. Restart DSH. Open any session's right sidebar → the "Task board" card.

On first use, ask the AI to call `compass_init`: it initializes the workspace data directory and writes the usage rules into the marked block of `$DSH_HOME/AGENTS.md` (effective for new sessions).

> Development: after changing the client facet run `npm run build:client` to regenerate `lib/client.js`, then refresh the page (host facet changes need a DSH restart).

## Quick start

```
compass_init                                  # init workspace + install global rules
compass_require  (title/human_line/surface)   # create the first requirement (original text from current session by default)
compass_plan     (parent_id/title/human_line) # break down tasks (after/before supported)
compass_update   (task_ids/exec_state/pointer_note)  # advance status
```

From then on, before finishing each turn the AI self-checks against the rules in `$DSH_HOME/AGENTS.md` and records progress via `compass_update` / `compass_plan`; the UI polls every 2 seconds.

## Tools

| Tool | Purpose |
|---|---|
| `compass_init` | Initialize workspace data + install/upgrade the global rules block (idempotent) |
| `compass_require` | Create a requirement + baseline v1 (`original_text`: current-session original, verified verbatim) |
| `compass_plan` | Create a task node (supports `after`/`before`) |
| `compass_update` | Patch-style batch update of status/verdict/detail (path hard check before detail writes) |
| `compass_read` | Read-only: `tree` / `tree-lite` / `detail:<id>` / `baseline` |
| `compass_change` | Requirement change: append a baseline version (same original-text rules as require) |
| `compass_merge` | Mark a merge relationship (no node moving, no data deletion) |
| `compass_move` | Re-parent a node (same ID, cycle-safe) |
| `compass_import` | History backfill (preview/apply; only for new-session recovery or cross-session repair, see rules) |
| `compass_status` | Read-only self-check: board freshness counters + health (duplicates / missing details / stale chains) |
| `compass_migrate` | Migrate a legacy `status.md` (preview/apply) |

## Panel

- **Three views**: current only / active only / full history; requirement rows show mechanical child-task counts.
- **Detail dialog**: AI detail (read-only) | user notes (auto-save) | traceability (jump to session/turn) | file anchors.
- **Settings dialog**: preferences / diagnostics / migration & backup (export/import) / local board data cleanup / uninstall.
- Light/dark theme follows the host; narrow panels (≤340px) reflow, long text truncates or wraps, never scrolls horizontally.

## Development

```bash
npm install          # devDependency: vite (only needed to build the client)
node --test          # full unit test suite (currently 320 tests)
npm run build:client # build the client facet → lib/client.js
```

Layout:

```
src/core/    host-agnostic core (storage / validation / state machine / baseline / path recognition & checks)
src/host/    DSH host integration (tool registration / routes / rules block / session & turn)
src/client/  right-sidebar panel (React + plain CSS)
lib/         build artifacts (client.js loaded by DSH)
test/        node --test unit tests
docs/        design docs (philosophy / schema-v2 / ui-design)
```

## Docs

- [Design philosophy & user guide](docs/philosophy.md) (中文) | [English](docs/philosophy.en.md) — business rules, state machine, glossary
- [Data & API contract schema-v2](docs/schema-v2.md) (中文) | [English](docs/schema-v2.en.md) — JSON structures, fields, tool APIs, error codes
- [UI implementation notes](docs/ui-design.md) (Chinese only, historical design doc)

## Known limitations

- File-path recognition requires an **extension whitelist** and no spaces/CJK characters (e.g. `dsh-compass 技术方案 v1.25.md` gets truncated) — an existing boundary of the `file-anchor` layer.
- The detail hard check applies to new writes of `compass_plan` / `compass_update`; `compass_import` (other workspace data) and `compass_migrate` (historical document text) are exempt.
- Turn-based navigation depends on session logs (`$DSH_HOME/sessions`); without a persisted log only "open the original session" works and the plugin says so explicitly instead of inventing a turn.
- The ancestor-chain gate applies to "write detail / mark done"; plain status transitions (not started → in progress) are not blocked — stale parent chains are surfaced by `compass_status.health.stale_chains`.
- `compass_migrate` and whole-board bundle restore are exempt from the ancestor gate; `compass_import` nodes marked "done" must carry a qualified completion note.
- Requires DSH host APIs (tool registration, right-sidebar tab, webServer routes); the UI cannot run in a standalone Node process.
- CI runs unit tests on **Windows and Linux** (node 22/24); the client-facet build and docs-mirror checks run on Linux — the same platform as the npm publish workflow, so platform differences cannot silently block the publish gate.
- Task quality depends on the AI following the rules; the plugin only does mechanical checks, not semantic judgement.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Run `node --test` before submitting and follow "change the contract first, then the code".

## License

MIT License. See [LICENSE](LICENSE).

