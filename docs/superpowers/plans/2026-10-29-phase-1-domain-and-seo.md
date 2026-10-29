# Implementation Plan: Phase 1 — Domain, Canonical Origin, SEO & Permanent Redirects (`myseha.cc`)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish `https://myseha.cc` as the sole canonical origin, configure permanent 301 redirects from legacy Vercel and www domains, generate dynamic SEO metadata, clean up well-known discovery endpoints, and add `noindex` to private/auth pages.

**Architecture:** Create a single source of truth for site/brand configuration (`src/lib/config/site.ts`). Implement apex and legacy host 301 redirects in Next.js middleware. Clean up metadata across layout, sitemap, and robots to eliminate hardcoded old Vercel URLs. Update all OIDC, MCP, and API catalog discovery endpoints to point to `myseha.cc`.

**Tech Stack:** Next.js 15 (App Router), TypeScript, Vitest, Next.js Metadata API.

---

## Global Constraints

- Primary domain: `https://myseha.cc` (Apex, HTTPS, Canonical).
- Brand name: `MySeha` (EN), `سجلي الطبي — MySeha` (AR).
- Disallow indexing on all private/auth routes (`/login`, `/signup`, `/family`, etc.).
- Never weaken existing security headers or tests.
- Zero type errors (`tsc --noEmit`) and 100% test pass rate.

---

## Tasks Breakdown

- [ ] **Task 1: Centralized Site & Brand Configuration (`src/lib/config/site.ts`)**
  - Create `src/lib/config/site.ts` with `SITE_URL`, `BRAND_NAME_AR`, `BRAND_NAME_EN`, and URL helper functions.
  - Add unit tests in `src/lib/config/__tests__/site.test.ts`.

- [ ] **Task 2: Permanent 301 Redirects in Middleware (`src/middleware.ts`)**
  - Update `src/middleware.ts` to redirect any `*.vercel.app` host to `https://myseha.cc` with HTTP 301.
  - Redirect `www.myseha.cc` to `https://myseha.cc` with HTTP 301.
  - Preserve query strings and paths.
  - Add test in `src/lib/security/__tests__/redirects.test.ts`.

- [ ] **Task 3: Dynamic Sitemap & Dynamic Robots (`src/app/sitemap.ts` & `src/app/robots.ts`)**
  - Refactor `src/app/sitemap.ts` to use `SITE_URL` from site config.
  - Implement `src/app/robots.ts` using Next.js Metadata API.
  - Exclude private and clinic routes from sitemap.
  - Test sitemap and robots generation.

- [ ] **Task 4: Metadata, Canonical, OpenGraph, JSON-LD & Noindex Cleanup**
  - Update `src/app/layout.tsx` to use `SITE_URL` for `metadataBase`, `canonical`, and OpenGraph.
  - Add hreflang (`ar-EG`, `en`).
  - Refactor JSON-LD to `Organization` and `WebSite` only, without unverified claims or hardcoded dates.
  - Add `robots: { index: false, follow: false }` to `/login`, `/signup`, `/reset-password`, `/invite/accept`, `/consent`.
  - Update `/services`, `/faq`, and `/clinic` metadata.

- [ ] **Task 5: Update Well-Known Discovery, MCP & LLMs Endpoints**
  - Update `src/app/.well-known/*` route handlers to reference `SITE_URL`.
  - Update `src/app/mcp/route.ts` and its test suite.
  - Update static files in `public/.well-known/`, `public/llms.txt`, and `public/manifest.json`.

- [ ] **Task 6: Verification, Type-Check & Production Build**
  - Run `npm run type-check`.
  - Run `npm run test`.
  - Run `npm run build`.
  - Verify generated head tags and route outputs.
