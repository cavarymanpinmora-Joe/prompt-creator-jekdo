# Render Refactor Brief for Work Agent

## Goal
This document summarizes the current render-system situation in plain language so another agent can continue the work safely.

The main need is **not** to redesign the whole system immediately.
The priority is to reduce confusion, simplify render behavior, and make future performance optimization safer.

---

## Current Situation
The project currently has multiple render behaviors mixed into one backend pipeline.

Main concepts in use:
- `dna_cover_loop`
- `story_flow`
- `short mode`
- subtitles / ASS burn-in
- B-roll switching and hold behavior
- DNA cover fallback behavior
- overlay video / smoke layer
- zoom / pan / crop / scale logic

The system is still workable, but implementation complexity has become high enough that:
- changing one render rule can accidentally affect another mode
- performance optimization can break visual layout
- behavior is difficult to reason about across modes
- render benchmarking is harder than it should be

---

## Important Recent Findings

### 1. Story Flow was not proven slower than the old baseline
A test comparison was done:
- `story-flow + p2` rendered a sample in about **15m 50s**
- `Automation-Studio + p4` rendered the same sample in about **22m**

This means Story Flow was **not** proven to be slower.
However, this comparison is not perfectly apples-to-apples because encoder preset changed (`p2` vs `p4`).

### 2. A visual regression was introduced during performance edits
An optimization attempt disabled too much transform logic in main mode.
That caused B-roll to stop filling the frame, so DNA/background remained visible behind B-roll.

Important conclusion:
- disabling **motion transforms** may be okay
- disabling **static full-frame placement logic** broke visuals

### 3. The main problem is not the idea of the product
The product direction is still valid.
The issue is implementation complexity inside render logic.

---

## Key Diagnosis
The architecture is not wrong, but it is becoming too hard to maintain because several concerns are mixed together:

- mode rules
- visual layout rules
- performance optimization rules
- fallback rules
- layer ordering rules

These need to be separated more clearly.

---

## What Should NOT Be Rebuilt Right Now
These parts can stay as-is for now:

- worker / queue architecture
- cloud render flow
- script-driven project format
- export payload structure in general
- use of FFmpeg as the core renderer

There is no need to rewrite the full render system.

---

## What Most Likely Needs Refactoring in Render Logic
These are the most important areas to clean up.

### 1. Profile / Mode Rules
The render engine needs clearer per-mode rules.

Instead of scattered conditionals, define clear behavior for each mode:
- `dna_cover_loop`
- `story_flow`
- `shorts`

Each mode should clearly define:
- whether motion transforms are allowed
- whether B-roll should fill frame statically
- whether DNA appears before B-roll
- how fallback works
- how overlay is layered
- whether subtitle behavior differs

### 2. Base Layout vs Motion Effects
These are currently too mixed together.
They should be separated.

Base layout examples:
- fill frame
- crop strategy
- center placement
- overlay position
- subtitle top-most layer

Motion effect examples:
- zoompan
- pan/zoom motion
- animated transforms
- extra motion-driven crops

The rule should be:
- base layout must keep visuals correct
- motion effects are optional enhancements

### 3. Layer Contract
The current intended layer order should be treated as a hard rule.

Target order:
- Layer 0: DNA Cover
- Layer 1: B-Roll Images
- Layer 2: Overlay (Smoke/Dust)
- Layer 3: Subtitles & OST

Performance optimization must not accidentally violate this layer contract.

### 4. B-Roll Composition Logic
This is one of the most sensitive parts of the renderer.
It should be rewritten carefully enough that the engine can decide separately:
- how B-roll is placed
- whether B-roll fills the frame
- whether motion is allowed
- how long it holds
- when it switches

This part should no longer depend on scattered mode-specific exceptions.

---

## Recommended Refactor Order
This is the recommended sequence. Do not start with random micro-optimizations.

### Step 1: Freeze the spec for each mode
Before editing code, define exact intended behavior for:
- `dna_cover_loop`
- `story_flow`
- `short mode`

This should be written in plain language first.

Questions to answer per mode:
- Does B-roll always fill frame?
- Is static crop allowed?
- Is motion crop allowed?
- When is DNA shown?
- What happens when cue assets are missing?
- What layer should overlay stay on?
- Are subtitles always top-most?

### Step 2: Introduce a per-profile render config contract
The renderer should use a cleaner internal config object per mode.

Example categories that should exist conceptually:
- `allowMotionTransforms`
- `useStaticFillCrop`
- `overlayPlacementStrategy`
- `brollPlacementStrategy`
- `subtitleLayerMode`
- `dnaFallbackMode`

This does not need to be a huge rewrite, but the engine should stop relying on many scattered `if` checks.

### Step 3: Separate static layout from motion behavior
Make sure the render engine can keep correct visuals even when motion effects are disabled.

The most important principle:
- disabling motion should not break composition

### Step 4: Re-test visual correctness
Before benchmarking speed again, verify:
- DNA layer behavior
- B-roll frame fill behavior
- overlay placement
- subtitle visibility
- Story Flow hold/switch logic

### Step 5: Benchmark performance again
Only after visual correctness is restored should performance testing continue.

---

## Performance Guidance
At the moment, the render pipeline still appears heavily CPU-bound.
Likely expensive areas include:
- ASS subtitle burn-in
- B-roll composition
- overlay composition
- scale / crop / zoompan logic
- multiple layered filters in FFmpeg

### Practical conclusion
If production will eventually run on cheap servers without GPU, the long-term direction should be **CPU-first optimization**, not GPU-dependent architecture.

That means:
- simplify filter chains
- reduce unnecessary transforms
- keep motion effects optional
- make main modes use stable static composition when possible

CUDA may still help in future experiments, but it should not become a hard dependency if cheap CPU-only deployment is the expected destination.

---

## What Another Agent Should Do Next

### Immediate goal
Do **not** start by chasing CUDA or tiny FFmpeg tweaks.
Start by reducing render-logic complexity.

### Recommended next actions
1. Review current `engine.js` mode branching.
2. Write down a precise behavior contract for each mode.
3. Identify where layout logic and motion logic are currently mixed.
4. Refactor B-roll placement rules so static full-frame behavior survives even when motion transforms are disabled.
5. Keep the existing worker / queue / render architecture intact.
6. Re-run visual validation before new performance benchmarks.

---

## Summary
The system does not need a full rewrite.

The main problem is that render behavior has become too intertwined.
The most important refactor is to separate:
- mode rules
- static layout rules
- motion/effect rules
- layer ordering
- performance decisions

If this separation is done first, future optimization work will become much safer and easier.
