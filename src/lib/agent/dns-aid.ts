/**
 * DNS for AI Discovery (DNS-AID) Record Specifications
 * References:
 * - draft-mozleywilliams-dnsop-dnsaid
 * - RFC 9460 (Service Binding and Parameter Specification via the DNS SVCB and HTTPS Resource Records)
 */

export interface DnsAidRecord {
  name: string;
  type: "HTTPS" | "SVCB" | "TXT";
  priority?: number;
  target?: string;
  params?: Record<string, string | number>;
  value?: string;
  description: string;
}

export const DNS_AID_CONFIG = {
  domain: "bseha.cc",
  ttl: 3600,
  dnssec: true,
  records: [
    {
      name: "_index._agents.bseha.cc.",
      type: "SVCB",
      priority: 1,
      target: "bseha.cc.",
      params: {
        alpn: "h2,http/1.1",
        port: 443,
        mandatory: "alpn,port",
        endpoint: "/.well-known/ai-catalog.json",
        skills: "/.well-known/agent-skills/index.json",
      },
      description: "Primary DNS-AID agent discovery index (SVCB ServiceMode)",
    },
    {
      name: "_index._agents.bseha.cc.",
      type: "HTTPS",
      priority: 1,
      target: "bseha.cc.",
      params: {
        alpn: "h2,http/1.1",
        port: 443,
        mandatory: "alpn,port",
        endpoint: "/.well-known/ai-catalog.json",
        skills: "/.well-known/agent-skills/index.json",
      },
      description: "Primary DNS-AID agent discovery index (HTTPS ServiceMode)",
    },
    {
      name: "_a2a._agents.bseha.cc.",
      type: "SVCB",
      priority: 1,
      target: "bseha.cc.",
      params: {
        alpn: "a2a",
        port: 443,
        mandatory: "alpn,port",
        endpoint: "/mcp",
      },
      description: "Agent-to-Agent (A2A) interaction gateway (SVCB)",
    },
    {
      name: "_a2a._agents.bseha.cc.",
      type: "HTTPS",
      priority: 1,
      target: "bseha.cc.",
      params: {
        alpn: "a2a",
        port: 443,
        mandatory: "alpn,port",
        endpoint: "/mcp",
      },
      description: "Agent-to-Agent (A2A) interaction gateway (HTTPS)",
    },
    {
      name: "_mcp._agents.bseha.cc.",
      type: "SVCB",
      priority: 1,
      target: "bseha.cc.",
      params: {
        alpn: "mcp",
        port: 443,
        mandatory: "alpn,port",
        endpoint: "/.well-known/mcp/server-card.json",
      },
      description: "Model Context Protocol (MCP) server gateway (SVCB)",
    },
    {
      name: "_mcp._agents.bseha.cc.",
      type: "HTTPS",
      priority: 1,
      target: "bseha.cc.",
      params: {
        alpn: "mcp",
        port: 443,
        mandatory: "alpn,port",
        endpoint: "/.well-known/mcp/server-card.json",
      },
      description: "Model Context Protocol (MCP) server gateway (HTTPS)",
    },
    {
      name: "_catalog._agents.bseha.cc.",
      type: "TXT",
      value: "url=https://bseha.cc/.well-known/ai-catalog.json",
      description: "ARD capability manifest URL discovery record",
    },
    {
      name: "_index._agents.bseha.cc.",
      type: "TXT",
      value:
        "v=aid1; index=https://bseha.cc/.well-known/ai-catalog.json; skills=https://bseha.cc/.well-known/agent-skills/index.json; mcp=https://bseha.cc/.well-known/mcp/server-card.json",
      description: "DNS-AID index fallback TXT descriptor",
    },
    {
      name: "_agents.bseha.cc.",
      type: "TXT",
      value:
        "v=aid1; index=https://bseha.cc/.well-known/ai-catalog.json; skills=https://bseha.cc/.well-known/agent-skills/index.json; mcp=https://bseha.cc/.well-known/mcp/server-card.json",
      description: "Fallback TXT discovery descriptor for legacy DNS resolvers",
    },
  ] as DnsAidRecord[],
};

/**
 * Generates standard RFC 1035 / RFC 9460 BIND master zone file records
 */
export function generateBindZoneRecords(): string {
  const lines: string[] = [
    "; ----------------------------------------------------------------",
    "; DNS for AI Discovery (DNS-AID) Records for bseha.cc",
    "; RFC 9460 (SVCB/HTTPS) & draft-mozleywilliams-dnsop-dnsaid",
    "; Ensure DNSSEC is enabled for authenticated validation.",
    "; ----------------------------------------------------------------",
  ];

  for (const record of DNS_AID_CONFIG.records) {
    if (
      (record.type === "HTTPS" || record.type === "SVCB") &&
      record.priority &&
      record.target &&
      record.params
    ) {
      const paramStr = Object.entries(record.params)
        .map(([k, v]) => `${k}="${v}"`)
        .join(" ");
      lines.push(
        `${record.name.padEnd(28)} ${DNS_AID_CONFIG.ttl} IN ${record.type.padEnd(5)} ${record.priority} ${record.target} (${paramStr})`
      );
    } else if (record.type === "TXT" && record.value) {
      lines.push(
        `${record.name.padEnd(28)} ${DNS_AID_CONFIG.ttl} IN TXT   "${record.value}"`
      );
    }
  }

  return lines.join("\n");
}
