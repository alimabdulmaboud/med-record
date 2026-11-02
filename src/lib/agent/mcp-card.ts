import { SITE_URL } from "@/lib/config/site";

export interface McpServerCard {
  $schema: string;
  serverInfo: {
    name: string;
    version: string;
    title?: string;
    description?: string;
  };
  name: string;
  title: string;
  description: string;
  version: string;
  homepage: string;
  transport: {
    type: "http" | "sse" | "stdio";
    url: string;
  };
  capabilities: {
    tools: {
      listChanged: boolean;
    };
    resources: {
      subscribe: boolean;
      listChanged: boolean;
    };
    prompts: {
      listChanged: boolean;
    };
  };
}

export function getMcpServerCard(): McpServerCard {
  const info = {
    name: "bseha",
    version: "1.0.0",
    title: "Bseha MCP Server",
    description:
      "Model Context Protocol server for Bseha: search clinical documentation, access public health tracking features, and retrieve clinic services.",
  };

  return {
    $schema: "https://modelcontextprotocol.io/schema/server-card.json",
    serverInfo: {
      name: info.name,
      version: info.version,
      title: info.title,
      description: info.description,
    },
    name: info.name,
    title: info.title,
    description: info.description,
    version: info.version,
    homepage: SITE_URL,
    transport: {
      type: "http",
      url: `${SITE_URL}/mcp`,
    },
    capabilities: {
      tools: {
        listChanged: false,
      },
      resources: {
        subscribe: false,
        listChanged: false,
      },
      prompts: {
        listChanged: false,
      },
    },
  };
}
