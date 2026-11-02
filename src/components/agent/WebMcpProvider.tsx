"use client";

import { useEffect } from "react";
import { registerWebMcpTools } from "@/lib/agent/webmcp";

export function WebMcpProvider() {
  useEffect(() => {
    const controller = new AbortController();
    registerWebMcpTools(controller.signal);

    return () => {
      controller.abort();
    };
  }, []);

  return null;
}
