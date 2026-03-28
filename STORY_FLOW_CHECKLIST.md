# Story Flow Checklist

## Start Here For The Next Agent

- [ ] Work on branch: `feature/story-flow`
- [ ] Do not modify the existing `DNA Cover Loop` logic unless absolutely required for compatibility
- [ ] Treat `feature/Automation-Studio` as the current stable baseline
- [ ] Do not deploy this branch to `https://prompt-creator-jekdo-stable.vercel.app/`
- [ ] Stable site is already separated and should stay untouched while implementing Story Flow
- [ ] Read this file first, then inspect the files below before making changes

### Main Files To Read First
- [ ] `studio-web/src/lib/store.ts`
- [ ] `studio-web/src/app/studio/visuals/page.tsx`
- [ ] `studio-web/src/app/studio/export/page.tsx`
- [ ] `studio-web/src/app/studio/script/page.tsx`
- [ ] renderer / backend files that control scene visual switching and final render behavior

### Implementation Rules
- [ ] Add only the new `Story Flow` behavior
- [ ] Keep `DNA Cover Loop` as the default fallback mode
- [ ] If `visualFlowMode` is missing, treat it as `dna_cover_loop`
- [ ] Existing subtitle, OST, fade, BGM, overlay, resolution, and render settings must continue to work unchanged

### Recommended First Steps
- [ ] Add `visualFlowMode` to store/config with default `dna_cover_loop`
- [ ] Add mode selector UI with labels `DNA Cover Loop` and `Story Flow`
- [ ] Update preview logic in `export/page.tsx`
- [ ] Pass `visualFlowMode` through export payload
- [ ] Update renderer/backend to support `story_flow`
- [ ] Run regression checks against current DNA Cover Loop behavior

## Goal

- [ ] Add a new visual mode: `Story Flow`
- [ ] Keep existing `DNA Cover Loop` behavior unchanged
- [ ] Ensure current stable site remains unaffected during development

## Agreed Behavior

### DNA Cover Loop
- [ ] Do not change existing logic
- [ ] Keep current render behavior as-is
- [ ] Keep existing user settings compatible

### Story Flow
- [ ] Add a new mode name: `Story Flow`
- [ ] If DNA Cover exists, use it as the opening visual
- [ ] After switching to B-roll, do not auto-return to DNA Cover between triggers
- [ ] Hold the current B-roll until the next `triggerText`
- [ ] If no DNA Cover exists, start from the first available scene/B-roll asset

## Branch / Deployment Safety

- [ ] Keep `feature/Automation-Studio` as the stable branch
- [ ] Develop new logic only on `feature/story-flow`
- [ ] Do not deploy `feature/story-flow` to `prompt-creator-jekdo-stable.vercel.app`
- [ ] Only run `npx vercel --prod` from the stable branch/folder when intentionally updating the stable site
- [ ] Create a separate Vercel project/URL later for Story Flow testing if needed

## Studio Web Changes

### Store / Config
- [ ] Add a new mode field such as `visualFlowMode`
- [ ] Supported values:
  - [ ] `dna_cover_loop`
  - [ ] `story_flow`
- [ ] Default all existing and new projects to `dna_cover_loop`
- [ ] Add safe fallback when the field is missing

### UI
- [ ] Add mode selector in the appropriate Studio UI
- [ ] Use labels:
  - [ ] `DNA Cover Loop`
  - [ ] `Story Flow`
- [ ] Make the default selection `DNA Cover Loop`
- [ ] Ensure the selection is visible before render/export

### Preview Logic
- [ ] Keep existing preview behavior for `DNA Cover Loop`
- [ ] Add preview behavior for `Story Flow`
- [ ] In `Story Flow`, opening frame may show DNA Cover if available
- [ ] In `Story Flow`, do not fall back to DNA Cover after a B-roll switch
- [ ] In `Story Flow`, keep the last active visual until the next trigger

## Main Mode Work

- [ ] Reuse existing `visualCues` and `triggerText`
- [ ] Apply `Story Flow` switching rules in preview
- [ ] Pass the selected mode through export/render payload

## Short Mode Work

- [ ] Review short-script parsing flow
- [ ] Ensure `triggerText` is preserved clearly for Story Flow behavior
- [ ] Verify opening DNA Cover behavior works in Short Mode too
- [ ] Verify B-roll hold/switch logic matches the agreed Story Flow behavior

## Export / Payload

- [ ] Include `visualFlowMode` in `projectInfo` or render config
- [ ] Keep backward compatibility if older projects do not send this field
- [ ] Do not change unrelated render settings

## Renderer / Backend Work

- [ ] Treat missing `visualFlowMode` as `dna_cover_loop`
- [ ] Keep `DNA Cover Loop` engine behavior unchanged
- [ ] Add `Story Flow` logic in renderer
- [ ] If cue asset is missing, skip safely without breaking the scene
- [ ] If only DNA Cover exists, render DNA Cover throughout as usual
- [ ] If DNA Cover + B-rolls exist in `Story Flow`, start with DNA then continue with B-roll hold/switch behavior

## Backward Compatibility

- [ ] Existing projects must continue to render the same as before
- [ ] Existing settings such as subtitle, OST, fade, BGM, overlay, and resolution must remain unchanged
- [ ] Old payloads without `visualFlowMode` must still work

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

### Regression Check
- [ ] Subtitle still works
- [ ] On-screen text still works
- [ ] Existing render options still work
- [ ] Export ZIP still builds correctly
- [ ] Cloud render payload remains valid

## Done Criteria

- [ ] `DNA Cover Loop` works exactly like the current stable version
- [ ] `Story Flow` works in both Main Mode and Short Mode
- [ ] Stable deployment remains untouched
- [ ] Story Flow branch is ready for separate deployment/testing
