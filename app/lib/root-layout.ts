import { gql, type StorefrontApi, type StorefrontClient } from "@shopify/hydrogen";

import { normalizeStorefrontShop, type StorefrontShop } from "~/lib/storefront-shop";

export const ROOT_LAYOUT_QUERY = gql(`
  query RootLayout($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    shop {
      id
      name
      brand {
        logo {
          alt
          image {
            url
            altText
            width
            height
          }
        }
      }
      paymentSettings {
        acceptedCardBrands
        supportedDigitalWallets
      }
    }
    localization {
      country {
        currency {
          isoCode
        }
      }
    }
  }
`);

export type RootLayoutQueryResult = StorefrontApi.ResultOf<typeof ROOT_LAYOUT_QUERY>;

type RootLayoutLoaderData = {
  shopId: string;
  shopInfo: StorefrontShop;
  // Browse events carry no price, so shopify.js reads their currency from
  // window.Shopify.currency.active. The cart tracker only sets that once a cart exists,
  // so the bootstrap needs it up front.
  currency: string;
};

// The shop's name, logo, and currency change rarely, but every page request used to wait
// on this query before rendering. A short per-locale cache keeps it off the request path.
// Each worker instance keeps its own copy, so it expires on its own; only successful
// results are cached.
const LAYOUT_CACHE_TTL_MS = 5 * 60 * 1000;
const layoutCache = new Map<string, { expiresAt: number; value: RootLayoutLoaderData }>();
const layoutInFlight = new Map<string, Promise<RootLayoutLoaderData>>();

export async function loadRootLayout(
  storefrontClient: Pick<StorefrontClient, "graphql" | "locale">,
): Promise<RootLayoutLoaderData> {
  const key = JSON.stringify(storefrontClient.locale ?? null);
  const cached = layoutCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const pending = layoutInFlight.get(key);
  if (pending) return pending;

  const request = fetchRootLayout(storefrontClient)
    .then((value) => {
      layoutCache.set(key, { expiresAt: Date.now() + LAYOUT_CACHE_TTL_MS, value });
      return value;
    })
    .finally(() => layoutInFlight.delete(key));
  layoutInFlight.set(key, request);
  return request;
}

async function fetchRootLayout(
  storefrontClient: Pick<StorefrontClient, "graphql">,
): Promise<RootLayoutLoaderData> {
  const layoutResult = await storefrontClient.graphql(ROOT_LAYOUT_QUERY);

  if (layoutResult.errors) {
    console.error(
      `Root layout query failed: ${layoutResult.errors.map(({ message }) => message).join("\n")}`,
    );
  }

  // Upstream error details are logged above, not exposed through the boundary.
  if (!layoutResult.data) throw new Error("Root layout data is unavailable.");

  const { shop, localization } = layoutResult.data;
  return {
    shopId: shop.id,
    shopInfo: normalizeStorefrontShop(shop),
    currency: localization.country.currency.isoCode,
  };
}
