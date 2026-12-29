import { describe, expect, it } from "vitest";
import { buildIskraText, type IskraTextSource } from "../../app/lib/iskra-text";

const lamp: IskraTextSource = {
  title: "Art Deco brass lamp",
  category: "Lighting",
  style: "Art Deco",
  era: "1930s",
  materials: ["Brass", "Glass"],
  colors: ["Gold", "Amber"],
  description: "A brass table lamp with a ribbed glass shade.",
};

describe("buildIskraText (step 15)", () => {
  it("combines title, category, style, era, materials, colors and description in fixed order", () => {
    expect(buildIskraText(lamp)).toBe(
      [
        "Title: Art Deco brass lamp",
        "Category: Lighting",
        "Style: Art Deco",
        "Era: 1930s",
        "Materials: Brass, Glass",
        "Colors: Amber, Gold",
        "Description: A brass table lamp with a ribbed glass shade.",
      ].join("\n"),
    );
  });

  it("does not change when the price changes", () => {
    const cheap = { ...lamp, priceRange: { minVariantPrice: { amount: "490.00", currencyCode: "PLN" } } };
    const expensive = { ...lamp, priceRange: { minVariantPrice: { amount: "720.00", currencyCode: "PLN" } } };
    expect(buildIskraText(cheap)).toBe(buildIskraText(expensive));
    expect(buildIskraText(cheap)).toBe(buildIskraText(lamp));
    expect(buildIskraText(cheap)).not.toMatch(/490|720|PLN/);
  });

  it("does not change when the material or colour order changes", () => {
    const reordered: IskraTextSource = {
      ...lamp,
      materials: ["Glass", "Brass"],
      colors: ["Amber", "Gold"],
    };
    expect(buildIskraText(reordered)).toBe(buildIskraText(lamp));
  });

  it("removes duplicate terms regardless of case and surrounding spaces", () => {
    const messy: IskraTextSource = {
      ...lamp,
      materials: ["  Brass ", "brass", "Glass"],
      colors: ["Gold", "GOLD", "Amber"],
    };
    expect(buildIskraText(messy)).toBe(buildIskraText(lamp));
  });

  it("omits empty fields and collapses inner whitespace", () => {
    const sparse: IskraTextSource = {
      title: "  Silk   blouse ",
      category: null,
      style: "",
      era: undefined,
      materials: [],
      colors: null,
      description: null,
    };
    expect(buildIskraText(sparse)).toBe("Title: Silk blouse");
  });

  it("omits the title line when it is blank and keeps the other fields", () => {
    expect(buildIskraText({ title: "   ", materials: ["Brass"] })).toBe("Materials: Brass");
  });
});
