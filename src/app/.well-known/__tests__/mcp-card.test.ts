import { describe, it, expect } from "vitest";
import { GET as getMcpJson } from "../mcp.json/route";
import { GET as getServerCard } from "../mcp/server-card.json/route";
import { getMcpServerCard } from "@/lib/agent/mcp-card";

describe("MCP Server Card (SEP-1649) Discovery", () => {
  it("generates valid server card with serverInfo.name, version, transport, and capabilities", () => {
    const card = getMcpServerCard();
    expect(card.$schema).toBe(
      "https://modelcontextprotocol.io/schema/server-card.json"
    );
    expect(card.serverInfo).toBeDefined();
    expect(card.serverInfo.name).toBe("bseha");
    expect(card.serverInfo.version).toBe("1.0.0");
    expect(card.name).toBe("bseha");
    expect(card.version).toBe("1.0.0");
    expect(card.transport.type).toBe("http");
    expect(card.transport.url).toBe("https://bseha.cc/mcp");
    expect(card.capabilities.tools).toBeDefined();
  });

  it("serves /.well-known/mcp/server-card.json with SEP-1649 schema", async () => {
    const res = await getServerCard();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/json");

    const json = await res.json();
    expect(json.serverInfo.name).toBe("bseha");
    expect(json.serverInfo.version).toBe("1.0.0");
  });

  it("serves /.well-known/mcp.json with serverInfo required field", async () => {
    const res = await getMcpJson();
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.serverInfo.name).toBe("bseha");
  });
});
