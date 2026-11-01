# Cardiology Specialty Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Cardiology (أمراض القلب والأوعية الدموية) specialty module in Med SaaS, complete with pure clinical calculators (CHA₂DS₂-VASc, HAS-BLED, SCORE2, and structured Echocardiography TTE grading) verified against official clinical guidelines (ESC 2020/2021, Chest 2010, ASE/EACVI 2015), module registration, and comprehensive Vitest unit tests.

**Architecture:** Pure modular architecture where `src/modules/cardiology` encapsulates domain types, config, clinical calculation engines (zero DB dependencies), and test suites, plugged into `src/modules/registry.ts` with tenant isolation.

**Tech Stack:** TypeScript, Next.js, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-01-specialty-modules-clinit-design.md`

## Global Constraints

- Never hardcode or invent medical formulas; all formulas must match official published literature (ESC, Chest, ASE/EACVI).
- Pure logic lives in `src/modules/cardiology/service.ts` without direct DB access or side-effects.
- Clinic isolation: Cardiology is optional and toggleable per clinic via `enabled_modules`.
- Bilingual Arabic/English support for module name and description.
- Preserves 100% pass rate across existing 391 tests in 66 test files.

## Review Focus

- Input boundaries: CHA₂DS₂-VASc age stratification (age < 65: 0 pts, 65-74: 1 pt, >= 75: 2 pts).
- Sex category scoring in CHA₂DS₂-VASc (Female gets 1 point, but female sex alone without other risk factors does not trigger anticoagulation recommendation).
- HAS-BLED threshold: Score >= 3 flags `highBleedingRisk: true` with strict clinical caution.
- Echo LVEF sex-stratified normal ranges (>= 52% in males, >= 54% in females).
- Incomplete/missing optional clinical inputs in calculations handled gracefully without throwing errors.

---

### Task 1: Cardiology Domain Types & Module Definition

**Files:**
- Create: `src/modules/cardiology/types.ts`
- Create: `src/modules/cardiology/index.ts`

**Interfaces:**
- Produces: `CardiologyModuleConfig`, `cardiologyModule`, `CHA2DS2VAScInput`, `CHA2DS2VAScResult`, `HASBLEDInput`, `HASBLEDResult`, `SCORE2Input`, `SCORE2Result`, `EchoReportInput`, `EchoReportResult`.

- [ ] **Step 1: Create `src/modules/cardiology/types.ts`**
  Define types for cardiovascular risk inputs, anticoagulation recommendation levels, echo chamber dimensions, and score results.

- [ ] **Step 2: Create `src/modules/cardiology/index.ts`**
  Export `cardiologyModule` implementing `SpecialtyModule` with Arabic and English names/descriptions and `settingKey: "cardiology"`.

- [ ] **Step 3: Verify TypeScript compilation**
  Run `npx tsc --noEmit` to confirm no type errors.

---

### Task 2: Pure Calculation Engine & Unit Tests

**Files:**
- Create: `src/modules/cardiology/service.ts`
- Create: `src/modules/cardiology/cardiology.test.ts`

**Interfaces:**
- Consumes: Types from `src/modules/cardiology/types.ts`.
- Produces:
  - `calculateCHA2DS2VASc(input: CHA2DS2VAScInput): CHA2DS2VAScResult`
  - `calculateHASBLED(input: HASBLEDInput): HASBLEDResult`
  - `calculateSCORE2(input: SCORE2Input): SCORE2Result`
  - `gradeEchocardiogram(input: EchoReportInput): EchoReportResult`

- [ ] **Step 1: Write failing unit tests in `src/modules/cardiology/cardiology.test.ts`**
  Cover:
  - CHA₂DS₂-VASc: 72yo male, HTN, DM -> Score 4 (annual stroke risk ~4.0%, Class I anticoagulation).
  - CHA₂DS₂-VASc: 25yo female with no other risk factors -> Score 1 (female sex alone, no anticoagulation recommended).
  - HAS-BLED: SBP > 160, Age 70, taking aspirin -> Score 3 (High bleeding risk alert).
  - SCORE2: 55yo male smoker with SBP 160 and non-HDL 5.5 in Very High Risk region -> High/Very High risk category.
  - Echo TTE: Male EF 45% -> Mildly abnormal; Female EF 50% -> Mildly abnormal; Male EF 25% -> Severely abnormal; TAPSE 14mm -> RV dysfunction.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/modules/cardiology/cardiology.test.ts`
  Expected: FAIL (module not yet implemented).

- [ ] **Step 3: Implement calculation logic in `src/modules/cardiology/service.ts`**
  Implement the 4 clinical calculation functions with official medical literature citations.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/modules/cardiology/cardiology.test.ts`
  Expected: PASS all tests.

---

### Task 3: Module Registry Registration

**Files:**
- Modify: `src/modules/registry.ts`
- Modify: `src/modules/registry.test.ts`

**Interfaces:**
- Consumes: `cardiologyModule` from `src/modules/cardiology`.
- Produces: `ModuleId` including `"cardiology"`, `MODULE_REGISTRY.cardiology`.

- [ ] **Step 1: Update `src/modules/registry.ts`**
  Import `cardiologyModule`, add `"cardiology"` to `ModuleId`, and register it in `MODULE_REGISTRY`.

- [ ] **Step 2: Update `src/modules/registry.test.ts`**
  Add assertions confirming `"cardiology"` is in `getAllModules()` and activates when `"cardiology"` is present in `enabledModuleIds`.

- [ ] **Step 3: Run registry tests**
  Run: `npx vitest run src/modules/registry.test.ts`
  Expected: PASS.

---

### Task 4: Full Regression & Verification

**Files:**
- Run full test suite

- [ ] **Step 1: Execute full test suite**
  Run: `npm test`
  Expected: 67 test files passed, ~410+ tests passed.

- [ ] **Step 2: Update documentation & changelog**
  Update `docs/PROJECT.md` changelog to record addition of Cardiology module as Specialty #1 from Clinit parity roadmap.
