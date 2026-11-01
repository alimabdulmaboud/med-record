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
  it("defaults to https://bseha.cc if NEXT_PUBLIC_APP_URL is not set", () => {
    expect(SITE_URL).toMatch(/^https?:\/\//);
    expect(SITE_URL).not.toContain("med-record-delta.vercel.app");
    expect(SITE_URL).toBe("https://bseha.cc");
  });

  it("exports valid branding constants", () => {
    expect(BRAND_NAME_AR).toBe("بصحة — Bseha");
    expect(BRAND_NAME_EN).toBe("Bseha");
    expect(BRAND_SHORT).toBe("بصحة");
  });

  it("generates correct absolute and canonical URLs", () => {
    expect(absoluteUrl("/")).toBe(SITE_URL);
    expect(absoluteUrl("services")).toBe(`${SITE_URL}/services`);
    expect(canonicalUrl("/faq")).toBe(`${SITE_URL}/faq`);
    expect(canonicalUrl("/")).toBe(SITE_URL);
  });

  describe("getCanonicalRedirect", () => {
    it("redirects *.vercel.app hosts to https://bseha.cc", () => {
      expect(getCanonicalRedirect("med-record-delta.vercel.app", "/services")).toBe(
        "https://bseha.cc/services"
      );
      expect(
        getCanonicalRedirect("med-record.vercel.app", "/faq", "?q=privacy")
      ).toBe("https://bseha.cc/faq?q=privacy");
    });

    it("redirects www.bseha.cc to https://bseha.cc", () => {
      expect(getCanonicalRedirect("www.bseha.cc", "/clinic")).toBe(
        "https://bseha.cc/clinic"
      );
    });

    it("redirects myseha.cc and www.myseha.cc to https://bseha.cc", () => {
      expect(getCanonicalRedirect("myseha.cc", "/family")).toBe(
        "https://bseha.cc/family"
      );
      expect(getCanonicalRedirect("www.myseha.cc", "/family")).toBe(
        "https://bseha.cc/family"
      );
    });

    it("does not redirect localhost or 127.0.0.1", () => {
      expect(getCanonicalRedirect("localhost:3000", "/")).toBeNull();
      expect(getCanonicalRedirect("127.0.0.1:3000", "/services")).toBeNull();
    });

    it("does not redirect the canonical apex host", () => {
      expect(getCanonicalRedirect("bseha.cc", "/")).toBeNull();
    });
  });
});
