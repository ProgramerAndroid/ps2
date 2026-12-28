// Shopify productRecommendations for ISKRA (step 10). Both modes: RELATED (similar) and
// COMPLEMENTARY. The query carries @inContext, so the request-scoped Storefront client applies
// the store's market and language, as the root layout query does.
// Field list mirrors the ProductCard fragment (plus id), so results render without mapping.

import { gql, type StorefrontApi } from "@shopify/hydrogen";

import type { IskraIntent } from "./iskra-types";

export const ISKRA_RECOMMENDATIONS_QUERY = gql(`
  query IskraProductRecommendations(
    $productId: ID!
    $intent: ProductRecommendationIntent!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    productRecommendations(productId: $productId, intent: $intent) {
      id
      handle
      title
      featuredImage {
        url
        altText
        width
        height
      }
      images(first: 2) {
        nodes {
          url
          altText
        }
      }
      availableForSale
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
      compareAtPriceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
    }
  }
`);

export type IskraRecommendationProduct = NonNullable<
  StorefrontApi.ResultOf<typeof ISKRA_RECOMMENDATIONS_QUERY>["productRecommendations"]
>[number];

/** Maps ISKRA intents to Shopify's recommendation intents. Intent "explore" has no product ID and no recommendations. */
export const SHOPIFY_RECOMMENDATION_INTENT = {
  similar: "RELATED",
  complementary: "COMPLEMENTARY",
} as const satisfies Partial<Record<IskraIntent, "RELATED" | "COMPLEMENTARY">>;

export type RecommendationsResult =
  | { ok: true; products: IskraRecommendationProduct[] }
  | { ok: false; reason: "error" };

/** Minimal client shape, so tests can pass a fake without a network. */
export type RecommendationsClient = {
  graphql: (
    query: string,
    options: { variables: Record<string, unknown> },
  ) => Promise<{ data?: { productRecommendations?: IskraRecommendationProduct[] | null } | null; errors?: unknown }>;
};

/**
 * Fetches recommendations for one product. Null or empty lists give ok with no products.
 * Only a failed call with no data is an error. Nothing is thrown; upstream details are not returned.
 */
export async function fetchProductRecommendations(
  client: RecommendationsClient,
  productId: string,
  intent: keyof typeof SHOPIFY_RECOMMENDATION_INTENT,
): Promise<RecommendationsResult> {
  let response: Awaited<ReturnType<RecommendationsClient["graphql"]>>;
  try {
    response = await client.graphql(ISKRA_RECOMMENDATIONS_QUERY as unknown as string, {
      variables: { productId, intent: SHOPIFY_RECOMMENDATION_INTENT[intent] },
    });
  } catch {
    return { ok: false, reason: "error" };
  }

  if (!response.data) {
    return { ok: false, reason: "error" };
  }

  const list = response.data.productRecommendations ?? [];
  return { ok: true, products: list.filter((product): product is IskraRecommendationProduct => Boolean(product)) };
}
