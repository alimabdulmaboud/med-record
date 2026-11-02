import { SITE_URL } from "@/lib/config/site";

export interface AgentSkillDefinition {
  name: string;
  type: "skill";
  description: string;
  url: string;
  digest: string;
  tags: string[];
  content: string;
}

export const SKILL_DOCS = {
  "clinic-services-discovery": `---
name: clinic-services-discovery
description: Discover available clinic specialties, doctors, consultation pricing, and queue policies on Bseha.
version: 1.0.0
---

# Clinic Services Discovery Skill

Use this skill when an autonomous agent needs to inspect available clinical specialties, doctors, appointment rules, or queue status on the Bseha platform.

## Endpoints
- **Public API Catalog:** https://bseha.cc/.well-known/api-catalog
- **OpenAPI 3.0 Spec:** https://bseha.cc/openapi.json
- **MCP Server Endpoint:** https://bseha.cc/mcp
- **Services Documentation:** https://bseha.cc/services
`,

  "clinical-growth-and-vaccines": `---
name: clinical-growth-and-vaccines
description: WHO pediatric growth LMS percentile calculations and Egyptian MOH mandatory childhood vaccination tracker.
version: 1.0.0
---

# Clinical Growth & Vaccines Skill

Use this skill when analyzing pediatric patient anthropometrics against official World Health Organization (WHO) Child Growth Standards (LMS tables) or verifying mandatory Egyptian Ministry of Health (MOH) childhood vaccination milestones.

## Standards Supported
- **WHO 2006 (0-5 years) & WHO 2007 (5-19 years):** Weight-for-age, Length/Height-for-age, Head Circumference-for-age, BMI-for-age.
- **Egyptian MOH Immunization:** Birth, 2 months, 4 months, 6 months, 9 months, 12 months, 18 months.
`,

  "digital-prescription-verification": `---
name: digital-prescription-verification
description: Verify authenticity of electronic prescriptions via QR code tokens and cryptographic checksums.
version: 1.0.0
---

# Digital Prescription Verification Skill

Use this skill when verifying an electronic prescription issued by a licensed Bseha clinic.

## Verification Flow
1. Extract the 32-character token from the prescription QR code or letterhead.
2. Query the unauthenticated public verification endpoint: \`https://bseha.cc/share/rx/<token>\`.
3. Check digital authenticity seal, doctor license status, and tamper detection checksum.
`,
};

export const SKILL_DIGESTS = {
  "clinic-services-discovery":
    "sha256:d824d5ba7960fc5a3e1c6e1beaa3a35b1d9d9bb73a87fb255ca8d35e165445ea",
  "clinical-growth-and-vaccines":
    "sha256:0d96d2999cf3ba85b0d0e6aa4d758c0678d8a74ec46e9198656191b4fcb51cb9",
  "digital-prescription-verification":
    "sha256:45ee83cb3031dd7cf1c5d95e0c8121f2fbc56e75aa54d7ddfb5f9a65fdbad6cf",
};

export function getAgentSkillsList(): AgentSkillDefinition[] {
  return [
    {
      name: "clinic-services-discovery",
      type: "skill",
      description:
        "Discover available clinic specialties, doctors, consultation pricing, and queue policies on Bseha.",
      url: `${SITE_URL}/.well-known/agent-skills/clinic-services-discovery/SKILL.md`,
      digest: SKILL_DIGESTS["clinic-services-discovery"],
      tags: ["clinic", "directory", "specialties", "bseha"],
      content: SKILL_DOCS["clinic-services-discovery"],
    },
    {
      name: "clinical-growth-and-vaccines",
      type: "skill",
      description:
        "WHO pediatric growth LMS percentile calculations and Egyptian MOH mandatory childhood vaccination tracker.",
      url: `${SITE_URL}/.well-known/agent-skills/clinical-growth-and-vaccines/SKILL.md`,
      digest: SKILL_DIGESTS["clinical-growth-and-vaccines"],
      tags: ["pediatrics", "growth", "vaccines", "who", "egyptian-moh"],
      content: SKILL_DOCS["clinical-growth-and-vaccines"],
    },
    {
      name: "digital-prescription-verification",
      type: "skill",
      description:
        "Verify authenticity of electronic prescriptions via QR code tokens and cryptographic checksums.",
      url: `${SITE_URL}/.well-known/agent-skills/digital-prescription-verification/SKILL.md`,
      digest: SKILL_DIGESTS["digital-prescription-verification"],
      tags: ["prescription", "qr", "verification", "pharmacy"],
      content: SKILL_DOCS["digital-prescription-verification"],
    },
  ];
}

export function getAgentSkillsIndex() {
  const skills = getAgentSkillsList().map(({ content, ...rest }) => rest);
  return {
    $schema: "https://agentskills.io/schema/v0.2.0/index.json",
    name: "Bseha Agent Skills",
    version: "1.0.0",
    description:
      "Clinical workflow, specialty scoring, and queue discovery skills for Bseha.",
    skills,
  };
}
