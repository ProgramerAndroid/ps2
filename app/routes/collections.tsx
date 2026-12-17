import { Link } from "react-router";

import { CollectionCard } from "~/components/CollectionCard";
import { loadCollectionsPage } from "~/lib/collections";
import { translatorFromRootMatch, useTranslator } from "~/lib/i18n";
import { storefrontClientContext } from "~/lib/storefront";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/collections";

export function meta({ matches }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  const { t } = translatorFromRootMatch(matches[0]);
  return [
    { title: formatPageTitle(t("page.collections"), shopName) },
    {
      name: "description",
      content: t("collections.metaDescription", { shop: shopName }),
    },
  ];
}

export async function loader({ context, request }: Route.LoaderArgs) {
  const storefrontClient = context.get(storefrontClientContext);
  return loadCollectionsPage({ storefrontClient, request });
}

type CollectionNode = Route.ComponentProps["loaderData"]["collections"]["nodes"][number];

function BreadcrumbJsonLd({ origin }: { origin: string }) {
  const { t } = useTranslator();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: t("nav.home"),
        item: `${origin}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t("nav.collections"),
        item: `${origin}/collections`,
      },
    ],
  };

  return <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>;
}

function Breadcrumb() {
  const { t } = useTranslator();
  return (
    <nav aria-label={t("breadcrumb.label")} className="mb-6">
      <ol className="text-on-surface-secondary flex items-center gap-1.5 text-sm">
        <li>
          <Link
            to="/"
            className="hover:text-on-surface rounded-sm py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current motion-safe:transition-colors"
          >
            {t("nav.home")}
          </Link>
        </li>
        <li aria-hidden="true" className="text-on-surface-secondary">
          /
        </li>
        <li>
          <span aria-current="page" className="text-on-surface font-medium">
            {t("nav.collections")}
          </span>
        </li>
      </ol>
    </nav>
  );
}

function CollectionsGrid({ collections }: { collections: readonly CollectionNode[] }) {
  const { t } = useTranslator();
  if (collections.length === 0) {
    return (
      <div className="border-border bg-surface-secondary rounded-card border p-8 text-center">
        <h2 className="type-heading-md text-on-surface">{t("collections.empty")}</h2>
        <p className="text-on-surface-secondary mt-2 text-sm">{t("collections.emptyHint")}</p>
      </div>
    );
  }

  return (
    <>
      <h2 className="sr-only">{t("collections.browse")}</h2>
      <div>
        <ul role="list" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection, index) => (
            <li key={collection.handle}>
              <CollectionCard collection={collection} priority={index === 0} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default function CollectionsRoute({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslator();
  return (
    <main className="flex-1" id="main-content" tabIndex={-1}>
      <div className="max-w-page px-margin mx-auto w-full py-8 md:py-12">
        <BreadcrumbJsonLd origin={loaderData.origin} />
        <Breadcrumb />
        <div className="mb-8">
          <h1 className="type-display text-on-surface">{t("nav.collections")}</h1>
        </div>
        <CollectionsGrid collections={loaderData.collections.nodes} />
      </div>
    </main>
  );
}
