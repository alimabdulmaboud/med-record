import { SITE_URL } from "@/lib/config/site";

export const runtime = "edge";

export async function GET() {
  const content = `# Agent Authentication & Onboarding Specification (Auth.md)

- **Platform:** بصحة — Bseha (Clinical SaaS & Family Health Portal)
- **Host:** ${SITE_URL}
- **Authorization Server:** ${SITE_URL}/.well-known/oauth-authorization-server
- **Protected Resource:** ${SITE_URL}/.well-known/oauth-protected-resource
- **Registration Endpoint:** ${SITE_URL}/invite/accept
- **Token Endpoint:** ${SITE_URL}/api/auth/token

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

## 4. Agent Registration & Claiming Workflow

1. **Invitation Receipt:** A clinic owner or physician invites the agent to the clinic workspace.
2. **Registration / Token Exchange:** The agent visits \`${SITE_URL}/invite/accept\` with the invitation token or calls \`POST /api/auth/token\` with the registration credential.
3. **Session Revocation:** Agents can revoke tokens at \`${SITE_URL}/api/auth/token\`.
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
