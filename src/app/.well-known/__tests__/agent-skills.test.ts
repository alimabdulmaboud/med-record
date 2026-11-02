import { describe, it, expect } from "vitest";
import { GET as getSkillsIndex } from "../agent-skills/index.json/route";
import { GET as getSkillDoc } from "../agent-skills/[skill]/SKILL.md/route";
import { getAgentSkillsIndex, getAgentSkillsList } from "@/lib/agent/skills-catalog";

describe("Agent Skills Discovery Index (v0.2.0)", () => {
  it("generates valid skills index adhering to Agent Skills RFC v0.2.0 schema", () => {
    const index = getAgentSkillsIndex();
    expect(index.$schema).toBe("https://agentskills.io/schema/v0.2.0/index.json");
    expect(index.skills).toBeInstanceOf(Array);
    expect(index.skills.length).toBeGreaterThanOrEqual(3);

    for (const skill of index.skills) {
      expect(skill.name).toBeDefined();
      expect(skill.type).toBe("skill");
      expect(skill.description).toBeDefined();
      expect(skill.url).toContain(".well-known/agent-skills");
      expect(skill.digest).toMatch(/^sha256:[a-f0-9]{64}$/);
    }
  });

  it("serves /.well-known/agent-skills/index.json via route handler", async () => {
    const res = await getSkillsIndex();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/json");

    const json = await res.json();
    expect(json.name).toBe("Bseha Agent Skills");
    expect(json.skills).toHaveLength(3);
  });

  it("serves individual SKILL.md via dynamic route handler", async () => {
    const res = await getSkillDoc(new Request("https://bseha.cc"), {
      params: Promise.resolve({ skill: "clinic-services-discovery" }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/markdown");

    const text = await res.text();
    expect(text).toContain("name: clinic-services-discovery");
    expect(text).toContain("# Clinic Services Discovery Skill");
  });

  it("returns 404 for unknown skill doc", async () => {
    const res = await getSkillDoc(new Request("https://bseha.cc"), {
      params: Promise.resolve({ skill: "nonexistent-skill" }),
    });
    expect(res.status).toBe(404);
  });
});
