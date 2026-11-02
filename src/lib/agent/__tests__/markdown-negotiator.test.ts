import { describe, it, expect } from "vitest";
import {
  isMarkdownRequested,
  estimateMarkdownTokens,
  getMarkdownForRoute,
} from "../markdown-negotiator";

describe("Markdown for Agents Content Negotiation", () => {
  describe("isMarkdownRequested", () => {
    it("returns true when Accept contains text/markdown", () => {
      expect(isMarkdownRequested("text/markdown")).toBe(true);
      expect(isMarkdownRequested("text/markdown, text/html;q=0.9")).toBe(true);
      expect(isMarkdownRequested("application/json, text/markdown;q=0.8")).toBe(true);
    });

    it("returns false for standard browser HTML or empty Accept header", () => {
      expect(isMarkdownRequested(null)).toBe(false);
      expect(isMarkdownRequested("")).toBe(false);
      expect(
        isMarkdownRequested("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
      ).toBe(false);
      expect(isMarkdownRequested("application/json")).toBe(false);
    });

    it("returns false if text/markdown has q=0", () => {
      expect(isMarkdownRequested("text/html, text/markdown;q=0")).toBe(false);
    });
  });

  describe("estimateMarkdownTokens", () => {
    it("estimates tokens based on ~4 characters per token", () => {
      expect(estimateMarkdownTokens("")).toBe(0);
      expect(estimateMarkdownTokens("1234")).toBe(1);
      expect(estimateMarkdownTokens("12345678")).toBe(2);
      expect(estimateMarkdownTokens("a".repeat(100))).toBe(25);
    });
  });

  describe("getMarkdownForRoute", () => {
    it("returns structured markdown for homepage /", () => {
      const md = getMarkdownForRoute("/");
      expect(md).toBeDefined();
      expect(md).toContain("بصحة — Bseha");
      expect(md).toContain("ai-train=no");
      expect(md).toContain("Live Queue");
      expect(md).toContain("Pediatrics");
      expect(md).toContain(".well-known/ai-catalog.json");
    });

    it("returns structured markdown for /services", () => {
      const md = getMarkdownForRoute("/services");
      expect(md).toBeDefined();
      expect(md).toContain("خدمات المنصة والقدرات السريرية");
      expect(md).toContain("WHO Child Growth Standards");
      expect(md).toContain("Model Context Protocol - MCP");
    });

    it("returns structured markdown for /faq", () => {
      const md = getMarkdownForRoute("/faq");
      expect(md).toBeDefined();
      expect(md).toContain("الأسئلة الشائعة");
      expect(md).toContain("ai-train=no");
    });

    it("returns null for non-public or unhandled routes", () => {
      expect(getMarkdownForRoute("/clinic/secret")).toBeNull();
      expect(getMarkdownForRoute("/unknown-path")).toBeNull();
    });
  });
});
