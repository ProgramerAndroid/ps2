# Paris Iskra — ISKRA AI Curator

Continue from step 1. Preserve the existing Hydrogen storefront, its design, cart, and checkout. Only connect ISKRA’s data. If a view is missing, test the API and report the gap. Do not create a new view.

Complete one step at a time. After a successful test, mark [x] and report the step number, changed files, command, and result. Leave blocked tests unchecked. Report local tests separately from live service tests. Do not deploy or run a paid full-catalog import without explicit authorization.

Use TypeScript and the existing Shopify client. Use fetch on Oxygen. Keep secrets on the server. Never log conversations or keys. Shopify is the source of truth for prices, variants, and availability.

## Shared chat modal — option A

Use one React modal with backdrop blur. Keep the current URL and render replies and product cards inside the modal. Never redirect to /explore. Close with Escape or × and restore focus to the trigger.

- Home: Explore opens the global chat without a request. “Inspire me” selects a theme from available inventory and recommends products across the catalog without requiring text.
- Product: clicking the “Inspire me” FAB opens the same modal and immediately requests complementary items for the current Shopify product. Show loading feedback, then results. Never require a second click.
- Send one POST per action. Disable duplicate submissions while loading. On failure, offer a manual retry. On close or navigation, cancel pending work and ignore late results.

## Curator API contract

- [x] 1. Align TypeScript types with Explore and the product cards. **Test:** Both PL and EN pass type checking.
- [x] 2. Add ISKRA_ENABLED, ISKRA_VECTOR_ENABLED, and ISKRA_AI_ENABLED flags. **Test:** No new service calls occur by default.
- [x] 3. Mock the services using the existing test framework or Vitest. **Test:** The A–H catalog works offline.

## AI Cost Guard — before the first paid call

Global limits cover all OpenAI calls in the development environment; session limits apply to chat, and request limits also apply to individual background jobs. Do not run paid tests before completing this section. Read the model from OPENAI_MODEL; verify rates before testing. Treat the OpenAI project budget as additional protection, not a guaranteed cutoff.

```env
AI_MAX_CALLS_PER_MINUTE=10
AI_MAX_CALLS_PER_HOUR=50
AI_MAX_CALLS_PER_DAY=200
AI_MAX_CALLS_PER_SESSION=20
AI_MAX_CALLS_PER_REQUEST=3
AI_MAX_INPUT_TOKENS=6000
AI_MAX_OUTPUT_TOKENS=800
AI_DAILY_BUDGET_USD=0.50
AI_MONTHLY_BUDGET_USD=4.00
AI_REQUEST_TIMEOUT_MS=20000
AI_MAX_RETRIES=1
```

- [x] 4. Validate .env limits with Zod; reuse existing ISKRA flags. **Test:** Missing or invalid configuration blocks paid calls.
- [x] 5. Create a cost and call ledger in Supabase PostgreSQL with RLS. **Test:** Hydrogen restarts preserve counters; anonymous clients have no access.
- [ ] 6. Before each OpenAI call, atomically reserve the maximum cost using PostgreSQL RPC, current model rates and token limits. **Test:** Concurrent requests cannot exceed the budget; missing rates or database failure block calls.
- [ ] 7. Connect the shared Cost Guard to Responses API, embeddings, imports, webhooks and retries. **Test:** Every paid call consumes quota; retries cannot bypass limits.
- [ ] 8. Settle actual usage after each response; retain reservations for unknown costs until reconciliation. Use UTC periods and integer micro-USD rounded up. **Test:** Timeouts and retries do not release uncertain reservations.
- [ ] 9. Enforce token, timeout and retry limits; on denial use Shopify without AI or return 429 if no fallback exists. **Test:** Exceeding a limit sends no OpenAI request.

## Recommendation rules

- [x] 10. Validate context (global/product) and action (inspire/chat) with Zod. **Test:** Only chat requires text. Reject unknown values, negative budgets and over 500 characters.
- [x] 11. Check publication status and variant availability. **Test:** Exclude B, G, and F in size S. Keep F in M.
- [x] 12. Calculate prices in the smallest unit of a single currency. **Test:** C + D fits a PLN 800 budget but exceeds PLN 750.
- [x] 13. Remove duplicates, the source product, and excluded IDs. **Test:** Given A,C,C,D with A as the source and D excluded, only C remains.
- [x] 14. Derive intent server-side. **Test:** Global inspire uses explore without an ID. Product inspire requires a valid ID and returns C,D for A. An explicit similar request returns E,H.
- [ ] 15. Use POST /api/iskra in Hydrogen. **Test:** Both examples below work with null messages. Invalid JSON returns 400, GET returns 405.

## Shopify Storefront API

- [x] 16. Query both productRecommendations modes via GraphQL using the store’s market and language context. **Test:** Handle null and empty lists.
- [x] 17. Map results to a shared TypeScript type. **Test:** A missing image causes no error. A duplicate retains both sources.
- [x] 18. Use GraphQL search for Explore and missing complementary products. **Test:** Find C for A even when COMPLEMENTARY returns nothing.
- [x] 19. Refresh variants and prices before responding. **Test:** D disappears after it sells. A price increase for C triggers a budget check.
- [x] 20. Compare results with a Shopify test store. **Test:** Check an available product, an unpublished product, and a product with no recommendations.

## Text index

- [x] 21. Combine the title, category, style, era, materials, colors, and description. **Test:** Price changes and tag order do not affect the text.
- [x] 22. Track versions of the text, model, language, and vector dimensions. **Test:** Changing the model triggers reindexing.
- [x] 23. Create a Supabase PostgreSQL migration using pgvector and vector(1536). **Test:** Repeated writes for the same store, product, language, and version create no duplicates.
- [x] 24. Configure RLS and SQL permissions for backend-only access. **Test:** Anonymous clients cannot read the table or call the RPC from step 25.
- [x] 25. Add a Supabase RPC using pgvector cosine distance (<=>). **Test:** An identical vector ranks first. Exclude other stores, languages, versions, and inactive records.
- [x] 26. Use the OpenAI Embeddings API with text-embedding-3-small and 1536 dimensions. **Test:** Timeouts, HTTP 429 responses, and incorrect dimensions never overwrite existing data.
- [ ] 27. Implement a resumable, paginated import in TypeScript. **Test:** A two-page dry run makes no writes or AI calls.
- [ ] 28. Regenerate embeddings only for changed text. **Test:** Reimporting A–H generates zero vectors. Changing A’s material generates one.
- [ ] 29. Index three test products via the API. **Test:** An identical description retrieves the correct product. Record token usage.

## ISKRA search and responses

- [ ] 30. Embed text with the model from step 26. **Test:** For inspire use the chosen theme or product attributes, never null. On failure use Shopify.
- [ ] 31. Merge Shopify and RPC results. **Test:** Filters from steps 11–13 exclude an unavailable product even when it ranks first.
- [ ] 32. Rank products in TypeScript by mode and attributes. **Test:** For accessories to A, the table outranks another lamp.
- [ ] 33. Extract filters using the OpenAI Responses API and JSON Schema. **Test:** “Lamp up to PLN 500” excludes E. Form filters take precedence.
- [ ] 34. Use Structured Outputs to select IDs and attributes. **Test:** Choose up to 4 of at most 20 candidates. Skip the model for an empty list.
- [ ] 35. Validate the output with Zod and check IDs against the candidates. **Test:** An invented ID or invalid JSON triggers the ranking from step 32.
- [ ] 36. Explain choices using only verified Shopify attributes. **Test:** Omit unknown designers and eras. Repeat the check from step 19.
- [ ] 37. Limit call count, cost, and request duration. **Test:** Exceeding the quota returns 429 before a paid call. An AI timeout returns fallback.

## Catalog synchronization

- [ ] 38. Configure Shopify Webhooks in the test store. **Test:** Receive product creation, update, deletion, and inventory change events.
- [ ] 39. Verify the Shopify signature against the raw request body, then check the store and topic. **Test:** An invalid signature prevents writes and AI calls.
- [ ] 40. Enqueue events in PostgreSQL with unique event IDs per store. **Test:** Two deliveries create one job. Acknowledge only after the write succeeds.
- [ ] 41. Process the queue using Supabase Cron and a TypeScript Edge Function. **Test:** A delayed event cannot restore a sold product.
- [ ] 42. Link inventory to variants through the Shopify Admin GraphQL API. **Test:** An out-of-stock S does not exclude M.
- [ ] 43. Compare the index with the catalog daily using Supabase Cron. **Test:** Recover a missed change without deleting data after an interrupted import.

## Integration with the existing storefront

- [ ] 44. Wire the home modal in React. **Test:** Explore blurs the background with zero requests. “Inspire me” sends one global POST and shows cards in place.
- [ ] 45. Scope Hydrogen session filters and recent IDs by context and product ID. **Test:** “Lamps” then “up to PLN 400” leaves H. Product chat inherits no global filter.
- [ ] 46. Trigger product inspire in the FAB click handler. **Test:** One click on A opens the modal and sends one POST for A, even after re-render. Show C,D immediately after loading. Switching to C resets context.
- [ ] 47. Use AbortController and request IDs. **Test:** Closing or switching products hides stale replies. “Inspire me again” excludes previous IDs when alternatives exist.
- [ ] 48. Connect ok, empty, and fallback statuses to PL/EN messages. **Test:** AI failures neither block purchases nor expose technical errors.

## Curator acceptance tests

- [ ] 49. Compare Shopify alone, Shopify with vector search, and full ISKRA. **Test:** Run 4 queries per mode and measure relevance, latency, and cost.
- [ ] 50. Run TypeScript and SQL tests, codegen, lint, and build using repository commands. **Test:** No new errors or secrets in client code.
- [ ] 51. Simulate failures in an Oxygen preview. **Test:** Hide cards if Shopify cannot verify them. The storefront still works with ISKRA disabled.
- [ ] 52. Document variable names without values, migrations, imports, and how to disable ISKRA. **Test:** Reproduce startup in a clean test environment.
- [ ] 53. Prepare a readiness report. **Test:** Separate mock results, live service results, and blocked tests. Report costs and filter violations.

## Test data

Create a fixed fictional catalog. Prices are in PLN. Use distinct product and variant IDs. Supply Shopify IDs in the format required by the adapter.

| ID | Product | Price | Status |
|---|---|---:|---|
| A | Art Deco brass lamp | 490 | Available |
| B | Art Deco brass lamp | 390 | Sold |
| C | Art Deco walnut side table | 650 | Available |
| D | Art Deco glass vase | 120 | Available |
| E | Milk glass lamp | 720 | Available |
| F | Silk blouse | 180 | S unavailable, M available |
| G | Brass wall sconce | 250 | Unpublished |
| H | Ceramic lamp | 350 | Available |

Two separate POST requests. A is a fixture alias for a Shopify product GID.

~~~json
{"context":"global","action":"inspire","productId":null,"message":null}
~~~

~~~json
{"context":"product","action":"inspire","productId":"A","message":null,"filters":{"maxTotalMinor":80000,"currency":"PLN"}}
~~~

The budget covers only the recommended accessories. C + D cost PLN 770. Do not automatically add A to the cart. Show the product subtotal excluding shipping.

## Documentation

- [Shopify Recommendations](https://shopify.dev/docs/api/storefront/latest/queries/productRecommendations)
- [Shopify Search](https://shopify.dev/docs/api/storefront/latest/queries/search)
- [Oxygen runtime](https://shopify.dev/docs/storefronts/hydrogen/deploy/oxygen/runtime)
- [Shopify Webhooks](https://shopify.dev/docs/apps/build/webhooks)
- [OpenAI Embeddings](https://developers.openai.com/api/docs/guides/embeddings)
- [Supabase — vector columns](https://supabase.com/docs/guides/ai/vector-columns)
- [pgvector](https://github.com/pgvector/pgvector)
