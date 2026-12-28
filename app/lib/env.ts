import { createContext } from "react-router";

export type Env = {
  MOCK_SHOP?: string;
  PRIVATE_STOREFRONT_API_TOKEN?: string;
  PUBLIC_CHECKOUT_DOMAIN?: string;
  PUBLIC_STORE_DOMAIN?: string;
  PUBLIC_STOREFRONT_ID?: string;
  PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID?: string;
  SESSION_SECRET?: string;
  SHOP_ID?: string;
  /** ISKRA master switch. Off unless set to "true" or "1". */
  ISKRA_ENABLED?: string;
  /** Vector search. Only active when ISKRA_ENABLED is on. */
  ISKRA_VECTOR_ENABLED?: string;
  /** AI ranking and explanations. Only active when ISKRA_ENABLED is on. */
  ISKRA_AI_ENABLED?: string;
  /** Test catalog only. Lets requests use fixture aliases A–H instead of Shopify GIDs. Off unless "true" or "1". */
  ISKRA_TEST_CATALOG?: string;
};

export const envContext = createContext<Env>();
