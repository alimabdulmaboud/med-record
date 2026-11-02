# Personal Super Admin & Specialty-Driven Role Invitations System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## Overview

Bind the Super Admin platform governance capabilities exclusively to the user's personal email (`alim7md44@gmail.com`). Provide an intuitive, multi-role and multi-specialty invitation engine within `/admin` so that the Super Admin can issue invitations specifying:
1. Target Clinic
2. User Role (`doctor`, `clinic_owner`, `receptionist`, `platform_admin`)
3. Medical Specialty (when role is `doctor` or `clinic_owner`, e.g. Cardiology, Pediatrics, Nutrition, Dermatology, Dental, Optical, Psychiatry, General Medicine, ENT, Physiotherapy, Polyclinic Hub)
4. Dedicated onboarding acceptance flow at `/invite/accept` that assigns the role and routes the user into their specialty workspace.

---

## File Structure & Changes

- `src/lib/config/auth.ts`: Centralizes Super Admin email resolution (`alim7md44@gmail.com` with optional env override) and role helper.
- `src/components/layout/SuperAdminBar.tsx`: Uses centralized Super Admin authorization, locking bar access to `alim7md44@gmail.com`.
- `src/components/layout/__tests__/SuperAdminBar.test.ts`: Updated tests verifying `alim7md44@gmail.com` is granted access while legacy/unauthorized accounts are denied.
- `src/lib/invitations/types.ts`: Extended with `specialty?: string` and specialty definitions across types (`InvitationRecord`, `CreateInvitationInput`, etc.).
- `src/lib/invitations/service.ts`: Extended to handle role selection and specialty assignment during creation and acceptance.
- `src/lib/invitations/invitations.test.ts`: Tests for multi-role and specialty invitation lifecycle.
- `src/app/admin/page.tsx`: Enhanced Invitations tab modal & table to select role, choose specialty (with badges), and issue tokens.
- `src/app/invite/accept/page.tsx`: Shows invite details (clinic, role, specialty) and activates the invited user into their assigned specialty dashboard.
- `src/app/clinic/page.tsx`: Updated 1-Click Super Admin login to use `alim7md44@gmail.com`.
- `supabase/seed.sql`: Seed `alim7md44@gmail.com` as platform administrator.

---

## Tasks

### Task 1: Centralize Super Admin Identity & Update Security Bar

- [ ] **Step 1.1: Create `src/lib/config/auth.ts` with Super Admin resolution and helpers**
  - Define `getSuperAdminEmail(): string` returning `process.env.NEXT_PUBLIC_SUPER_ADMIN_EMAIL || "alim7md44@gmail.com"`.
  - Define `isSuperAdminEmail(email?: string | null): boolean`.
- [ ] **Step 1.2: Update `SuperAdminBar.tsx` and its test suite**
  - Import and use `isSuperAdminEmail` in `shouldShowSuperAdminBar`.
  - Update `src/components/layout/__tests__/SuperAdminBar.test.ts` to test `alim7md44@gmail.com`.
- [ ] **Step 1.3: Update Clinic Gateway (`src/app/clinic/page.tsx`) & Seed SQL**
  - Pre-fill / quick login Super Admin with `alim7md44@gmail.com`.
  - Add `alim7md44@gmail.com` to `supabase/seed.sql`.
- [ ] **Step 1.4: Verify tests pass and commit**
  - Run `npx vitest run src/components/layout/__tests__/SuperAdminBar.test.ts`.
  - Git commit: `feat(auth): bind Super Admin platform access to alim7md44@gmail.com`.

### Task 2: Extend Invitations Engine with Roles & Specialties

- [ ] **Step 2.1: Update `src/lib/invitations/types.ts`**
  - Add `specialty?: string` to `InvitationRecord`, `CreateInvitationInput`, `AcceptInvitationInput`.
  - Export list of supported specialties (`CLINICAL_SPECIALTIES`).
- [ ] **Step 2.2: Update `src/lib/invitations/service.ts`**
  - Pass `specialty` in `createInvitation` and `createUserWithRoles`.
  - Include `specialty` in audit logs and user metadata.
- [ ] **Step 2.3: Add Unit Tests in `src/lib/invitations/invitations.test.ts`**
  - Test issuing invite for doctor with Cardiology specialty.
  - Test issuing invite for receptionist (no specialty).
  - Test accepting invitation and verifying user profile has assigned role & specialty.
- [ ] **Step 2.4: Run tests and commit**
  - Run `npx vitest run src/lib/invitations/invitations.test.ts`.
  - Git commit: `feat(invitations): add multi-role and specialty support to invitation engine`.

### Task 3: Build Specialty & Role Selection UI in Admin Portal (`/admin`)

- [ ] **Step 3.1: Update Invitations Tab in `src/app/admin/page.tsx`**
  - Add Role selector (`doctor`, `clinic_owner`, `receptionist`).
  - Add dynamic Specialty selector displayed when role is `doctor` or `clinic_owner`.
  - Display role and specialty badges in the Invitations table.
  - Update `handleSendInvite` to pass `role` and `specialty`.
- [ ] **Step 3.2: Verify Admin invitations workflow in tests**
  - Run `npx vitest run src/lib/admin/admin.test.ts`.
  - Git commit: `feat(admin): enable role and specialty configuration in invitation modal`.

### Task 4: Upgrade Invitation Acceptance Portal (`/invite/accept`)

- [ ] **Step 4.1: Enhance `/invite/accept/page.tsx` UI**
  - Extract and display invitation details: Clinic name, Assigned Role, and Assigned Specialty.
  - Upon acceptance, store user session with their assigned role and specialty in `localStorage` and `cookies`.
  - Redirect the doctor directly to `/doctor?specialty=<specialty>`, or `/reception` for receptionist, or `/owner/reports` for owner.
- [ ] **Step 4.2: Verify acceptance and routing**
  - Run `npx vitest run src/app/clinic/__tests__/clinic-routing.test.ts`.
  - Git commit: `feat(invite): customize acceptance screen with role and specialty routing`.

### Task 5: End-to-End System Verification

- [ ] **Step 5.1: Run complete test suite**
  - Run `npm test` across all 79+ test suites.
- [ ] **Step 5.2: Verify zero regression on build**
  - Run `npx next build --no-lint` to confirm clean compilation.
- [ ] **Step 5.3: Update documentation in `docs/PROJECT.md`**
  - Document personal Super Admin binding and specialty invitation capabilities in changelog.
