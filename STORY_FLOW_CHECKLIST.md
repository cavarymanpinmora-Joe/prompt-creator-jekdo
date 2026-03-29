# Story Flow Checklist

## Start Here For The Next Agent

- [x] Work on branch: `feature/story-flow`
- [x] Do not modify the existing `DNA Cover Loop` logic unless absolutely required for compatibility
- [x] Treat `feature/Automation-Studio` as the current stable baseline
- [ ] Do not deploy this branch to `https://prompt-creator-jekdo-stable.vercel.app/`
- [x] Stable site is already separated and should stay untouched while implementing Story Flow
- [x] Read this file first, then inspect the files below before making changes

### Main Files To Read First
- [x] `studio-web/src/lib/store.ts`
- [x] `studio-web/src/app/studio/visuals/page.tsx`
- [x] `studio-web/src/app/studio/export/page.tsx`
- [ ] `studio-web/src/app/studio/script/page.tsx`
- [x] renderer / backend files that control scene visual switching and final render behavior

### Implementation Rules
- [x] Add only the new `Story Flow` behavior
- [x] Keep `DNA Cover Loop` as the default fallback mode
- [x] If `visualFlowMode` is missing, treat it as `dna_cover_loop`
- [x] Existing subtitle, OST, fade, BGM, overlay, resolution, and render settings must continue to work unchanged

### Recommended First Steps
- [x] Add `visualFlowMode` to store/config with default `dna_cover_loop`
- [x] Add mode selector UI with labels `DNA Cover Loop` and `Story Flow`
- [x] Update preview logic in `export/page.tsx`
- [x] Pass `visualFlowMode` through export payload
- [x] Update renderer/backend to support `story_flow`
- [ ] Run regression checks against current DNA Cover Loop behavior

## Goal

- [x] Add a new visual mode: `Story Flow`
- [x] Keep existing `DNA Cover Loop` behavior unchanged
- [x] Ensure current stable site remains unaffected during development

## Agreed Behavior

### DNA Cover Loop
- [x] Do not change existing logic
- [x] Keep current render behavior as-is
- [x] Keep existing user settings compatible

### Story Flow
- [x] Add a new mode name: `Story Flow`
- [x] If DNA Cover exists, use it as the opening visual
- [x] After switching to B-roll, do not auto-return to DNA Cover between triggers
- [x] Hold the current B-roll until the next `triggerText`
- [ ] If no DNA Cover exists, start from the first available scene/B-roll asset

## Branch / Deployment Safety

- [x] Keep `feature/Automation-Studio` as the stable branch
- [x] Develop new logic only on `feature/story-flow`
- [ ] Do not deploy `feature/story-flow` to `prompt-creator-jekdo-stable.vercel.app`
- [ ] Only run `npx vercel --prod` from the stable branch/folder when intentionally updating the stable site
- [ ] Create a separate Vercel project/URL later for Story Flow testing if needed

## Studio Web Changes

### Store / Config
- [x] Add a new mode field such as `visualFlowMode`
- [x] Supported values:
  - [x] `dna_cover_loop`
  - [x] `story_flow`
- [x] Default all existing and new projects to `dna_cover_loop`
- [x] Add safe fallback when the field is missing

### UI
- [x] Add mode selector in the appropriate Studio UI
- [x] Use labels:
  - [x] `DNA Cover Loop`
  - [x] `Story Flow`
- [x] Make the default selection `DNA Cover Loop`
- [x] Ensure the selection is visible before render/export

### Preview Logic
- [x] Keep existing preview behavior for `DNA Cover Loop`
- [ ] Add preview behavior for `Story Flow` (Canvas Preview)
- [x] In `Story Flow`, opening frame may show DNA Cover if available
- [x] In `Story Flow`, do not fall back to DNA Cover after a B-roll switch (Cloud Engine)
- [x] In `Story Flow`, keep the last active visual until the next trigger (Cloud Engine)

## Main Mode Work

- [x] Reuse existing `visualCues` and `triggerText`
- [x] Apply `Story Flow` switching rules in preview
- [x] Pass the selected mode through export/render payload

## Short Mode Work

- [ ] Review short-script parsing flow
- [ ] Ensure `triggerText` is preserved clearly for Story Flow behavior
- [ ] Verify opening DNA Cover behavior works in Short Mode too
- [ ] Verify B-roll hold/switch logic matches the agreed Story Flow behavior

## Export / Payload
- [x] Include `visualFlowMode` in `projectInfo` or render config
- [x] Keep backward compatibility if older projects do not send this field
- [ ] Do not change unrelated render settings

## Renderer / Backend Work

- [x] Treat missing `visualFlowMode` as `dna_cover_loop`
- [x] Keep `DNA Cover Loop` engine behavior unchanged
- [x] Add `Story Flow` logic in renderer (Global Timeline Implementation)
- [x] If cue asset is missing, skip safely without breaking the scene
- [x] If only DNA Cover exists, render DNA Cover throughout as usual
- [x] If DNA Cover + B-rolls exist in `Story Flow`, start with DNA then continue with B-roll hold/switch behavior
- [x] **Story Flow Layer Restructure:**
    - [x] Layer 0: DNA Cover
    - [x] Layer 1: B-Roll Images (Cross-scene hold)
    - [x] Layer 2: Overlay (Smoke/Dust)
    - [x] Layer 3: Subtitles & OST (Topmost - Always visible)

## Backward Compatibility

- [x] Existing projects must continue to render the same as before
- [x] Existing settings such as subtitle, OST, fade, BGM, overlay, and resolution must remain unchanged
- [x] Old payloads without `visualFlowMode` must still work

## Testing Checklist

### DNA Cover Loop
- [ ] DNA only
- [ ] DNA + 1 B-roll
- [ ] DNA + 2 B-rolls
- [ ] Main Mode render check
- [ ] Short Mode render check

### Story Flow
- [ ] DNA + 1 B-roll
- [ ] DNA + 2+ B-rolls
- [ ] No DNA + first B-roll starts scene
- [ ] Trigger-based switching works correctly
- [ ] No fallback to DNA between B-roll switches
- [ ] Main Mode render check
- [ ] Short Mode render check

### Render Queue & UI Optimization
- [x] Support monitoring 2 concurrent render jobs (Side-by-side)
- [x] Track and display render duration (`startedAt`, `completedAt`)
- [x] Replace Google Drive link with direct ZIP download
- [x] Match ZIP filename with Project Name (same as MP4)

### Regression Check
- [x] Subtitle still works (Topmost in Story Flow)
- [x] On-screen text still works (Topmost in Story Flow)
- [x] Existing render options still work
- [x] Export ZIP still builds correctly
- [x] Cloud render payload remains valid

## Done Criteria

- [ ] `DNA Cover Loop` works exactly like the current stable version
- [ ] `Story Flow` works in both Main Mode and Short Mode
- [ ] Stable deployment remains untouched
- [x] Story Flow branch is ready for separate deployment/testing
