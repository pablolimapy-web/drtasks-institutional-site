# DR.TASKS — Cinematic Scroll Hero Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement a Linear-inspired hero using the DR.TASKS interface and a scroll-controlled OS → Etapa → Aprovação → Pagamento → Banco story, while avoiding continuous animation loops on the Home.

**Architecture:** A server-rendered Next.js home mounts one lightweight client scrollytelling controller; its scroll handler updates a CSS custom property through one rAF and changes React scene state only at the five narrative boundaries. The product frame uses existing images and lightweight illustrative UI cards. Heavy autoplay module stories and the old hero preview are not mounted on the Home. Module cards link to product routes, retaining their original anchors.

**Tech Stack:** Next.js 15, React 19, CSS Modules, native scroll/requestAnimationFrame; no new animation dependencies.

**Spec:** User-approved conversation storyboard (04/11/2026): dark cinematic intro, DR.TASKS perspective interface, scroll-reversible five-step journey, reduced motion and mobile fallback, same OS throughout.

## Global Constraints
- Original Next.js app and existing routes remain functional.
- Do not expose real customer data inside new narrative cards; sample values marked as illustrative.
- Keep CTA to existing `/demo`.
- No frame-by-frame React state updates; only CSS var for continuous motion.
- Respect `prefers-reduced-motion` and keyboard focus.
- Responsive layout, no heavy 3D canvas/blur animation.

## Review Focus
- User scrolls up/back → progress and step reverse without jump.
- Mobile viewport/short section → scene remains readable, no side overflow.
- Reduced motion → all steps remain available as readable content.
- Navigational links to removed sections → module cards preserve anchors.
- Rapid scroll/unmount → rAF and listeners cleaned up.

---

### Task 1: Pure scroll state and regression tests
**Files:** Create `src/lib/cinematicScroll.ts` and `src/lib/cinematicScroll.test.ts`.
**Interfaces:** `getCinematicProgress(top:number, height:number, viewportHeight:number):number`, `getCinematicStep(progress:number):number` (−1 intro; 0..4 scenes).
- [x] Add node:test assertions for clamped endpoints and phase boundaries; verify failure.
- [x] Implement two pure functions; run tests.

### Task 2: Cinematic component and visual system
**Files:** Create `src/components/home-commercial/HomeCinematicJourney.tsx`, `HomeCinematicJourney.module.css`; modify `src/app/page.tsx`.
- [x] Add component and device layout with five contextual scenes and permanent OS identifier.
- [x] Add CSS for perspective transformation, transitions, focus, mobile and reduced motion.
- [x] Replace old `HomeNarrativeHero` and eight autoplay stories with new narrative; keep other sections.

### Task 3: Link continuity and verification
**Files:** Modify `HomeModulesOverview.tsx` to link to module detail pages and preserve anchors as item IDs; create `src/lib/cinematicHomeIntegration.test.ts`.
- [x] Test that Home mounts new component and not heavy previews; that module targets remain available.
- [x] Verify scoped unit tests, `git diff --check`, patch application against clean TAR.
- [ ] Verify `npm run build` and Lighthouse with dependencies installed in the user environment.
