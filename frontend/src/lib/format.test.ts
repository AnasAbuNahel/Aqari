import { describe, expect, it } from "vitest";
import { compact, monthlyPayment, price, waLink } from "./format";

describe("format", () => {
  it("formats prices per language and currency", () => {
    expect(price("2450000", "SAR", "en")).toBe("SAR 2,450,000");
    expect(price(95000, "AED", "ar")).toBe("95,000 د.إ");
  });
  it("compacts map pin prices", () => {
    expect(compact(2450000, "en")).toBe("2.45M");
    expect(compact(3000000, "en")).toBe("3M");
    expect(compact(85000, "en")).toBe("85K");
    expect(compact(85000, "ar")).toBe("85 ألف");
  });
  it("computes an amortised monthly instalment", () => {
    // 1,000,000 over 25 years at 4.5% ≈ 5,558.
    expect(Math.round(monthlyPayment(1_000_000, 4.5, 25))).toBe(5558);
    expect(monthlyPayment(120_000, 0, 10)).toBe(1000);
    expect(monthlyPayment(0, 5, 10)).toBe(0);
  });
  it("builds safe wa.me links", () => {
    expect(waLink("+966 50-123", "Hi & bye")).toBe("https://wa.me/96650123?text=Hi%20%26%20bye");
  });
});
