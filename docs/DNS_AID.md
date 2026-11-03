# DNS for AI Discovery (DNS-AID) Specification & Deployment Guide

This document details the configuration of **DNS for AI Discovery (DNS-AID)** for `bseha.cc` per [draft-mozleywilliams-dnsop-dnsaid](https://datatracker.ietf.org/doc/draft-mozleywilliams-dnsop-dnsaid/) and [RFC 9460](https://www.rfc-editor.org/rfc/rfc9460) (Service Binding via HTTPS Resource Records).

---

## 1. Overview

DNS-AID enables autonomous AI agents and resolvers to discover the entry points, skill indexes, ARD manifests, and Model Context Protocol (MCP) gateways of `bseha.cc` through standard DNS lookups without requiring initial web scraping.

DNSSEC signing is mandatory for DNS-AID zones so that validating resolvers can verify the authenticity and integrity of the discovery records.

---

## 2. Standard BIND Zone File Records

Add the following records to your authoritative DNS zone (`bseha.cc`):

```text
; ----------------------------------------------------------------
; DNS for AI Discovery (DNS-AID) Records for bseha.cc
; RFC 9460 (SVCB/HTTPS) & draft-mozleywilliams-dnsop-dnsaid
; Ensure DNSSEC is enabled for authenticated validation.
; ----------------------------------------------------------------

; 1. Primary DNS-AID Index (SVCB & HTTPS)
_index._agents.bseha.cc.     3600 IN SVCB  1 bseha.cc. (alpn="h2,http/1.1" port=443 mandatory=alpn,port endpoint="/.well-known/ai-catalog.json" skills="/.well-known/agent-skills/index.json")
_index._agents.bseha.cc.     3600 IN HTTPS 1 bseha.cc. (alpn="h2,http/1.1" port=443 mandatory=alpn,port endpoint="/.well-known/ai-catalog.json" skills="/.well-known/agent-skills/index.json")
_index._agents.bseha.cc.     3600 IN TXT   "v=aid1; index=https://bseha.cc/.well-known/ai-catalog.json; skills=https://bseha.cc/.well-known/agent-skills/index.json; mcp=https://bseha.cc/.well-known/mcp/server-card.json"

; 2. Agent-to-Agent (A2A) Gateway (SVCB & HTTPS)
_a2a._agents.bseha.cc.       3600 IN SVCB  1 bseha.cc. (alpn="a2a" port=443 mandatory=alpn,port endpoint="/mcp")
_a2a._agents.bseha.cc.       3600 IN HTTPS 1 bseha.cc. (alpn="a2a" port=443 mandatory=alpn,port endpoint="/mcp")

; 3. Model Context Protocol (MCP) Server Gateway (SVCB & HTTPS)
_mcp._agents.bseha.cc.       3600 IN SVCB  1 bseha.cc. (alpn="mcp" port=443 mandatory=alpn,port endpoint="/.well-known/mcp/server-card.json")
_mcp._agents.bseha.cc.       3600 IN HTTPS 1 bseha.cc. (alpn="mcp" port=443 mandatory=alpn,port endpoint="/.well-known/mcp/server-card.json")

; 4. ARD Capability Manifest TXT Pointer
_catalog._agents.bseha.cc.   3600 IN TXT   "url=https://bseha.cc/.well-known/ai-catalog.json"

; 5. Fallback Root TXT Descriptor
_agents.bseha.cc.            3600 IN TXT   "v=aid1; index=https://bseha.cc/.well-known/ai-catalog.json; skills=https://bseha.cc/.well-known/agent-skills/index.json; mcp=https://bseha.cc/.well-known/mcp/server-card.json"

; 6. Google Search Console Verification TXT Record
bseha.cc.                    3600 IN TXT   "google-site-verification=0x-Gclobd12rVrtEABXgE0IN4Jpohqpk66VSAPJI4AE"
```

---

## 3. Cloudflare DNS Configuration

If `bseha.cc` DNS is hosted on Cloudflare (Dashboard -> **DNS** -> **Records**):

1. **_index._agents Record:**
   - **Type:** `SVCB` (or `HTTPS`)
   - **Name:** `_index._agents`
   - **Priority:** `1`
   - **Target:** `bseha.cc`
   - **Value / SvcParams:** `alpn="h2,http/1.1" port=443 mandatory=alpn,port endpoint="/.well-known/ai-catalog.json" skills="/.well-known/agent-skills/index.json"`
   - **TTL:** Auto (or 1 hour)

2. **_a2a._agents Record:**
   - **Type:** `SVCB` (or `HTTPS`)
   - **Name:** `_a2a._agents`
   - **Priority:** `1`
   - **Target:** `bseha.cc`
   - **Value / SvcParams:** `alpn="a2a" port=443 mandatory=alpn,port endpoint="/mcp"`
   - **TTL:** Auto (or 1 hour)

3. **_mcp._agents Record:**
   - **Type:** `SVCB` (or `HTTPS`)
   - **Name:** `_mcp._agents`
   - **Priority:** `1`
   - **Target:** `bseha.cc`
   - **Value / SvcParams:** `alpn="mcp" port=443 mandatory=alpn,port endpoint="/.well-known/mcp/server-card.json"`
   - **TTL:** Auto (or 1 hour)

4. **_catalog._agents Record (for ARD Manifest):**
   - **Type:** `TXT`
   - **Name:** `_catalog._agents`
   - **Content:** `url=https://bseha.cc/.well-known/ai-catalog.json`
   - **TTL:** Auto

5. **_index._agents TXT Fallback:**
   - **Type:** `TXT`
   - **Name:** `_index._agents`
   - **Content:** `v=aid1; index=https://bseha.cc/.well-known/ai-catalog.json; skills=https://bseha.cc/.well-known/agent-skills/index.json; mcp=https://bseha.cc/.well-known/mcp/server-card.json`
   - **TTL:** Auto

6. **_agents TXT Record (Legacy / Fallback):**
   - **Type:** `TXT`
   - **Name:** `_agents`
   - **Content:** `v=aid1; index=https://bseha.cc/.well-known/ai-catalog.json; skills=https://bseha.cc/.well-known/agent-skills/index.json; mcp=https://bseha.cc/.well-known/mcp/server-card.json`
   - **TTL:** Auto

7. **Google Search Console Verification TXT Record:**
   - **Type:** `TXT`
   - **Name:** `@` (or `bseha.cc`)
   - **Content:** `google-site-verification=0x-Gclobd12rVrtEABXgE0IN4Jpohqpk66VSAPJI4AE`
   - **TTL:** Auto

8. **DNSSEC Activation (Mandatory for Authenticated Resolvers):**
   - In Cloudflare Dashboard -> **DNS** -> **Settings** -> Click **Enable DNSSEC**.
   - Copy the `DS` record parameters (Key Tag, Algorithm, Digest Type, Digest) to your domain registrar (e.g. host-in.net / Namecheap / Porkbun).

---

## 4. Verification

Verify the records using `dig` or `delv`:

```bash
# Query the DNS-AID index record
dig HTTPS _index._agents.bseha.cc +dnssec

# Query the A2A gateway record
dig HTTPS _a2a._agents.bseha.cc +dnssec

# Query fallback TXT
dig TXT _agents.bseha.cc +short
```
