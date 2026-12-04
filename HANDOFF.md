# Handoff — Dance Formations Choreography App

Read this first, then `TODO_organized.md` (the detailed, reasoning-rich backlog — not the original `TODO.md`, which is left untouched/stale). Together these two files should give you everything needed to continue exactly as this session was running.

## What this project is

A browser app for planning dance choreography: place dancers on a stage (SVG), arrange them into formations, define multiple frames (snapshots in time) with bezier-curve transitions between them, and scrub/play through the whole thing on a timeline. Solo project, built by the user from scratch to *learn* React/TypeScript/SVG, not just to get a working app.

**Stack:** Vite + React + TypeScript, plain CSS (no framework), FontAwesome icons, no backend (everything client-side, save/load via `localStorage` and JSON file export/import).

**Repo:** public GitHub repo at `rocketdoor/danceFormations`. **The user commits and pushes themselves — never commit/push without being explicitly asked in that specific session.**

## How this user likes to work — read this carefully

This is the most important section. The user explicitly said (multiple times, reinforced late in the session): **"tone down on giving me the code done, I want to crack my head a bit with this project."** Concretely:

- **Don't write/paste full code solutions unless directly asked for "the lines."** Default mode: diagnose the bug, explain *why* it's wrong (trace through concrete numbers when the bug is mathematical — this technique caught many real bugs: sign errors, swapped operands, wrong axis, double-applied factors), describe the shape of the fix conceptually, and let them write the actual implementation.
- When they paste code for review, **always verify against the actual file on disk** (Read/Grep) before responding — what they paste isn't always what's saved; `tsc` is the ground truth for whether it compiles.
- Run `npx tsc -b --noEmit` from `choreo-app/` after essentially every change to check. It only catches type errors, not runtime bugs — several real bugs (e.g. a `useRef` accessed directly during render, crashing the whole app) only surfaced in the **browser console**, not `tsc`. This session has `mcp__Claude_Browser__*` tools available and used `navigate` + `read_console_messages` directly against `localhost:5173` to catch a render-time crash — do this again if something renders blank/breaks silently and `tsc` is clean.
- They genuinely want to understand *why*, not just get it working — explanations of new concepts (closures, `useEffect`, CSS `position`/`align-*` vs `justify-*`, SVG markers, etc.) are valued and should continue in the same style: tie new concepts back to ones they already know.
- When they mention a tangential idea/bug mid-task ("oh also I want X"), **log it to `TODO_organized.md` with enough context to act on later, don't implement immediately** unless they explicitly pivot to it. This happened constantly and kept scope focused.
- `TODO_organized.md` is a living project-memory document, not just checkboxes — every entry should carry *why*/*how*, not just *what*. Keep maintaining it this way: check items off with a summary of the actual resolution when done, add new items with enough detail to resume cold.
- Never run destructive git commands, never commit/push unless asked.

## Current architecture (as of this handoff)

`choreo-app/src/`:
- `types.ts` — all interfaces: `Dancer`, `Frame`, `Point`, `SaveFile`, `FormationControl`.
- `constants.ts` — `svgWidth`/`svgHeight` (and `centerX`/`centerY` derived from them), formation defaults, `dancerRadius`, `handleRadius`, `rotateHandleOffset`, `arrowheadWidth`/`arrowheadHeight`, `standardFrameGap`/`standardFrameLength`, `rectangleThreshold`.
- `dancerHelpers.ts` — generic `Dancer[]` operations: `updateDancer`, `swapDancers`, `cloneDancersToNewFrame`, `mergeDancersById`.
- `frameHelpers.ts` — `Frame[]` operations: `updateFrame` (generalized to `Partial<Frame>`), `addFrameAfter`, `shiftFrames`, `addDancer`, `deleteDancer`.
- `pathHelpers.ts` — bezier curve stuff: `bezierPoint`, `getHandles`, `moveHandles`, `interpolateFrames`, `rotatePoint` (generic 2D rotation, used everywhere formations rotate).
- `formationHelpers.ts` — the formation system: `applyCircleFormation`/`applyLineFormation`/`applyVeeFormation`/`applyHalfCircleFormation` (per-type shape math), `computeFormationDancers` (dispatches by type, filters to `formation.dancerIds`, merges back via `mergeDancersById`), `getMidpointOffsetY`, `getRotateHandleReach`, `getScaleHandleReach` (must stay **unscaled**, used only as the stable drag-ratio denominator), `updateFormationFromDrag` (the single dispatcher for all handle-drag math).
- `persistence.ts` — `saveToLocal`/`loadFromLocal` (localStorage), `exportToFile`/`importFromFile` (JSON download/upload).
- `App.tsx` — everything else: state, derived values, JSX. Has grown large; splitting into components is a known, deliberately-deferred TODO item.
- `App.css` / `index.css` — theming (`:root` + `:root[data-theme="spotlight"]` for two dark palettes, "Afterhours" default), component classes.

### Core data model

- `Dancer { id, x, y, label?, pathToNext? }` — `pathToNext` is a dancer's own outgoing bezier curve into the *next* frame (`{ startHandle: Point, endHandle: Point }`), `undefined` meaning "straight line, not yet customized."
- `Frame { id, dancers: Dancer[], startTime, endTime }` — absolute seconds. **Frames array must stay sorted by `startTime` matching array order** — this is an invariant several derivations depend on (noted if frame-reordering is ever built).
- **`currentTime: number` is the single playhead state** — `currentFrameId` and the old manual `t` slider were both *removed* and replaced by derivation: `getCurrentFrame(frames, currentTime)` finds the frame with the latest `startTime` that's `≤ currentTime` (a frame "owns" its static hold *and* the transition into the next frame — no gaps). `nextFrame`/`prevFrame`/`t` are all derived from that, with careful `nextFrame` guards since plain array indexing types as `Frame` not `Frame | undefined` (a real gap — causes `tsc`-clean-but-runtime-crash bugs if unguarded).
- `FormationControl { type: 'circle'|'halfCircle'|'vee'|'line'|'selection', dancerIds: string[], centerX, centerY, radius?, spacingX?, spacingY?, baseAngle?, scale?, scaleX?, scaleY?, offsets? }` — the live, draggable formation/selection state (`activeFormation`). `'selection'` is the newest type: an arbitrary multi-selected group, whose "shape" is each member's recorded `offset` (`{id, dx, dy}`) from the centroid at selection time, not a formula.

### Key mechanics already built and working

- **Formation presets** (circle/line/V/half-circle) with live move/resize/rotate handles, all rotation-aware (`rotatePoint`, `localPointer` vs raw `pointer` distinction — distance is rotation-invariant, axis components are not).
- **Multi-select**: `selectedIds: string[]`, shift-click toggle, rubber-band rectangle drag, `selectDancers` helper keeps `selectedIds` and a synced `'selection'`-type `activeFormation` together.
- **Move/rotate/scale (radial + independent X/Y) for an arbitrary selection** — the biggest recent feature. Scale needed splitting into two reach functions: one *stable/unscaled* (drag-ratio denominator — must never depend on current scale, or you get feedback-loop flickering) and the rendering position derived separately (ended up reusing `scalingXHandlePos`'s own local formula + fixed margin rather than a second reach function).
- **Selection bounding box** — a `<polygon>` (not `<rect>`, since rects can't rotate) tracking move/scale/rotate, with `dancerRadius`-expanded edges so dancer circles sit fully inside.
- **Bezier path editing** between frames, decoupled from selection (`draggedHandle: {dancerId, which} | null`, re-derives fresh from the dragged dancer rather than trusting `selectedIds`).
- **Timeline** (newest, actively being debugged): `timeToX`/`xToTime` conversion, frame pills + transition blocks rendered proportionally, a draggable playhead. Currently being wrapped in a collapsible overlay (`position: absolute` + `transform: translateY(...)` slide animation, button+timeline in one wrapper so they move together) — **this part is mid-bugfix, see below.**
- **Visual identity**: two dark palettes ("Afterhours" default, "Spotlight" alternate, toggle button for comparison) via `:root[data-theme]`, font picker (Space Grotesk/Inter Tight/Bricolage Grotesque/Roboto Condensed via `@font-face`, user's mother — low vision — picked Roboto Condensed as more readable; that's the intended eventual default, accessibility settings logged as a TODO).

## Timeline bugs just fixed this session (context for "a few other bugs" the user mentioned)

In order, each caused by the previous fix's side effect — good example of how tangled this got:
1. Collapse tab: `display: none/block` can't be animated → switched to always-mounted + `transform: translateY`.
2. That left it in normal flow → still caused page scroll → `position: absolute` (with `stage-wrapper` as `position: relative`) to take it out of flow entirely.
3. Needed to center the toggle button → `alignItems: 'center'` on the wrapper → **this also centered the timeline div itself** (shrunk it to content size instead of stretching).
4. First attempted fix (`alignSelf: 'flex-start'`) was *wrong* — stopped the centering but also lost the "stretch to full width" default behavior, so the timeline div collapsed to **zero width** (it has no explicit width, and its content — the pills — depends circularly on `timelineWidth`, which depends on measuring this same div).
5. Correct fix: `alignSelf: 'stretch'` on the timeline div specifically (restores full-width fill while the button, unaffected, still inherits the wrapper's `center`).
6. A genuine crash (not logic): debug `<h3>{timelineRef.current!.getBoundingClientRect().width}</h3>` read the ref **directly during render** (ref is `null` on first render, before mount commits) — crashed the whole app with no error boundary. Fixed by guarding (`timelineRef.current && ...`) or moving the read into the existing `useEffect`.
7. After the real fix landed, values still showed stale (`0`) until a **hard page reload** — the width-measuring `useEffect` has `[]` deps, so Vite's HMR patching a live session doesn't re-trigger it; only a fresh mount does. Worth remembering generally: if a `[]`-effect seems to have a stale value after a code change, try a hard reload before assuming the logic is wrong.

As of the last message, reloading fixed it and frames were rendering again. The user said there are "a few other bugs and things to deal with regarding the timeline" beyond this — **not yet described, to be surfaced fresh in the new session.** Two known cleanup items still pending: remove the debug `<h3>` width-log lines and the placeholder `backgroundColor: 'blue'` on the timeline div.

## Immediate next steps (pick up here)

1. Read `TODO_organized.md` in full for the complete, current backlog with reasoning.
2. Ask the user what the remaining timeline bugs are (not described yet when this handoff was written).
3. Remove the two known debug/placeholder leftovers mentioned above once other bugs are sorted.
4. Keep going from wherever `TODO_organized.md`'s "Timeline" section leaves off — draggable frame edges, click-a-pill-to-jump, current-frame highlighting, and eventually the deferred "fixed playhead, scrolling timeline" redesign are all still open there.
