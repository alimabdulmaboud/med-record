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
_index._agents.bseha.cc.     3600 IN HTTPS 1 bseha.cc. (alpn="h2,h3" port=443 endpoint="/.well-known/ai-catalog.json" skills="/.well-known/agent-skills/index.json")
_a2a._agents.bseha.cc.       3600 IN HTTPS 1 bseha.cc. (alpn="h2,h3" port=443 endpoint="/mcp")
_agents.bseha.cc.            3600 IN TXT   "v=aid1; index=https://bseha.cc/.well-known/ai-catalog.json; skills=https://bseha.cc/.well-known/agent-skills/index.json; mcp=https://bseha.cc/.well-known/mcp/server-card.json"
```

---

## 3. Cloudflare DNS Configuration

If `bseha.cc` DNS is hosted on Cloudflare:

1. **_index._agents Record:**
   - **Type:** `HTTPS`
   - **Name:** `_index._agents`
   - **Priority:** `1`
   - **Target:** `bseha.cc`
   - **Value / Parameters:** `alpn="h2,h3" port=443 endpoint="/.well-known/ai-catalog.json" skills="/.well-known/agent-skills/index.json"`
   - **TTL:** Auto (or 1 hour)

2. **_a2a._agents Record:**
   - **Type:** `HTTPS`
   - **Name:** `_a2a._agents`
   - **Priority:** `1`
   - **Target:** `bseha.cc`
   - **Value / Parameters:** `alpn="h2,h3" port=443 endpoint="/mcp"`
   - **TTL:** Auto (or 1 hour)

3. **_agents TXT Record (Legacy / Fallback):**
   - **Type:** `TXT`
   - **Name:** `_agents`
   - **Content:** `v=aid1; index=https://bseha.cc/.well-known/ai-catalog.json; skills=https://bseha.cc/.well-known/agent-skills/index.json; mcp=https://bseha.cc/.well-known/mcp/server-card.json`
   - **TTL:** Auto

4. **DNSSEC Activation:**
   - In Cloudflare Dashboard -> **DNS** -> **Settings** -> Click **Enable DNSSEC**.
   - Copy the `DS` record to your domain registrar (e.g., Namecheap, GoDaddy, Porkbun).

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
