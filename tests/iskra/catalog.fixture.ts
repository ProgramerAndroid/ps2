// Fixed fictional catalog A–H for ISKRA tests. Prices are PLN. Product and variant IDs are
// distinct and use the Shopify GID format. Products use the ProductCard data shape.

import type { ProductCardData } from "~/components/ProductCard";

export type IskraFixtureKey = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";

export type IskraFixtureVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
};

export type IskraFixtureProduct = {
  key: IskraFixtureKey;
  /** False for unpublished products: the Storefront API does not return them. */
  published: boolean;
  product: ProductCardData;
  variants: IskraFixtureVariant[];
};

const PLN = "PLN" as const;

function price(amount: number) {
  return { amount: amount.toFixed(2), currencyCode: PLN };
}

function product(
  handle: string,
  title: string,
  amount: number,
  availableForSale: boolean,
): ProductCardData {
  const image = {
    url: `https://cdn.shopify.com/fixture/${handle}.jpg`,
    altText: title,
    width: 1200,
    height: 1200,
  };
  return {
    handle,
    title,
    featuredImage: image,
    images: { nodes: [{ url: image.url, altText: title }] },
    availableForSale,
    priceRange: { minVariantPrice: price(amount) },
    // No sale in the fixture: compare-at equals the price.
    compareAtPriceRange: { minVariantPrice: price(amount) },
  };
}

export const ISKRA_TEST_CATALOG: readonly IskraFixtureProduct[] = [
  {
    key: "A",
    published: true,
    product: product("art-deco-brass-lamp", "Art Deco brass lamp", 490, true),
    variants: [{ id: "gid://shopify/ProductVariant/2001", title: "Default", availableForSale: true }],
  },
  {
    key: "B",
    published: true,
    product: product("art-deco-brass-lamp-sold", "Art Deco brass lamp", 390, false),
    variants: [{ id: "gid://shopify/ProductVariant/2002", title: "Default", availableForSale: false }],
  },
  {
    key: "C",
    published: true,
    product: product("art-deco-walnut-side-table", "Art Deco walnut side table", 650, true),
    variants: [{ id: "gid://shopify/ProductVariant/2003", title: "Default", availableForSale: true }],
  },
  {
    key: "D",
    published: true,
    product: product("art-deco-glass-vase", "Art Deco glass vase", 120, true),
    variants: [{ id: "gid://shopify/ProductVariant/2004", title: "Default", availableForSale: true }],
  },
  {
    key: "E",
    published: true,
    product: product("milk-glass-lamp", "Milk glass lamp", 720, true),
    variants: [{ id: "gid://shopify/ProductVariant/2005", title: "Default", availableForSale: true }],
  },
  {
    key: "F",
    published: true,
    product: product("silk-blouse", "Silk blouse", 180, true),
    variants: [
      { id: "gid://shopify/ProductVariant/2006", title: "S", availableForSale: false },
      { id: "gid://shopify/ProductVariant/2007", title: "M", availableForSale: true },
    ],
  },
  {
    key: "G",
    published: false,
    product: product("brass-wall-sconce", "Brass wall sconce", 250, true),
    variants: [{ id: "gid://shopify/ProductVariant/2008", title: "Default", availableForSale: true }],
  },
  {
    key: "H",
    published: true,
    product: product("ceramic-lamp", "Ceramic lamp", 350, true),
    variants: [{ id: "gid://shopify/ProductVariant/2009", title: "Default", availableForSale: true }],
  },
];

export function getIskraFixture(key: IskraFixtureKey): IskraFixtureProduct {
  const found = ISKRA_TEST_CATALOG.find((item) => item.key === key);
  if (!found) throw new Error(`Unknown ISKRA fixture ${key}`);
  return found;
}

/** Product GID for a fixture key, e.g. A -> gid://shopify/Product/1001. */
export function fixtureProductId(key: IskraFixtureKey): string {
  return `gid://shopify/Product/${1001 + "ABCDEFGH".indexOf(key)}`;
}
