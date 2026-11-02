import { describe, it, expect } from "vitest";
import { WEBMCP_TOOLS, registerWebMcpTools } from "../webmcp";

describe("WebMCP Browser Agent Tools Specification", () => {
  it("defines standard WebMCP tools with schemas and execute functions", () => {
    expect(WEBMCP_TOOLS.length).toBeGreaterThanOrEqual(3);

    const specialtiesTool = WEBMCP_TOOLS.find(
      (t) => t.name === "lookup_clinic_specialties"
    );
    expect(specialtiesTool).toBeDefined();
    expect(specialtiesTool?.inputSchema.type).toBe("object");

    const bmiTool = WEBMCP_TOOLS.find((t) => t.name === "calculate_bmi");
    expect(bmiTool).toBeDefined();
    expect(bmiTool?.inputSchema.required).toContain("weightKg");
    expect(bmiTool?.inputSchema.required).toContain("heightCm");

    const rxTool = WEBMCP_TOOLS.find((t) => t.name === "verify_prescription");
    expect(rxTool).toBeDefined();
    expect(rxTool?.inputSchema.required).toContain("token");
  });

  it("executes lookup_clinic_specialties tool correctly", async () => {
    const specialtiesTool = WEBMCP_TOOLS.find(
      (t) => t.name === "lookup_clinic_specialties"
    );
    const all = await specialtiesTool!.execute({});
    expect(all).toHaveLength(11);

    const pediatrics = await specialtiesTool!.execute({ category: "pediatrics" });
    expect(pediatrics).toHaveLength(1);
    expect(pediatrics[0].id).toBe("pediatrics");
  });

  it("executes calculate_bmi tool and stratifies health categories", async () => {
    const bmiTool = WEBMCP_TOOLS.find((t) => t.name === "calculate_bmi");
    const result = await bmiTool!.execute({ weightKg: 70, heightCm: 175 });
    expect(result.bmi).toBe(22.9);
    expect(result.category).toBe("Normal weight");
    expect(result.healthyWeightRange.minKg).toBeCloseTo(56.7, 0);
  });

  it("executes verify_prescription tool with format validation", async () => {
    const rxTool = WEBMCP_TOOLS.find((t) => t.name === "verify_prescription");
    const valid = await rxTool!.execute({
      token: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
    });
    expect(valid.validFormat).toBe(true);
    expect(valid.verificationUrl).toBe(
      "https://bseha.cc/share/rx/a1b2c3d4e5f60718293a4b5c6d7e8f90"
    );

    const invalid = await rxTool!.execute({ token: "invalid-token" });
    expect(invalid.validFormat).toBe(false);
    expect(invalid.verificationUrl).toBeNull();
  });

  it("registers gracefully when document.modelContext is mock-present", async () => {
    const registered: any[] = [];
    const mockModelContext = {
      registerTool: (tool: any) => {
        registered.push(tool);
        return Promise.resolve();
      },
    };

    // Polyfill global document for test
    const originalDocument = (global as any).document;
    (global as any).document = {
      modelContext: mockModelContext,
    };

    const results = await registerWebMcpTools();
    expect(results).toHaveLength(WEBMCP_TOOLS.length);
    expect(registered).toHaveLength(WEBMCP_TOOLS.length);
    expect(registered[0].name).toBe("lookup_clinic_specialties");

    (global as any).document = originalDocument;
  });
});
