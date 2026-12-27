// UI language for the storefront chrome. Storefront data (product titles, descriptions,
// collection names) comes from the Storefront API in the store's own language; this file
// only covers strings the app itself renders.

import { useMemo, useSyncExternalStore } from "react";
import { useRouteLoaderData } from "react-router";

import { readItem, subscribeItems, writeItem } from "~/lib/local-storage";

export type Locale = "en" | "pl";

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALES: readonly Locale[] = ["en", "pl"];

/** The language the visitor picked in the menu. Overrides the browser-language default. */
export const LOCALE_STORAGE_KEY = "paris-iskra-locale";

/** The visitor's saved language, or null when they have not picked one. */
export function useStoredLocale(): Locale | null {
  const raw = useSyncExternalStore(
    subscribeItems,
    () => readItem(LOCALE_STORAGE_KEY),
    () => null,
  );
  return LOCALES.find((locale) => locale === raw) ?? null;
}

/**
 * Same choice, mirrored into a cookie so the server can render the saved language on the
 * first response. localStorage alone is only visible after the page has loaded.
 */
export const LOCALE_COOKIE_NAME = LOCALE_STORAGE_KEY;
const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function saveLocale(locale: Locale): void {
  writeItem(LOCALE_STORAGE_KEY, locale);
  if (typeof document !== "undefined") {
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
  }
}

/**
 * Server-side language for a request: the saved choice from the cookie when present,
 * otherwise the browser's Accept-Language.
 */
export function resolveRequestLocale(request: Request): Locale {
  const cookieHeader = request.headers.get("cookie") ?? "";
  for (const part of cookieHeader.split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name !== LOCALE_COOKIE_NAME) continue;
    const saved = LOCALES.find((locale) => locale === value.join("="));
    if (saved) return saved;
  }
  return resolveLocale(request.headers.get("accept-language"));
}

/**
 * Picks the storefront language from an `Accept-Language` header (the browser's language
 * settings), honouring q-values. Falls back to English when no supported language matches.
 */
export function resolveLocale(
  acceptLanguage: string | null | undefined,
): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;

  const ranked = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.trim().split(";");
      const qParam = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      const quality = qParam === undefined ? 1 : Number(qParam.slice(2));
      return { tag: tag.trim().toLowerCase(), quality };
    })
    .filter(
      (entry) =>
        entry.tag !== "" && Number.isFinite(entry.quality) && entry.quality > 0,
    )
    .sort((a, b) => b.quality - a.quality);

  for (const { tag } of ranked) {
    const language = tag.split("-")[0];
    if (language === "pl") return "pl";
    if (language === "en") return "en";
  }
  return DEFAULT_LOCALE;
}

const en = {
  "common.close": "Close",
  "common.quantity": "Quantity",
  "common.product": "Product",
  "common.item": "item",
  "common.dismiss": "Dismiss",
  "cart.title": "Cart",
  "cart.updating": "Updating cart totals",
  "cart.updated": "Cart totals updated",
  "cart.loading": "Loading cart…",
  "cart.empty": "Your cart is empty.",
  "cart.emptyHint": "Looks like you haven't added anything to your cart yet.",
  "cart.estimatedTotal": "Estimated total",
  "cart.updatingMarker": " (updating)",
  "cart.taxesShipping": "Taxes and shipping calculated at checkout",
  "cart.checkout": "Checkout",
  "cart.decrease": "Decrease quantity for {name}",
  "cart.increase": "Increase quantity for {name}",
  "cart.remove": "Remove {name}",
  "common.skipToContent": "Skip to content",
  "error.oops": "Oops!",
  "error.unexpected": "An unexpected error occurred.",
  "error.title": "Error",
  "error.notFound": "The requested page could not be found.",
  "header.mainNav": "Main navigation",
  "header.cartLabel.one": "Cart ({count} item)",
  "header.cartLabel.other": "Cart ({count} items)",
  "header.liveCart.one": "{count} item in cart",
  "header.liveCart.other": "{count} items in cart",
  "nav.collections": "Collections",
  "nav.about": "About",
  "nav.account": "Account",
  "common.search": "Search",
  "header.mobileNav": "Mobile navigation",
  "header.menu": "Menu",
  "header.announcement": "Announcement",
  "footer.customerCare": "Customer care",
  "footer.paymentMethods": "Payment methods",
  "search.searchProducts": "Search products",
  "search.viewAll": "View all results for “{term}”",
  "search.unavailable":
    "Suggestions are unavailable right now. Use the full search page instead.",
  "search.searching": "Searching…",
  "search.noResults": "No results for “{term}”",
  "product.soldOut": "Sold out",
  "product.sale": "Sale",
  "product.salePriceLabel": "Sale price: ",
  "product.regularPriceLabel": "Regular price: ",
  "product.priceLabel": "Price: ",
  "search.noSuggestions": "No suggestions for “{term}”",
  "search.suggestionCount.one": "{count} suggestion for “{term}”",
  "search.suggestionCount.other": "{count} suggestions for “{term}”",
  "collection.productCount.one": "{count} product",
  "collection.productCount.other": "{count} products",
  "collection.productCountLimit": "{limit}+ products",
  "hero.shopNow": "Shop now",
  "home.newArrivals": "New arrivals",
  "home.shopByCategory": "Shop by category",
  "home.metaDescription":
    "Shop new arrivals and featured categories at {shop}.",
  "page.home": "Home",
  "page.collections": "Collections",
  "page.collection": "Collection",
  "page.product": "Product",
  "page.search": "Search",
  "nav.home": "Home",
  "breadcrumb.label": "Breadcrumb",
  "collections.empty": "No collections found",
  "collections.emptyHint": "No collections available.",
  "collections.browse": "Browse collections",
  "collections.metaDescription": "Browse all {shop} collections.",
  "collection.metaDescription": "Shop the {shop} collection page.",
  "collection.noProducts": "No products found",
  "collection.noProductsHint":
    "Try removing filters to see more products in this collection.",
  "collection.clearFilters": "Clear all filters",
  "collection.showing": "Showing {count}",
  "collection.showingProducts.one": "Showing {count} product",
  "collection.showingProducts.other": "Showing {count} products",
  "collection.products": "Products",
  "collection.filters": "Filters",
  "cart.summary": "Cart summary",
  "sort.label": "Sort by",
  "sort.button": "Sort",
  "sort.featured": "Featured",
  "sort.bestSelling": "Best selling",
  "sort.alphaAsc": "Alphabetically, A–Z",
  "sort.alphaDesc": "Alphabetically, Z–A",
  "sort.priceAsc": "Price, low to high",
  "sort.priceDesc": "Price, high to low",
  "sort.dateAsc": "Date, old to new",
  "sort.dateDesc": "Date, new to old",
  "sort.relevance": "Relevance",
  "facet.selected": "{label}, {count} selected",
  "facet.minPrice": "Minimum price in {currency}",
  "facet.maxPrice": "Maximum price in {currency}",
  "facet.min": "Min",
  "facet.max": "Max",
  "facet.to": "to",
  "facet.apply": "Apply filters",
  "facet.inStock": "In stock",
  "facet.outOfStock": "Out of stock",
  "facet.from": "From {price}",
  "facet.upTo": "Up to {price}",
  "facet.filter": "Filter",
  "filters.active": "Active filters",
  "filters.remove": "Remove {label} filter",
  "filters.clearAll": "Clear all",
  "filters.loading": "Loading…",
  "filters.loadMore": "Load more",
  "search.metaDescription": "Search products at {shop}.",
  "search.resultsFound.one": "{count} result found for “{term}”",
  "search.resultsFound.other": "{count} results found for “{term}”",
  "search.showingOf": "Showing {count} of {total} results",
  "search.clear": "Clear search",
  "search.results": "Search results",
  "search.checkSpelling": "Check your spelling or try a more general term.",
  "account.title": "Account",
  "account.signIn": "Sign in",
  "account.signInHint": "Sign in to see your orders.",
  "account.loginFailed": "We couldn't sign you in. Try again.",
  "account.logout": "Log out",
  "account.yourAccount": "Your account",
  "account.orders": "Orders",
  "account.noOrders": "You haven't placed any orders yet.",
  "account.startShopping": "Start shopping",
  "account.orderName": "Order {name}",
  "account.paginationLabel": "Orders pagination",
  "account.newerOrders": "Newer orders",
  "account.olderOrders": "Older orders",
  "account.customerNotFound": "Customer not found.",
  "account.loadError": "We couldn't load your account. Try again later.",
  "product.metaDescription": "Shop the {shop} product detail page.",
  "product.slide": "Slide {index} of {total}",
  "product.slideshowPagination": "Slideshow pagination",
  "product.save": "Save {percent}%",
  "product.outOfStock": "Out of stock",
  "product.onlyLeft": "Only {quantity} left in stock",
  "product.soldOutSuffix": " (Sold out)",
  "product.decrease": "Decrease quantity",
  "product.increase": "Increase quantity",
  "product.addToCart": "Add to cart",
  "product.selectOptions": "Select options",
  "product.details": "Product details",
  "product.description": "Description",
  "product.more": "More products",
  "about.underConstruction": "Paris Iskra is under construction",
  "home.heroLeftTitle":
    "Your AI assistant in the world of vintage – technology that guides you toward authentic beauty",
  "home.heroLeftSubtitle": "",
  "home.heroRightTitle": "Shop preloved fashion in your",
  "home.heroRightSubtitle": "unique style, shape and size",
  "home.explore": "Explore",
  "home.discover": "Discover",
  "nav.ourStory": "L’ESPRIT",
  "theme.night": "Night mode",
  "theme.day": "Day mode",
  "aiCurator.label": "Inspire me",
  "product.back": "Back",
  "scroll.next": "Next section",
  "scroll.top": "Back to top",
  "menu.language": "Language",
  "account.details": "Your details",
  "account.detailsHint": "Saved in this browser only. Nothing is sent to the store.",
  "account.name": "Name",
  "account.email": "Email",
  "account.saveDetails": "Save",
  "account.clearDetails": "Clear saved details",
  "account.detailsSaved": "Saved on this device.",
  // @@EN
} as const;

export type MessageKey = keyof typeof en;

// Polish has extra plural categories (few, many) beyond the English one/other pair.
const pl: Record<MessageKey, string> &
  Partial<Record<`${string}.few` | `${string}.many`, string>> = {
  "common.close": "Zamknij",
  "common.quantity": "Ilość",
  "common.product": "Produkt",
  "common.item": "produkt",
  "common.dismiss": "Ukryj",
  "cart.title": "Koszyk",
  "cart.updating": "Aktualizuję sumy koszyka",
  "cart.updated": "Sumy koszyka zostały zaktualizowane",
  "cart.loading": "Ładowanie koszyka…",
  "cart.empty": "Twój koszyk jest pusty.",
  "cart.emptyHint": "Wygląda na to, że nic jeszcze nie dodano do koszyka.",
  "cart.estimatedTotal": "Szacowana suma",
  "cart.updatingMarker": " (aktualizacja)",
  "cart.taxesShipping": "Podatki i dostawa zostaną obliczone przy płatności",
  "cart.checkout": "Przejdź do kasy",
  "cart.decrease": "Zmniejsz ilość: {name}",
  "cart.increase": "Zwiększ ilość: {name}",
  "cart.remove": "Usuń: {name}",
  "common.skipToContent": "Przejdź do treści",
  "error.oops": "Ups!",
  "error.unexpected": "Wystąpił nieoczekiwany błąd.",
  "error.title": "Błąd",
  "error.notFound": "Nie znaleziono żądanej strony.",
  "header.mainNav": "Główna nawigacja",
  "header.cartLabel.one": "Koszyk ({count} produkt)",
  "header.cartLabel.few": "Koszyk ({count} produkty)",
  "header.cartLabel.many": "Koszyk ({count} produktów)",
  "header.cartLabel.other": "Koszyk ({count} produktów)",
  "header.liveCart.one": "{count} produkt w koszyku",
  "header.liveCart.few": "{count} produkty w koszyku",
  "header.liveCart.many": "{count} produktów w koszyku",
  "header.liveCart.other": "{count} produktów w koszyku",
  "nav.collections": "Kolekcje",
  "nav.about": "O nas",
  "nav.account": "Konto",
  "common.search": "Szukaj",
  "header.mobileNav": "Nawigacja mobilna",
  "header.menu": "Menu",
  "header.announcement": "Ogłoszenie",
  "footer.customerCare": "Obsługa klienta",
  "footer.paymentMethods": "Metody płatności",
  "search.searchProducts": "Szukaj produktów",
  "search.viewAll": "Zobacz wszystkie wyniki dla „{term}”",
  "search.unavailable":
    "Podpowiedzi są teraz niedostępne. Skorzystaj z pełnej wyszukiwarki.",
  "search.searching": "Szukam…",
  "search.noResults": "Brak wyników dla „{term}”",
  "product.soldOut": "Wyprzedane",
  "product.sale": "Promocja",
  "product.salePriceLabel": "Cena promocyjna: ",
  "product.regularPriceLabel": "Cena regularna: ",
  "product.priceLabel": "Cena: ",
  "search.noSuggestions": "Brak podpowiedzi dla „{term}”",
  "search.suggestionCount.one": "{count} podpowiedź dla „{term}”",
  "search.suggestionCount.few": "{count} podpowiedzi dla „{term}”",
  "search.suggestionCount.many": "{count} podpowiedzi dla „{term}”",
  "search.suggestionCount.other": "{count} podpowiedzi dla „{term}”",
  "collection.productCount.one": "{count} produkt",
  "collection.productCount.few": "{count} produkty",
  "collection.productCount.many": "{count} produktów",
  "collection.productCount.other": "{count} produktów",
  "collection.productCountLimit": "{limit}+ produktów",
  "hero.shopNow": "Kup teraz",
  "home.newArrivals": "Nowości",
  "home.shopByCategory": "Kupuj według kategorii",
  "home.metaDescription":
    "Kupuj nowości i wyróżnione kategorie w sklepie {shop}.",
  "page.home": "Strona główna",
  "page.collections": "Kolekcje",
  "page.collection": "Kolekcja",
  "page.product": "Produkt",
  "page.search": "Wyszukiwanie",
  "nav.home": "Strona główna",
  "breadcrumb.label": "Ścieżka nawigacji",
  "collections.empty": "Nie znaleziono kolekcji",
  "collections.emptyHint": "Brak dostępnych kolekcji.",
  "collections.browse": "Przeglądaj kolekcje",
  "collections.metaDescription": "Przeglądaj wszystkie kolekcje sklepu {shop}.",
  "collection.metaDescription": "Zobacz kolekcję {shop}.",
  "collection.noProducts": "Nie znaleziono produktów",
  "collection.noProductsHint":
    "Spróbuj usunąć filtry, aby zobaczyć więcej produktów w tej kolekcji.",
  "collection.clearFilters": "Wyczyść wszystkie filtry",
  "collection.showing": "Pokazano {count}",
  "collection.showingProducts.one": "Pokazano {count} produkt",
  "collection.showingProducts.few": "Pokazano {count} produkty",
  "collection.showingProducts.many": "Pokazano {count} produktów",
  "collection.showingProducts.other": "Pokazano {count} produktów",
  "collection.products": "Produkty",
  "collection.filters": "Filtry",
  "cart.summary": "Podsumowanie koszyka",
  "sort.label": "Sortuj według",
  "sort.button": "Sortuj",
  "sort.featured": "Polecane",
  "sort.bestSelling": "Najlepiej sprzedające się",
  "sort.alphaAsc": "Alfabetycznie, A–Z",
  "sort.alphaDesc": "Alfabetycznie, Z–A",
  "sort.priceAsc": "Cena: od najniższej",
  "sort.priceDesc": "Cena: od najwyższej",
  "sort.dateAsc": "Data: od najstarszych",
  "sort.dateDesc": "Data: od najnowszych",
  "sort.relevance": "Trafność",
  "facet.selected": "{label}, wybrano: {count}",
  "facet.minPrice": "Cena minimalna w walucie {currency}",
  "facet.maxPrice": "Cena maksymalna w walucie {currency}",
  "facet.min": "Od",
  "facet.max": "Do",
  "facet.to": "do",
  "facet.apply": "Zastosuj filtry",
  "facet.inStock": "Dostępne",
  "facet.outOfStock": "Niedostępne",
  "facet.from": "Od {price}",
  "facet.upTo": "Do {price}",
  "facet.filter": "Filtr",
  "filters.active": "Aktywne filtry",
  "filters.remove": "Usuń filtr: {label}",
  "filters.clearAll": "Wyczyść wszystko",
  "filters.loading": "Ładowanie…",
  "filters.loadMore": "Załaduj więcej",
  "search.metaDescription": "Szukaj produktów w sklepie {shop}.",
  "search.resultsFound.one": "Znaleziono {count} wynik dla „{term}”",
  "search.resultsFound.few": "Znaleziono {count} wyniki dla „{term}”",
  "search.resultsFound.many": "Znaleziono {count} wyników dla „{term}”",
  "search.resultsFound.other": "Znaleziono {count} wyników dla „{term}”",
  "search.showingOf": "Pokazano {count} z {total} wyników",
  "search.clear": "Wyczyść wyszukiwanie",
  "search.results": "Wyniki wyszukiwania",
  "search.checkSpelling":
    "Sprawdź pisownię lub spróbuj bardziej ogólnego hasła.",
  "account.title": "Konto",
  "account.signIn": "Zaloguj się",
  "account.signInHint": "Zaloguj się, aby zobaczyć swoje zamówienia.",
  "account.loginFailed": "Nie udało się zalogować. Spróbuj ponownie.",
  "account.logout": "Wyloguj się",
  "account.yourAccount": "Twoje konto",
  "account.orders": "Zamówienia",
  "account.noOrders": "Nie złożyłeś jeszcze żadnych zamówień.",
  "account.startShopping": "Zacznij zakupy",
  "account.orderName": "Zamówienie {name}",
  "account.paginationLabel": "Nawigacja po zamówieniach",
  "account.newerOrders": "Nowsze zamówienia",
  "account.olderOrders": "Starsze zamówienia",
  "account.customerNotFound": "Nie znaleziono klienta.",
  "account.loadError": "Nie udało się wczytać konta. Spróbuj ponownie później.",
  "product.metaDescription": "Zobacz produkt w sklepie {shop}.",
  "product.slide": "Slajd {index} z {total}",
  "product.slideshowPagination": "Nawigacja slajdów",
  "product.save": "Oszczędzasz {percent}%",
  "product.outOfStock": "Brak w magazynie",
  "product.onlyLeft": "Na stanie została tylko {quantity} szt.",
  "product.soldOutSuffix": " (wyprzedane)",
  "product.decrease": "Zmniejsz ilość",
  "product.increase": "Zwiększ ilość",
  "product.addToCart": "Dodaj do koszyka",
  "product.selectOptions": "Wybierz opcje",
  "product.details": "Szczegóły produktu",
  "product.description": "Opis",
  "product.more": "Więcej produktów",
  "about.underConstruction": "Paris Iskra jest w budowie",
  "home.heroLeftTitle":
    "Twój asystent AI w świecie vintage. Technologia, która prowadzi Cię do autentycznego piękna",
  "home.heroLeftSubtitle": "",
  "home.heroRightTitle": "Kupuj modę z drugiej ręki w swoim",
  "home.heroRightSubtitle": "unikalnym stylu, kroju i rozmiarze",
  "home.explore": "Eksploruj",
  "home.discover": "Odkrywaj",
  "nav.ourStory": "L’ESPRIT",
  "theme.night": "Tryb nocny",
  "theme.day": "Tryb dzienny",
  "aiCurator.label": "Zainspiruj mnie",
  "product.back": "Wstecz",
  "scroll.next": "Następna sekcja",
  "scroll.top": "Na górę",
  "menu.language": "Język",
  "account.details": "Twoje dane",
  "account.detailsHint": "Zapisane tylko w tej przeglądarce. Nic nie jest wysyłane do sklepu.",
  "account.name": "Imię i nazwisko",
  "account.email": "E-mail",
  "account.saveDetails": "Zapisz",
  "account.clearDetails": "Usuń zapisane dane",
  "account.detailsSaved": "Zapisano na tym urządzeniu.",
  // @@PL
};

const catalogs: Record<Locale, Partial<Record<string, string>>> = { en, pl };

type Vars = Record<string, string | number>;

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

const INTL_LOCALES: Record<Locale, string> = { en: "en-US", pl: "pl-PL" };

export type Translator = {
  locale: Locale;
  /** Full Intl locale tag for number, currency and date formatting. */
  intlLocale: string;
  /** Translates a fixed message. `{name}` placeholders are filled from `vars`. */
  t: (key: MessageKey, vars?: Vars) => string;
  /**
   * Translates a count-dependent message. Keys are stored as `base.one`, `base.few`,
   * `base.many`, `base.other`, following Intl plural categories for the locale.
   */
  plural: (base: string, count: number, vars?: Vars) => string;
};

export function createTranslator(locale: Locale): Translator {
  const catalog = catalogs[locale];
  const intlLocale = INTL_LOCALES[locale];
  const rules = new Intl.PluralRules(intlLocale);

  return {
    locale,
    intlLocale,
    t: (key, vars) => interpolate(catalog[key] ?? en[key], vars),
    plural: (base, count, vars) => {
      const category = rules.select(count);
      const template =
        catalog[`${base}.${category}`] ?? catalog[`${base}.other`] ?? base;
      return interpolate(template, { count, ...vars });
    },
  };
}

/**
 * Translator for route `meta` functions, which can't call hooks. Reads the language from
 * the root match (`matches[0]`), the same way the shop name is read.
 */
export function translatorFromRootMatch(
  rootMatch: { loaderData?: unknown } | null | undefined,
): Translator {
  const data = rootMatch?.loaderData as
    { uiLocale?: Locale } | null | undefined;
  return createTranslator(data?.uiLocale ?? DEFAULT_LOCALE);
}

/**
 * Translator for the visitor's language: their saved choice if they picked one, otherwise
 * the language the root loader resolved for this request.
 */
export function useTranslator(): Translator {
  const root = useRouteLoaderData<{ uiLocale?: Locale }>("root");
  const storedLocale = useStoredLocale();
  const locale = storedLocale ?? root?.uiLocale ?? DEFAULT_LOCALE;
  return useMemo(() => createTranslator(locale), [locale]);
}
