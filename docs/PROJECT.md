# Med — Clinic Management Platform (working name)

Version 0.1 · 2026-10-10 · Owner: Ali

This is the single source of truth for what we are building. Every build prompt in `docs/PROMPTS.md` refers back to this file. If code and this file disagree, this file wins until it is edited on purpose.

Items marked **[ASSUMPTION]** were not explicitly decided; they are sensible defaults and should be confirmed or changed. Items marked **[OPEN]** are unresolved decisions (collected in section 15).

---

## 1. What this is

A multi-clinic SaaS that runs the patient's path through a clinic: booking, arrival, a live waiting queue, the doctor's visit (measurements, medications, labs, notes), a printed prescription, and a short owner report. It is sold to clinics. The first two buyers are a **pediatrics clinic** and a **nutrition clinic**.

Architecture idea: **one shared core + one module per specialty**. The core covers everything every clinic needs. A specialty module adds the fields, charts and templates that specialty needs. Version 1 ships the core plus two modules (Pediatrics, Nutrition). More specialties are added later by the same pattern, not by rewriting the core.

## 2. Lessons carried over from the previous attempt (Medflow)

- Roles were not built from day one. **Roles and permissions are built first, before any medical screen.**
- There was no platform-level admin for the product owner. **A `platform_admin` role exists from the start.**
- It was not possible to delete a patient, a clinic or an employee, nor to invite an employee. **Archive/restore and invitations are built in the first phase.**
- Sign-in was open (e.g. Google). **Access is by invitation only.**

## 3. Roles and permissions

There are four roles. A user belongs to exactly one clinic (except `platform_admin`) and may hold more than one role inside that clinic (e.g. a doctor who is also the owner).

| Role | Who | Can | Cannot |
|---|---|---|---|
| `platform_admin` | Ali (product owner) | Create/suspend/archive/restore clinics; invite clinic owners (and staff on request); manage users and invitations; see clinic metadata and subscription status; read audit log of admin actions | **Read any medical content** (visit notes, diagnoses, measurements, medications, labs, nutrition plans, growth data). Decided: no clinical access for this role. |
| `clinic_owner` | Clinic owner | Manage clinic settings (queue rules, prices, letterhead); invite/archive own staff; see owner reports (aggregates) | Read clinical content **[ASSUMPTION: no, unless the same person also holds the `doctor` role]** |
| `doctor` | Physician / nutritionist | See own clinic's queue; open patient records; write visits, measurements, medications, labs, plans; print prescriptions | Manage staff; see other clinics |
| `receptionist` | Front desk | Register patients and guardians; book; check in; manage the queue; mark paid/unpaid; see waiting counts and times | Read clinical content (notes, diagnoses, meds, labs, measurements) |

Notes:
- Only demographics, booking, queue and payment-status data are visible to the receptionist.
- Cross-clinic isolation is absolute: nobody sees another clinic's data.
- Who may invite staff: owner invites own staff; `platform_admin` may also do so. **[ASSUMPTION]**

## 4. Scope

### 4.1 In scope for v1

1. Auth by invitation only (email + password via invite link). No self-signup, no Google/social login.
2. Platform admin console: clinics, users, invitations, archive/restore.
3. Clinic setup: letterhead, specialties/modules enabled, consultation price, queue settings.
4. Patients and guardians (separate entities, see section 11).
5. Appointments (with time) **and** a live walk-in queue, both in every clinic.
6. Queue engine with timestamps per state, skip alerts, critical and paid-urgent priority.
7. Reception dashboard (queue, counts, waiting time, alerts) and doctor dashboard (queue, patient history).
8. Core visit record: complaint, measurements over time with charts, medications, labs (typed results), diagnosis, notes, follow-up date.
9. Pediatrics module and Nutrition module (section 7).
10. Printable prescription with clinic letterhead; printable nutrition plan.
11. Minimal billing: consultation price + paid/unpaid.
12. Owner reports (section 8).
13. Reminders list for reception (section 10).
14. Audit log; archive instead of delete.
15. Arabic-first RTL interface.

### 4.2 Out of v1 (architecture must leave room, but do not build)

- Patient app / patient portal / patient login
- WhatsApp or SMS sending (postponed; see section 10)
- Lab integrations (results are typed in; stored as structured data so integration is possible later)
- Insurance
- Inventory / pharmacy
- Telemedicine / video
- Invoicing, taxes, receipts, debts, discounts
- Permanent (hard) deletion of anything **[OPEN]**
- Platform-admin "support access" to clinical data (would require clinic-granted, logged permission)
- Egyptian food composition database (nutrition plans use free text + small doctor-built lists in v1)
- Automatic drug-dose calculators (the doctor types the dose in v1)

### 4.3 Cheap "ready for later" decisions (do these, nothing more)

- Patient is its own table, independent of any login account.
- Lab results are stored as structured rows (name, value, unit, date), not only free text.
- Notifications go through one `notification_channel` abstraction; no channel is enabled in v1.
- Specialty modules are registered in one place (a module registry) and enabled per clinic.
- Billing fields live on the visit (price, paid flag) and can be extended later.

## 5. Patient journey and states

Every clinic uses both appointments and a walk-in queue.

States of a queue entry (each transition stores a timestamp and who did it):

| State | Arabic label | Meaning |
|---|---|---|
| `booked` | محجوز | Has an appointment, not arrived |
| `waiting` | في الانتظار | Arrived, waiting |
| `in_consultation` | داخل الكشف | With the doctor |
| `completed` | تم | Visit finished |
| `left` | مشي | Left before seeing the doctor (manual, or auto-closed at end of day) |
| `no_show` | لم يحضر | Booked, never arrived |
| `cancelled` | ملغي | Cancelled |

Terminal states: `completed`, `left`, `no_show`, `cancelled`.

Every report in section 8 is computed from these timestamps, so state changes must be reliable and cheap for the receptionist (one tap).

## 6. Queue rules (all configurable per clinic; defaults shown)

1. **Order is by arrival time.** A booked patient has priority only if present on time.
2. **Grace rule:** a booked patient must be present at least `arrive_before_minutes` (default **15**) before the appointment. If later, the patient loses booking priority: the next waiting patient is served first and the late patient is placed after them. **[ASSUMPTION]** Implementation: a late booked patient is inserted at the end of the patients currently waiting at arrival time.
3. **Critical case:** registered as `critical`, goes to the front immediately.
4. **Paid urgent (optional):** disabled by default. When a clinic enables it, an urgent patient is placed right after the patient currently in consultation and the consultation price is multiplied by `urgent_fee_multiplier` (default **3**). Every use is logged with reason and approver (doctor or owner), and shown in the owner report. Responsibility sits with the clinic and the activation screen must say so.
5. **Manual reorder:** reception can move a patient; a reason is required and logged.
6. **Skip alert:** if a waiting patient has been skipped (someone who arrived later was called first) and `skip_alert_minutes` (default **60**) pass, reception gets an alert: "this patient has not entered". Reception chooses **still waiting** (snooze, alert again later) or **left**.
7. **End of day:** any entry not in a terminal state is closed as `left` and flagged `auto_closed = true`. Reports count it as `left` but can separate auto-closed from manually recorded.

## 7. Specialty modules

The full field catalogue is in the separate document "دليل البيانات الطبية: وحدة الأطفال ووحدة التغذية" (Claude Doc). This section is the v1 cut. Every item there marked "(v1)" is in; items marked "(لاحقاً)" are out. Doctors must still confirm the list.

### 7.1 Shared core (all specialties)

- Visit: date, doctor, type (new / follow-up / quick consult), chief complaint, queue timestamps, price, paid flag.
- Measurements: weight, height, temperature, pulse, blood pressure, oxygen saturation; each dated, charted over time.
- Medical history, chronic conditions, allergies (shown prominently), current and previous medications.
- Diagnosis: free text plus a clinic-editable list of common diagnoses.
- Prescription items: name, dose, frequency, duration, instructions; saved templates for repeated prescriptions.
- Lab requests and typed results (name, value, unit, date).
- Visit notes, plan, next follow-up date; visit templates to reduce typing.

### 7.2 Pediatrics module

- Birth history: gestational age, delivery type, birth weight/length/head circumference.
- Growth: weight, length/height, **head circumference** (young children), BMI-for-age; percentile and Z-score computed from official reference tables; chart drawn at every visit. Which standard to use (e.g. WHO for young children) is a **clinic setting chosen by the doctor**. Do not invent or hardcode reference values from memory; load official LMS tables.
- Feeding history: breast/formula/mixed, formula type, start of solids, vitamin D and iron.
- Vaccinations: per-vaccine record (name, date, dose number, batch number, site). The schedule is a **template editable by the clinic**; it ships empty/placeholder and must be filled from the current official Ministry of Health schedule and any private vaccines the clinic uses. Do not hardcode ages from memory. Show due/overdue.
- Development milestones (simple checklist by age band) — basic only.
- Clinical exam as structured text fields by body system, templated.
- Common diagnoses list (asthma, recurrent respiratory infections, food allergy, anemia, etc.).

### 7.3 Nutrition module

- Initial assessment: goal (weight loss, gain, muscle, diabetes, blood pressure, pregnancy/breastfeeding, GI, sports), weight history, previous diets, relevant conditions, supplements and medications, lifestyle (sleep, activity, work, smoking).
- Anthropometry: weight, height, BMI, waist, hip, waist-hip ratio, arm and neck circumference.
- Body composition (manual entry v1): body fat %, muscle mass, water, visceral fat, BMR; attach the device report later.
- Energy needs: BMR formula and activity factor are **doctor-adjustable** (default Mifflin-St Jeor), target calories, macro split, water.
- Diet history: 24-hour recall or typical day, meals per day, snacks, caffeine, eating out, disliked foods, food allergies.
- Meal plan: weekly plan builder with meals and quantities; **saved plan templates** (most important time saver); printable with clinic letterhead.
- Follow-up: weight/measurements/body-composition over visits as charts; adherence notes; weekly goals.
- Lab fields: fasting glucose, HbA1c, lipids, thyroid, vitamin D, B12, ferritin/iron, liver and kidney function, uric acid (result fields, not free text).
- Optional doctor flag on a patient with a history of disordered eating so plans are written with care. Later, medical review needed.
- If a nutrition clinic sees children, growth charts come from the pediatrics module (clinic enables both). **[OPEN]**

## 8. Owner reports

Owner sees aggregates, not clinical content. Filter by date range, doctor, specialty.

- Patients seen per doctor.
- New vs follow-up visits.
- Waiting time: arrival to entering consultation (average, median, by hour and by doctor).
- Left-before-seen count and rate, with auto-closed shown separately.
- No-show rate for appointments.
- **Estimated lost revenue** = number of `left` patients × the clinic's consultation price (clearly labelled as an estimate).
- Paid vs unpaid totals (minimal billing only).
- Paid-urgent usage count and share.

## 9. Printing

- Prescription: A4 and A5 print layout, RTL, clinic letterhead (logo, clinic name, doctor name and specialty, phone, address), patient name and age, date, items, advice, next visit. Printed via the browser print dialog with a dedicated print stylesheet.
- Nutrition meal plan printable in the same style.

## 10. Reminders (v1)

Decision: WhatsApp is postponed. Reminders remain a must-have, so v1 delivers the **reminder engine without a sending channel**:

- A daily "Reminders" list for reception: patients with appointments tomorrow (and follow-ups due), a ready Arabic message text to copy, and a "reminded" button with timestamp.
- The `notification_channel` abstraction exists, with a `manual` channel only. WhatsApp or SMS will be plugged in later.
- Cost and channel choice are decided later **[OPEN]**.

## 11. Data model (high level)

All clinical and operational tables carry `clinic_id`. Soft delete via `archived_at` / `archived_by`. Timestamps in UTC; clinic timezone `Africa/Cairo`.

- `clinics` — name, status, settings (JSON): queue rules, prices, letterhead, enabled modules.
- `profiles` — user id, clinic id, display name.
- `user_roles` — user id, clinic id, role.
- `invitations` — email, clinic id, roles, invited by, status, expiry.
- `guardians` — name, phone(s), relation notes. Phone is **not unique**.
- `patients` — internal id, name, date of birth, sex, notes; no login.
- `patient_guardians` — links a patient to one or more guardians (siblings share a guardian).
- `appointments` — patient, doctor, scheduled time, status.
- `queue_entries` — visit/day, patient, doctor, priority type, state, arrival and per-state timestamps, order key, `auto_closed`, skip/alert data.
- `queue_events` — every transition and manual reorder: who, when, reason.
- `visits` — links queue entry to clinical record; type; price; paid.
- Clinical: `visit_notes`, `measurements`, `allergies`, `medical_history`, `prescriptions` + `prescription_items`, `lab_orders` + `lab_results`.
- Pediatrics: `birth_history`, `feeding_history`, `vaccine_templates`, `vaccinations`, `milestones`, `growth_reference_tables`.
- Nutrition: `nutrition_assessments`, `body_composition`, `energy_plans`, `diet_history`, `meal_plans`, `meal_plan_templates`.
- `reminders` — appointment, due date, channel, status.
- `audit_log` — append-only: actor, clinic, action, entity, before/after summary, timestamp.

## 12. Security and privacy requirements

1. Row Level Security on every table, keyed by clinic and role. Default deny.
2. `platform_admin` has **no** policy granting read access to clinical tables. This must be tested.
3. `receptionist` has no read access to clinical tables.
4. No self-signup; sign-ups disabled at the auth provider level; accounts are created only from valid invitations.
5. Audit log of: invitations, role changes, archive/restore, queue overrides, priority use, settings changes, and **opening a patient's clinical record**.
6. Archive instead of delete; restoring is possible; archived records are hidden from normal screens.
7. Data export for a clinic on request (open format) — legally important for contracts.
8. Strong password rules, session timeout, optional 2FA later.
9. Backups with tested restore.
10. Hosting region and legal basis for health data under Egyptian personal data protection rules to be confirmed by the owner before real patient data is loaded **[OPEN]**.

## 13. Non-functional requirements

- Arabic-first, RTL by default; English strings possible later (i18n from day one).
- Clinical numerals in Western digits by default; setting for Arabic-Indic.
- Realtime queue updates between reception and doctor screens.
- Fast reception actions: every queue transition is one tap.
- Tablet and desktop first; phone-friendly for the owner reports.
- Visible connection-status banner; offline mode not in v1.
- Accessible contrast and large tap targets at reception.

## 14. Tech stack **[ASSUMPTION]**

Next.js (App Router) + TypeScript + Tailwind + shadcn/ui · Supabase (Postgres, Auth, Realtime, Row Level Security) · Recharts for charts · Vitest and Playwright for tests · Arabic font such as Tajawal or Cairo. Swap any of these if you prefer; keep Postgres with RLS because the permission model depends on it.

## 15. Resolved decisions (Phase 0 alignment)

1. **Permanent deletion:** Strictly soft-delete (`archived_at` / `archived_by`) in v1. No UI or API for hard deletion.
2. **Clinic owner reading clinical content:** Strictly NO, unless the same person also holds the `doctor` role.
3. **Staff invitations:** Both `clinic_owner` (own staff) and `platform_admin` (any clinic / owner) can invite. All logged.
4. **Late-arrival placement rule:** A late booked patient is inserted at the end of the patients currently waiting at the time of arrival.
5. **Reminder channel:** Ships with `manual` channel (copy-to-clipboard for reception). WhatsApp/SMS integration postponed.
6. **Support access:** Strictly no platform-admin access to clinical tables in v1.
7. **Hosting & region:** Supabase EU (Frankfurt) for v1; store UTC, presentation in Africa/Cairo.
8. **Vaccination & Growth data:** Official Egyptian MOH mandatory childhood schedule bundled as static seed template; WHO Child Growth Standards (0-5y and 5-19y) LMS tables loaded directly from official WHO data.
9. **Nutrition treating children:** No separate module required; clinics enable both `pediatrics` and `nutrition` modules. Reusable clinical growth chart component shared.
10. **Doctor field catalogue:** Core fields required, specialty fields optional/collapsible with quick-entry templates.

---

## Changelog

- 2026-11-02 — Complete Agent-Readiness & AI Discovery Suite (isitagentready.com Parity):
  - **Item 1 (RFC 8288 Link Headers):** Added discovery Link headers (`api-catalog`, `ai-catalog`, `service-doc`, `service-desc`, `mcp-server-card`, `oauth-protected-resource`, `agent-skills`, `author-authorization`) via `src/middleware.ts` and `next.config.mjs`.
  - **Item 2 (DNS-AID):** Authored ServiceMode SVCB/HTTPS and TXT discovery specifications (`_index._agents.bseha.cc`, `_a2a._agents.bseha.cc`) per RFC 9460 & draft-mozleywilliams-dnsop-dnsaid in `src/lib/agent/dns-aid.ts` and `docs/DNS_AID.md`.
  - **Item 3 (Markdown Content Negotiation):** Enabled agent content negotiation in Edge middleware returning clean structured markdown with `Content-Type: text/markdown; charset=utf-8`, `x-markdown-tokens`, and `Vary: Accept` for public pages (`/`, `/services`, `/faq`, `/privacy`, `/terms`).
  - **Item 4 (Robots Content-Signals):** Declared `Content-Signal: ai-train=no, search=yes, ai-input=no` in `src/app/robots.txt/route.ts`, `public/robots.txt`, and HTTP security response headers (`src/lib/security/headers.ts`) preserving strict medical privacy and preventing model training on clinical data.
  - **Item 5 (OAuth Protected Resource Metadata):** Published `/.well-known/oauth-protected-resource` route and static JSON per RFC 9728 advertising token issuers, scopes, and bearer authentication.
  - **Item 6 (Auth.md & Agent Auth):** Served `/auth.md` agent onboarding and registration guide and integrated the `agent_auth` block into `/.well-known/oauth-authorization-server`.
  - **Item 7 (MCP Server Card SEP-1649):** Implemented `/.well-known/mcp/server-card.json` route and static file with required `serverInfo` schema (name, version, transport, capabilities) and updated `/.well-known/mcp.json`.
  - **Item 8 (Agent Skills Discovery RFC v0.2.0):** Published `/.well-known/agent-skills/index.json` with SHA-256 digests and served 3 specialized skills (`clinic-services-discovery`, `clinical-growth-and-vaccines`, `digital-prescription-verification`) at `/.well-known/agent-skills/<skill>/SKILL.md`.
  - **Item 9 (WebMCP Browser Agent Tools):** Implemented client-side `document.modelContext.registerTool()` via `WebMcpProvider` in root layout (`lookup_clinic_specialties`, `calculate_bmi`, `verify_prescription`) and added declarative form attributes (`toolname`, `tooldescription`, `toolparamdescription`) to the landing page.
  - **Item 10 (ARD Manifest):** Published `/.well-known/ai-catalog.json` per the Agentic Resource Discovery specification with `urn:air:bseha.cc:...` identifiers and semantic representative queries.
  - Verified 100% passing across all 89 test files (571 unit/integration tests) and clean Next.js production build.

- 2026-11-02 — Personal Super Admin & Specialty-Driven Role Invitations System: Bound platform Super Admin governance and the floating review bar exclusively to the owner's personal email (`alim7md44@gmail.com`), removing legacy generic access; upgraded the Platform Governance Invitations engine (`/admin`) to support selecting Clinic, Role (`doctor`, `clinic_owner`, `receptionist`, `platform_admin`), and Medical Specialty across all 11 registered clinical specialties; redesigned `/invite/accept` to present assigned clinic, role, and specialty badge, routing the invited user directly into their designated workspace without exposing administrative privileges; verified 100% passing across all 79 test files (540 tests) and successful Next.js production build.

- 2026-11-02 — Clinit Parity & ERP Expansion Phase 1 (Digital Payments & Regional Gateways): Delivered comprehensive billing infrastructure and digital payments subsystem with strict PostgreSQL Row Level Security (RLS) on all 4 new tables (`clinic_payment_gateways`, `invoices`, `invoice_items`, `payment_transactions`); built pure financial calculation engine (`calculateInvoiceTotal`, `calculatePaymentStatus`, `validatePaymentSplit`) with zero DB side-effects; implemented canonical 20-field Paymob HMAC-SHA512 verification engine with timingSafeEqual security; built webhook endpoints (`/api/webhooks/paymob`); built responsive RTL Arabic `PaymentModal` component with Western numerals, partial/split payments, and local payment methods (Cash, Card POS, Paymob, Fawry, ValU installments, InstaPay, Vodafone Cash); integrated payment action buttons into Reception queue cards and Doctor consultation workspace; delivered 50 dedicated unit/integration tests; verified 100% passing across all 78 test files (527 tests) and clean TypeScript compilation.

- 2026-11-02 — Specialty Expansion Phases 7, 8, 9 & 10 (Physiotherapy, ENT, General Medicine, Polyclinic Hub - Complete Clinit.app Parity):
  - **Specialty #7: Physiotherapy & Rehabilitation (العلاج الطبيعي والتأهيل الحركي):** Delivered `src/modules/physiotherapy/` with Oswestry Disability Index (ODI v2.1a per Fairbank & Pynsent 2000), QuickDASH upper extremity function score (Beaton et al. 2005), AAOS normative joint Range of Motion (ROM) goniometry deficit evaluator across 17 movements, and Timed Up & Go (TUG per Podsiadlo & Richardson 1991) mobility and fall risk assessment.
  - **Specialty #8: Otolaryngology / ENT (الأنف والأذن والحنجرة وجراحة الرأس والعنق):** Delivered `src/modules/otolaryngology/` with Pure Tone Audiometry (PTA4 0.5-4 kHz per WHO 2021 / ISO 8253-1) with inter-aural asymmetry detection (>= 15 dB threshold for acoustic neuroma MRI workup), HINTS 3-step acute vestibular syndrome exam (INFARCT criteria: Head Impulse, Direction-changing Nystagmus, Test of Skew per Kattah et al. 2009 Stroke) for emergency central cerebellar stroke triage, and Friedman tonsillar/airway obstruction grading (0 to 4).
  - **Specialty #9: General Medicine & Family Practice (الطب العام والأمراض الباطنية وطب الأسرة):** Delivered `src/modules/general/` with ADA 2024 Type 2 Diabetes Risk Score (0-11 points with BMI calculation), KDIGO 2023 Chronic Kidney Disease (CKD) Heat Map staging matrix combining eGFR (G1-G5) and UACR (A1-A3) with clinical surveillance intervals, and ACC/AHA 2017 Blood Pressure classification (Normal, Elevated, Stage 1 HTN, Stage 2 HTN, Hypertensive Crisis).
  - **Specialty #10: Polyclinic Hub & Cross-Specialty Care (مجمع العيادات والتنسيق بين التخصصات):** Delivered `src/modules/polyclinic/` with inter-departmental clinical referral order generator (routine 7d, priority 48h, urgent 2h same-day triage handover per JCI standards), and Multi-Disciplinary Team (MDT per WHO Integrated Care) care plan coordinator uniting findings, cross-specialty risk tiers, and scheduled clinical action items.
  - Integrated all 10 specialty modules into `SpecialtiesHub.tsx`, Doctor consultation workspace (`/doctor`), Specialty Doctor Switcher profiles, and `MODULE_REGISTRY`; all test suites passing 100%.

- 2026-11-01 — Super Admin Fast Access & Multi-Specialty Review Hub: Activated live authentication and multi-role routing in `/clinic` and `/login` (removing legacy mock alert); built 1-Click Super Admin Access directly on the clinic gateway; delivered floating `SuperAdminBar` (`src/components/layout/SuperAdminBar.tsx`) in global layout for seamless switching between Doctor Consultation & Specialty Hub (`/doctor`), Platform Governance (`/admin`), Owner Financial Reports (`/owner/reports`), Reception Queue (`/reception`), and Waiting TV Display (`/queue/tv`); seeded Polyclinic Hub (`c3000000-0000-0000-0000-000000000003`) and `doctor.admin@med.local` with all clinical modules enabled; verified 100% passing across all 72 test suites (438 tests).

- 2026-11-01 — Specialty Expansion Phase 6 (Optical / Ophthalmology Module - Clinit Parity): Delivered the Optical & Ophthalmology (طب وجراحة العيون والبصريات) specialty module in `src/modules/optical/` with verified clinical optical engines: optometric refraction analysis and automated cylinder transposition (plus/minus cylinder switching), spherical equivalent calculation and anisometropia detection (interocular difference >= 2.0 D), SRK/T theoretical regression formula for intraocular lens (IOL) implant power calculation in cataract surgery based on axial length and keratometry per Retzlaff et al. 1990, and Goldmann applanation intraocular pressure (IOP) staging and Central Corneal Thickness (CCT) pachymetry adjustment per AAO Preferred Practice Pattern; registered in `src/modules/registry.ts` with tenant isolation; verified 100% passing across all 72 test files (438 unit/integration tests) and clean TypeScript check.

- 2026-11-01 — Specialty Expansion Phase 5 (Psychiatry Module - Clinit Parity): Delivered the Psychiatry (الطب النفسي والصحة النفسية) specialty module in `src/modules/psychiatry/` with verified clinical psychometric engines: Patient Health Questionnaire (PHQ-9 0-27 depression severity grading with mandatory Item 9 suicidal ideation trigger and clinical safety plan generation per Kroenke et al. 2001), Generalized Anxiety Disorder scale (GAD-7 0-21 anxiety severity stratification per Spitzer et al. 2006), and structured Mental Status Examination (MSE) evaluation identifying psychotic features (delusions, hallucinations), acute agitation, and impaired judgment per APA guidelines; registered in `src/modules/registry.ts` with tenant isolation; verified 100% passing across all 71 test files (431 unit/integration tests) and clean TypeScript check.

- 2026-11-01 — Specialty Expansion Phase 4 (Dental Module - Clinit Parity): Delivered the Dental (طب وجراحة الأسنان) specialty module in `src/modules/dental/` with verified clinical charting engines: FDI World Dental Federation two-digit tooth numbering validation (ISO 3950 for permanent teeth 11-48 and deciduous teeth 51-85), WHO Decayed Missing Filled Teeth (DMFT) index calculation and epidemiological severity stratification, and British Society of Periodontology (BSP 2016/2019) Basic Periodontal Examination (BPE) sextant scoring, furcation defect tracking, and 6-point full-mouth periodontal charting gating; registered in `src/modules/registry.ts` with tenant isolation; verified 100% passing across all 70 test files (424 unit/integration tests) and clean TypeScript check.

- 2026-11-01 — Specialty Expansion Phase 3 (Dermatology Module - Clinit Parity): Delivered the Dermatology (الأمراض الجلدية والتجميل) specialty module in `src/modules/dermatology/` with verified clinical scoring engines: Psoriasis Area & Severity Index (PASI 0-72 calculation across head, trunk, upper, and lower extremities with systemic therapy candidacy thresholds per Fredriksson & Pettersson 1978 and European S3-Guidelines), Dermatology Life Quality Index (DLQI 0-30 impact band scoring per Finlay & Khan 1994), and oral Isotretinoin cumulative target dose tracker (120-150 mg/kg threshold calculation, mandatory teratogenicity pregnancy test clearance for females of childbearing potential, hepatotoxicity LFT cutoffs, and hypertriglyceridemia pancreatitis alert per BAD and FDA iPLEDGE); registered in `src/modules/registry.ts` with tenant isolation; verified 100% passing across all 69 test files (418 unit/integration tests) and clean TypeScript check.

- 2026-11-01 — Specialty Expansion Phase 2 (Obstetrics & Gynecology Module - Clinit Parity): Delivered the Obstetrics & Gynecology (النساء والتوليد - OB/GYN) specialty module in `src/modules/obstetrics-gynecology/` with verified clinical antenatal engines: Naegele's rule pregnancy timeline calculator with cycle adjustments and gestational age in weeks+days (ACOG Committee Opinion No. 700), Hadlock 1985 multi-parameter fetal weight estimation formulas (Hadlock 4, 3, and 2-parameter models based on BPD, HC, AC, FL) and Amniotic Fluid Index (AFI) oligohydramnios/polyhydramnios grading (ACOG PB 229), and standardized Obstetric History notation (TPAL/GPAL format with primigravida and prior preterm risk flags); registered in `src/modules/registry.ts` with tenant isolation; verified 100% passing across all 68 test files (411 unit/integration tests) and clean TypeScript check.

- 2026-11-01 — Specialty Expansion Phase 1 (Cardiology Module - Clinit Parity): Delivered the Cardiology (أمراض القلب والأوعية الدموية) specialty module in `src/modules/cardiology/` with verified clinical risk engines: CHA₂DS₂-VASc stroke risk in AF and formal anticoagulation recommendations (ESC 2020 Guidelines), HAS-BLED bleeding risk score (Chest 2010), SCORE2 / SCORE2-OP 10-year fatal/non-fatal cardiovascular risk for Mediterranean/MENA very high risk populations (ESC 2021), and structured Transthoracic Echocardiography (TTE) grading for LVEF, chamber dilation, and TAPSE RV function (ASE/EACVI 2015); registered in `src/modules/registry.ts` with tenant isolation; verified 100% passing across all 67 test files (402 unit/integration tests) and clean TypeScript check.

- 2026-11-01 — Unified Brand Identity Update to (بصحة - Bseha): Rebranded all platform content, public interfaces, landing pages, metadata, navigation headers, footers, legal terms, privacy policies, FAQs, service offerings, exports, and RFC discovery endpoints to the official brand name `بصحة - Bseha` / `Bseha`; updated `src/lib/config/site.ts` (`BRAND_NAME_AR = "بصحة — Bseha"`, `BRAND_NAME_EN = "Bseha"`, `BRAND_SHORT = "بصحة"`), logos, and test suites; verified 100% passing across all 66 test files (391 tests) and clean TypeScript type-check.

- 2026-11-01 — Canonical Domain Migration to https://bseha.cc: Rebranded canonical origin and production domain to `https://bseha.cc` (`BSeha` / `سجلي الطبي — BSeha`); configured automatic permanent HTTP 301 canonical redirects in Next.js middleware routing `myseha.cc`, `www.myseha.cc`, `www.bseha.cc`, and all legacy `*.vercel.app` deployments directly to `https://bseha.cc`; updated all site configuration, metadata, OpenGraph cards, sitemaps, robots.txt, RFC discovery endpoints (`.well-known/openid-configuration`, `.well-known/oauth-authorization-server`, `.well-known/mcp-server.json`, `api-catalog`), terms, privacy and contact endpoints; verified 100% passing across all 66 test files (391 tests) and successful Next.js production build.

- 2026-11-01 — Universal Measurements & Family Relationship Attribution: Made all biometric measurements (including height / الطول, weight / الوزن, blood pressure, blood glucose, temperature, pulse, and SpO2) universally available for adults and children in `QuickLogModal` with -1/+1 and -5/+5 steppers, dynamic real-time BMI indicator, and a dedicated 7th vital snapshot card and Recharts trend selector in `/family/person/[id]`; added relationship-to-owner attribution (`relationship` column in `public.people`, migration `20261101160000_person_relationship.sql`, `PersonForm` quick-chips and custom input, and `PersonCard` badges) specifying relationship to the family account owner / head of family (الزوج/الزوجة، الابن، الابنة، الأب، الأم، الأخ/الأخت، الجد/الجدة، إلخ); verified 100% passing across all 66 test files (390 tests) and deployed live to `https://myseha.cc`.
- 2026-11-01 — Waiting Room TV Display & Realtime Kiosk Screen: Delivered dedicated 1080p/4K full-screen waiting lounge kiosk display (`/queue/tv`) with real-time `BroadcastChannel` & state machine queue synchronization, synthetic dual-tone hospital chime via browser Web Audio API (`playHospitalChime`), prominent pulsing active consultation room badge (`#Ticket`), ordered upcoming waiting list with urgency badges, Cairo live clock, and patient privacy masking modes (first name, initials, or ticket only); 1-click launch from reception dashboard (`/reception`); verified 100% passing across all 66 test files (388 unit/integration tests).
- 2026-11-01 — Prescription QR Anti-Counterfeit Verification & Public Dispensing Hub: Added 32-character cryptographic verification tokens and deterministic 4-pass content integrity checksums (`src/lib/prescription/qr-service.ts`), vector SVG QR code generation on A4/A5 print layouts (`PrescriptionQrCode.tsx` and `PrintablePrescription.tsx`), doctor dashboard print modal registration (`/doctor`), and public unauthenticated verification portal (`/share/rx/[token]`) for Egyptian pharmacies with digital authenticity seal, doctor license and clinic credentials, and tamper detection; verified 100% passing across all 65 test files (381 unit/integration tests).
- 2026-10-28 — Phase 7 (Emergency Medical ID, Data Sovereignty Export & Complete Med Record Delivery): High-contrast emergency identity card (`/emergency` and `/emergency/[memberId]`) with critical blood group badge, 1-tap Egyptian national emergency dialer (`tel:123` Ambulance, `tel:122` Police, `tel:105` MOH, Poison Control), immediate click-to-call emergency contacts, and active medications & allergies display; comprehensive GDPR/open data export in JSON and Excel-compatible UTF-8 BOM CSV uniting all clinical health domains (members, measurements, medications, encounters, documents, vaccinations) with zero vendor lock-in; complete family account deletion and storage purge (`/family/settings`); Playwright E2E test suite covering emergency access and dual export formats; verified 100% passing across all 57 test files (349 unit/integration tests).
- 2026-10-28 — Phase 6 (Bilingual Doctor Report Generator & Expiring Share Links): Postgres RLS schema for `doctor_reports` and `report_shares` (default deny, manager mutation, viewer grant read, unrevoked/unexpired public bearer validation), compiler domain engine uniting vitals, pediatric WHO growth percentiles, active medications with dosages, doctor consultations, lab/radiology scans, and Egyptian MOH vaccinations into a bilingual HL7 FHIR IPS summary, 72-hour cryptographic 32-character hex tokens with optional PIN hashing, instant revocation, clean A4 print stylesheet (`@media print`), DoctorReportModal, DoctorReportView, DoctorReportShareModal, integrated into Person Health Dashboard (`/family/person/[id]`) and public `/share/[token]` route.
- 2026-10-28 — Phase 5 (Childhood Vaccination Tracker - Egyptian MOH Schedule): Postgres RLS schema for `person_vaccinations` (default deny, manager mutation, viewer grant read), official Egyptian Ministry of Health & Population (MOH) mandatory childhood immunization schedule (birth to 18 months), automatic milestone calculation from birth date, 30-day grace period overdue evaluations, interactive VaccinationTracker with completion percentage progress bar, milestone accordions, RecordVaccinationModal, and seamless integration into the Child Health Dashboard (`/family/person/[id]`).
- 2026-10-28 — Phase 4 (Medications Regimen & Doctor Visits Journal): Postgres RLS schema for `person_medications` and `person_encounters` (default deny, family manager mutation, viewer grant read), status lifecycle (`active` | `paused` | `completed`), reminder time formatting (12-hour Arabic), Egyptian medical specialty taxonomy, follow-up alert calculation (overdue, due today, due soon), interactive MedicationModal, EncounterModal, MedicationsList, and EncountersTimeline integrated into the Person Health Dashboard (`/family/person/[id]`).
- 2026-10-28 — Phase 3 (Secure Medical Document Vault): Postgres RLS schema for `person_documents` (`lab_result`, `radiology`, `prescription`, `hospital_report`, `vaccination_card`), client-side drag-and-drop validation (PDF/JPEG/PNG/WEBP < 15MB), cryptographic 15-minute expiring signed URLs (`/api/med-record/documents/download`), DocumentVault component with category pills & multi-keyword search, and full integration into the Person Health Dashboard (`/family/person/[id]`).
- 2026-10-28 — Phase 2 (Rapid Measurements & WHO Growth Engine): Postgres RLS schema for `person_measurements`, sub-10-second QuickLogModal with steppers and live abnormality evaluations (AHA/ADA), official WHO LMS growth curves for pediatric weight, height, and head circumference percentiles/Z-scores, interactive Recharts trend graphs, and complete Person Health Dashboard at `/family/person/[id]`.
- 2026-10-27 — Phase 1 (Family Space Foundation): Dual-entry portal, open-signup family space, invitation-only clinic gateway stub, Postgres RLS on `families`, `family_members`, `people`, `viewer_grants`, `consents`, `audit_log`, soft-deletes, settings, and GDPR account wipe.
- 2026-10-11 — v1.0: Full SaaS v1.0 Complete! Phase 15 Hardening and handover finished (docs/SECURITY_REPORT.md, docs/OPERATIONS.md, docs/BACKUP_RESTORE.md, open data export in JSON/CSV, 100% Arabic translation parity verified, 17 test suites and 169 unit tests passing).
- 2026-10-11 — v0.8: Phase 14 completed. Reminders module implemented with extensible NotificationChannel abstraction (manual copy-to-clipboard channel shipped, WhatsApp/SMS ready), template interpolation, and daily reception reminders workspace (/reception/reminders).
- 2026-10-11 — v0.7: Phase 13 completed. Clinic owner reports implemented (/owner/reports) with aggregate KPI cards, wait time hourly Recharts curves, doctor volume distribution, estimated lost revenue, and UTF-8 BOM CSV export (zero clinical data exposed).
- 2026-10-11 — v0.6: Phase 12 completed. Nutrition specialty module delivered with BMR (Mifflin-St Jeor / Harris-Benedict / Katch-McArdle) and TDEE energy engine, macro splits, InBody tracking, meal plan builder, and printable patient meal plan.
- 2026-10-11 — v0.5: Phase 11 completed. Pediatrics specialty module delivered with WHO Child Growth Standards (LMS percentile and Z-score calculation), premature baby corrected age, official Egyptian MOH mandatory vaccination schedule, developmental milestones checklist, and interactive Recharts growth charts.
- 2026-10-11 — v0.4: Phase 10 completed. Printable prescription implemented with A4 and A5 layouts, official clinic letterhead from settings, browser print stylesheet, reprint action in history, and audit logging for print events.
- 2026-10-11 — v0.3: Phase 9 completed. Activated 10 core clinical tables with doctor-only RLS, audit log on clinical chart open, doctor dashboard (/doctor) with vital signs charts and prescription builder, and verified with Playwright e2e test suite.
- 2026-10-10 — v0.2: Phase 0 decisions aligned and ratified (strict soft-delete, owner denied clinical access without doctor role, both owner & admin invite, late arrival placed at end of current waiting, Egyptian MOH seed + WHO LMS tables).
- 2026-10-10 — v0.1: first version from the scoping interview. WhatsApp postponed; reminders ship as a manual list. Platform admin has no access to medical content.



