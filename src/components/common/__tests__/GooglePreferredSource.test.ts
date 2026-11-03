import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { GooglePreferredSource } from "../GooglePreferredSource";

describe("GooglePreferredSource Component", () => {
  it("renders badge variant with official Google source preference deeplink", () => {
    const html = renderToString(React.createElement(GooglePreferredSource, { variant: "badge" }));

    expect(html).toContain("https://google.com/preferences/source?q=bseha.cc");
    expect(html).toContain("تابعنا كمصدر مفضل على Google");
    expect(html).toContain("google-add-preferred-source-btn");
  });

  it("renders banner variant with call-to-action and description", () => {
    const html = renderToString(
      React.createElement(GooglePreferredSource, {
        variant: "banner",
        domain: "bseha.cc",
      })
    );

    expect(html).toContain("اجعل بصحة (Bseha) مصدرك الطبي المعتمد على Google");
    expect(html).toContain("https://google.com/preferences/source?q=bseha.cc");
    expect(html).toContain("AI Overviews");
    expect(html).toContain("إضافة كمصدر مفضل بنقرة واحدة");
  });

  it("renders card variant with custom domain", () => {
    const html = renderToString(
      React.createElement(GooglePreferredSource, {
        variant: "card",
        domain: "myseha.cc",
      })
    );

    expect(html).toContain("https://google.com/preferences/source?q=myseha.cc");
    expect(html).toContain("مصدر طبي مفضل على Google");
  });
});
