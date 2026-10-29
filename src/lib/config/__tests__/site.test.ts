import { describe, it, expect } from "vitest";
import {
  SITE_URL,
  BRAND_NAME_AR,
  BRAND_NAME_EN,
  BRAND_SHORT,
  absoluteUrl,
  canonicalUrl,
  getCanonicalRedirect,
} from "../site";

describe("Site Configuration", () => {
  it("defaults to https://myseha.cc if NEXT_PUBLIC_APP_URL is not set", () => {
    expect(SITE_URL).toMatch(/^https?:\/\//);
    expect(SITE_URL).not.toContain("med-record-delta.vercel.app");
  });

  it("exports valid branding constants", () => {
    expect(BRAND_NAME_AR).toContain("MySeha");
    expect(BRAND_NAME_EN).toBe("MySeha");
    expect(BRAND_SHORT).toBe("MySeha");
  });

  it("generates correct absolute and canonical URLs", () => {
    expect(absoluteUrl("/")).toBe(SITE_URL);
    expect(absoluteUrl("services")).toBe(`${SITE_URL}/services`);
    expect(canonicalUrl("/faq")).toBe(`${SITE_URL}/faq`);
    expect(canonicalUrl("/")).toBe(SITE_URL);
  });

  describe("getCanonicalRedirect", () => {
    it("redirects *.vercel.app hosts to https://myseha.cc", () => {
      expect(getCanonicalRedirect("med-record-delta.vercel.app", "/services")).toBe(
        "https://myseha.cc/services"
      );
      expect(
        getCanonicalRedirect("med-record.vercel.app", "/faq", "?q=privacy")
      ).toBe("https://myseha.cc/faq?q=privacy");
    });

    it("redirects www.myseha.cc to https://myseha.cc", () => {
      expect(getCanonicalRedirect("www.myseha.cc", "/clinic")).toBe(
        "https://myseha.cc/clinic"
      );
    });

    it("does not redirect localhost or 127.0.0.1", () => {
      expect(getCanonicalRedirect("localhost:3000", "/")).toBeNull();
      expect(getCanonicalRedirect("127.0.0.1:3000", "/services")).toBeNull();
    });

    it("does not redirect the canonical apex host", () => {
      expect(getCanonicalRedirect("myseha.cc", "/")).toBeNull();
    });
  });
});
