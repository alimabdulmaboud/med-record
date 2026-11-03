import { SITE_URL } from "@/lib/config/site";

export const runtime = "edge";

export async function GET() {
  const content = `# auth.md — Agent Authentication & Onboarding Specification

- **Platform:** بصحة — Bseha (Clinical SaaS & Family Health Portal)
- **Host:** ${SITE_URL}
- **Authorization Server:** ${SITE_URL}/.well-known/oauth-authorization-server
- **Protected Resource:** ${SITE_URL}/.well-known/oauth-protected-resource
- **Registration Endpoint:** ${SITE_URL}/invite/accept
- **Claim Endpoint:** ${SITE_URL}/invite/accept
- **Token Endpoint:** ${SITE_URL}/api/auth/token
- **Revocation Endpoint:** ${SITE_URL}/api/auth/token

---

## 1. Overview for Autonomous AI Agents

Bseha is a multi-clinic SaaS platform that strictly follows zero-trust security and tenant isolation principles:
1. **Clinical Privacy Guarantee:** Clinical tables (diagnoses, medical notes, growth curves, medications) are protected by Row Level Security (RLS) with Default Deny policies. Medical data is never exposed to unauthenticated agents, search crawlers, or platform administrators.
2. **Invitation-Only Access:** In accordance with platform governance, clinical access requires a valid clinic invitation (\`/invite/accept\`). Agents acting on behalf of a clinic or physician must authenticate using authorized OAuth bearer tokens or API credentials.
3. **Public Discovery Endpoints:** Public directories, OpenAPI specifications, Model Context Protocol (MCP) servers, and public triage tools are accessible without credentials.

---

## 2. Authentication Methods Supported

- **Bearer JWT (OAuth 2.0 / OIDC):**
  Pass your signed JWT bearer token in the \`Authorization\` HTTP header:
  \`Authorization: Bearer <access_token>\`
- **Client Credentials Flow:**
  For machine-to-machine (M2M) clinic automation agents:
  \`POST /api/auth/token\` with \`grant_type=client_credentials\`.
- **API Key:**
  For authenticated medical devices and laboratory integrations:
  \`X-API-Key: <api_key>\`

---

## 3. Supported Scopes

| Scope | Description | Access Level |
|---|---|---|
| \`openid\` | OpenID Connect identity | Basic |
| \`profile\` | Clinic or professional profile | Read |
| \`email\` | Registered account email | Read |
| \`clinic:public:read\` | Public clinic info & available specialties | Public |
| \`health_records:read\` | Clinical records (requires explicit patient consent) | Restricted / Doctor Only |

---

## 4. Agent Registration & Claiming Flow (Auth.md Specification)

### 4.1 Standalone Registration & Claim Flow
- **Target Audience:** Autonomous AI agents, clinic automation assistants, and healthcare interoperability bots.
- **Registration URI:** \`${SITE_URL}/invite/accept\`
- **Claim URI:** \`${SITE_URL}/invite/accept\`
- **Token URI:** \`${SITE_URL}/api/auth/token\`
- **Revocation URI:** \`${SITE_URL}/api/auth/token\`

\`\`\`json
{
  "agent_auth": {
    "skill": "${SITE_URL}/auth.md",
    "register_uri": "${SITE_URL}/invite/accept",
    "claim_uri": "${SITE_URL}/invite/accept",
    "revocation_uri": "${SITE_URL}/api/auth/token",
    "identity_types_supported": ["identity_assertion", "anonymous"],
    "identity_assertion": {
      "assertion_types_supported": [
        "urn:ietf:params:oauth:token-type:id-jag",
        "verified_email"
      ]
    },
    "anonymous": {
      "credential_types_supported": ["token", "api_key"]
    },
    "events_supported": [
      "https://schemas.openid.net/secevent/oauth/event-type/token-revocation"
    ]
  }
}
\`\`\`

### 4.2 Step-by-Step Ceremony
1. **Invitation Receipt:** A clinic owner or physician invites the agent to the clinic workspace with an invitation token.
2. **Registration / Token Exchange:** The agent sends a registration request to \`${SITE_URL}/invite/accept\` or exchanges credentials via \`POST /api/auth/token\`:
   \`\`\`bash
   curl -X POST "${SITE_URL}/api/auth/token" \\
     -H "Content-Type: application/json" \\
     -d '{"grant_type": "client_credentials", "client_id": "AGENT_ID", "client_secret": "AGENT_SECRET"}'
   \`\`\`
3. **Authenticated Operations:** Use the returned bearer token in all subsequent requests with \`Authorization: Bearer <access_token>\`.
4. **Session Revocation:** Agents can revoke tokens at \`${SITE_URL}/api/auth/token\`.
`;

  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
