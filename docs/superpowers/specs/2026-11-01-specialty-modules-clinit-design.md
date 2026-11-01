# Design Document: Expanding Med SaaS Specialty Modules (Clinit Parity)

**Date:** 2026-11-01  
**Status:** In Review  
**Target:** Add all 9 specialized medical modules from `clinit.app` with 100% verified clinical sources and pure mathematical/logical engines.

---

## 1. Intent & Scope

### 1.1 Goal
Expand the **Med (بصحة - Bseha)** clinical platform to support the full spectrum of outpatient specialties found on `clinit.app`, beginning with **Cardiology (أمراض القلب والأوعية الدموية)** as Specialty #1, followed sequentially by:
1. **Cardiology** (أمراض القلب والأوعية الدموية)
2. **Obstetrics & Gynecology** (النساء والتوليد)
3. **Dermatology** (الأمراض الجلدية والتجميل)
4. **Dental** (طب الأسنان)
5. **Psychiatry** (الطب النفسي والصحة النفسية)
6. **Ophthalmology / Optical** (طب وجراحة العيون)
7. **Physiotherapy & Rehabilitation** (العلاج الطبيعي والتأهيل)
8. **Otolaryngology / ENT** (الأنف والأذن والحنجرة)
9. **General Practice / Family Medicine** (الطب العام وطب الأسرة)
10. **Polyclinic Hub** (تمكين العيادات متعددة التخصصات)

### 1.2 Non-Negotiable Medical Rules (AGENTS.md Rule #7 & #8)
- **No Invented Medical Data:** Every clinical calculator, risk equation, and normal range must cite official clinical practice guidelines (ESC, AHA/ACC, WHO, ACOG, ASE/EACVI, BSP, ISO).
- **Pure Calculation Modules:** All risk scores, metric converters, and nomograms must be implemented as pure, zero-dependency functions (`service.ts`) with 100% deterministic test coverage.
- **Tenant & Role Privacy:** Clinical specialty data must remain strictly isolated by clinic (`clinic_id`) and inaccessible to `platform_admin` and `receptionist`.

---

## 2. Architecture & Pattern

Each specialty module lives in `src/modules/<specialty>/`:
```
src/modules/<specialty>/
├── index.ts           # Module metadata, Arabic/English labels, and default config
├── types.ts           # Domain models, scoring input/output interfaces
├── service.ts         # Pure calculation logic, medical scores, and guidelines
└── <specialty>.test.ts # Vitest unit test suite verifying official clinical benchmark cases
```

Each module is registered in:
- `src/modules/registry.ts`: Added to `ModuleId`, `MODULE_REGISTRY`, and exported helper functions.
- `src/lib/clinical/`: Domain tables and visit integration.

---

## 3. Specialty #1: Cardiology (أمراض القلب والأوعية الدموية)

### 3.1 Clinical Capabilities & Sources

#### A. CHA₂DS₂-VASc Stroke Risk Score
- **Primary Source:** *2020 ESC Guidelines for the diagnosis and management of atrial fibrillation* (Eur Heart J 2021; 42:373–498; Lip GY, et al. *Chest* 2010).
- **Formula & Inputs:**
  - Congestive Heart Failure: +1
  - Hypertension: +1
  - Age >= 75: +2 (or Age 65–74: +1)
  - Diabetes Mellitus: +1
  - Stroke / TIA / Thromboembolism history: +2
  - Vascular disease (prior MI, PAD, or aortic plaque): +1
  - Sex Category (Female): +1
- **Clinical Output:**
  - Total Score (0–9).
  - Annual stroke risk (%/year).
  - Official ESC Anticoagulation Recommendation (Class I, Class IIa, or none recommended).

#### B. HAS-BLED Bleeding Risk Score
- **Primary Source:** Pisters R, Lane DA, Nieuwlaat R, et al. *A novel user-friendly score (HAS-BLED) to assess 1-year risk of major bleeding in patients with atrial fibrillation: the Euro Heart Survey.* Chest 2010; 138(5):1093-1100.
- **Formula & Inputs:**
  - Hypertension (uncontrolled, SBP > 160 mmHg): +1
  - Abnormal renal function: +1
  - Abnormal liver function: +1
  - Stroke history: +1
  - Bleeding history or predisposition: +1
  - Labile INRs (if on VKA): +1
  - Elderly (age > 65): +1
  - Drugs (antiplatelets or NSAIDs): +1
  - Alcohol consumption (excessive, >= 8 drinks/week): +1
- **Clinical Output:**
  - Total Score (0–9).
  - High bleeding risk flag (Score >= 3 indicating need for regular clinical review and addressing modifiable risk factors).

#### C. SCORE2 / SCORE2-OP (10-Year Cardiovascular Disease Risk)
- **Primary Source:** *SCORE2 risk prediction algorithms: new models to estimate 10-year risk of cardiovascular disease in Europe.* Eur Heart J 2021; 42(25):2439–2470.
- **Inputs:** Age (40–89), Sex, Smoking status, Systolic Blood Pressure, Non-HDL Cholesterol (mg/dL or mmol/L), Risk Region (Very High Risk for Egypt/MENA).
- **Clinical Output:** 10-year risk percentage (<2.5% low, 2.5–7.5% moderate, 7.5–10% high, >=10% very high for age < 50; age-stratified thresholds per ESC).

#### D. Transthoracic Echocardiography (TTE) Structured Template
- **Primary Source:** *Recommendations for Cardiac Chamber Quantification by Echocardiography in Adults: An Update from the American Society of Echocardiography (ASE) and the European Association of Cardiovascular Imaging (EACVI).* J Am Soc Echocardiogr 2015; 28:1-39.
- **Structured Fields:**
  - LVEF (%): Normal (>= 52% male, >= 54% female), Mildly abnormal (41–51% male, 41–53% female), Moderately abnormal (30–40%), Severely abnormal (< 30%).
  - Dimensions: LVEDD (mm), LVESD (mm), IVSd (mm), LVPWd (mm).
  - Left Atrium: LA diameter (mm), LA Volume Index (LAVI ml/m²).
  - Right Ventricle: TAPSE (mm, normal >= 17 mm).
  - Valvular regurgitation/stenosis: Mitral, Aortic, Tricuspid, Pulmonary (None, Mild, Moderate, Severe).

---

## 4. Verification Plan

1. **Unit Tests (`src/modules/cardiology/cardiology.test.ts`):**
   - Test verified clinical patient vignettes:
     - 68-year-old male with hypertension, diabetes, and heart failure -> CHA₂DS₂-VASc = 4 (Class I anticoagulation indicated).
     - 76-year-old female with prior stroke and HTN -> CHA₂DS₂-VASc = 6.
     - Low-risk 45-year-old male with no risk factors -> CHA₂DS₂-VASc = 0.
     - HAS-BLED score validation for uncontrolled HTN, elderly, and NSAID use -> Score = 3 (High risk).
     - Echo EF classification (35% -> moderately reduced; 60% -> normal).
2. **Registry Verification (`src/modules/registry.test.ts`):**
   - Confirm `MODULE_REGISTRY.cardiology` is registered, typed, and activates dynamically when present in `enabled_modules`.
3. **Full Suite Regression:**
   - Execute `npm test` across all 66+ test files and verify 100% passing.
