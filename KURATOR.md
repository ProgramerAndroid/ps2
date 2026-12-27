Continue from step 15. Preserve the existing Hydrogen storefront, its design, cart, and checkout. Only connect ISKRA’s data. If a view is missing, test the API and report the gap. Do not create a new view.

Complete one step at a time. After a successful test, mark [x] and report the step number, changed files, command, and result. Leave blocked tests unchecked. Report local tests separately from live service tests. Do not deploy or run a paid full-catalog import without explicit authorization.

Use TypeScript and the existing Shopify client. Use fetch on Oxygen. Keep secrets on the server. Never log conversations or keys. Shopify is the source of truth for prices, variants, and availability.
Curator API contract
[x] 15. Align TypeScript types with Explore and the product cards. Test: Both PL and EN pass type checking.
[x] 16. Add ISKRA_ENABLED, ISKRA_VECTOR_ENABLED, and ISKRA_AI_ENABLED flags. Test: No new service calls occur by default.
[x] 17. Mock the services using the existing test framework or Vitest. Test: The A–H catalog works offline.
Recommendation rules
[x] 18. Validate requests with Zod. Test: Reject negative budgets, unknown modes, and text over 500 characters.
[x] 19. Check publication status and variant availability. Test: Exclude B, G, and F in size S. Keep F in M.
[x] 20. Calculate prices in the smallest unit of a single currency. Test: C + D fits a PLN 800 budget but exceeds PLN 750.
21. Remove duplicates, the source product, and excluded IDs. Test: Given A,C,C,D with A as the source and D excluded, only C remains.
22. Separate explore, similar, and complementary modes. Test: For A, E and H are similar, while C and D are complementary. Only explore works without a product ID.
23. Use a Hydrogen server action, defaulting to POST /api/iskra. Test: The example below returns C and D. Invalid JSON returns 400. GET returns 405.
Shopify Storefront API
24. Query both productRecommendations modes via GraphQL using the store’s market and language context. Test: Handle null and empty lists.
25. Map results to a shared TypeScript type. Test: A missing image causes no error. A duplicate retains both sources.
26. Use GraphQL search for Explore and missing complementary products. Test: Find C for A even when COMPLEMENTARY returns nothing.
27. Refresh variants and prices before responding. Test: D disappears after it sells. A price increase for C triggers a budget check.
28. Compare results with a Shopify test store. Test: Check an available product, an unpublished product, and a product with no recommendations.
Text index
29. Combine the title, category, style, era, materials, colors, and description. Test: Price changes and tag order do not affect the text.
30. Track versions of the text, model, language, and vector dimensions. Test: Changing the model triggers reindexing.
31. Create a Supabase PostgreSQL migration using pgvector and vector(1536). Test: Repeated writes for the same store, product, language, and version create no duplicates.
32. Configure RLS and SQL permissions for backend-only access. Test: Anonymous clients cannot read the table or call the RPC from step 33.
33. Add a Supabase RPC using pgvector cosine distance (<=>). Test: An identical vector ranks first. Exclude other stores, languages, versions, and inactive records.
34. Use the OpenAI Embeddings API with text-embedding-3-small and 1536 dimensions. Test: Timeouts, HTTP 429 responses, and incorrect dimensions never overwrite existing data.
35. Implement a resumable, paginated import in TypeScript. Test: A two-page dry run makes no writes or AI calls.
36. Regenerate embeddings only for changed text. Test: Reimporting A–H generates zero vectors. Changing A’s material generates one.
37. Index three test products via the API. Test: An identical description retrieves the correct product. Record token usage.
ISKRA search and responses
38. Embed the query using the model from step 34. Test: If the index fails, search falls back to Shopify.
39. Merge Shopify and RPC results. Test: Filters from steps 19–21 exclude an unavailable product even when it ranks first.
40. Rank products in TypeScript by mode and attributes. Test: For accessories to A, the table outranks another lamp.
41. Extract filters using the OpenAI Responses API and JSON Schema. Test: “Lamp up to PLN 500” excludes E. Form filters take precedence.
42. Use Structured Outputs to select IDs and attributes. Test: Choose up to 4 of at most 20 candidates. Skip the model for an empty list.
43. Validate the output with Zod and check IDs against the candidates. Test: An invented ID or invalid JSON triggers the ranking from step 40.
44. Explain choices using only verified Shopify attributes. Test: Omit unknown designers and eras. Repeat the check from step 27.
45. Limit call count, cost, and request duration. Test: Exceeding the quota returns 429 before a paid call. An AI timeout returns fallback.
Catalog synchronization
46. Configure Shopify Webhooks in the test store. Test: Receive product creation, update, deletion, and inventory change events.
47. Verify the Shopify signature against the raw request body, then check the store and topic. Test: An invalid signature prevents writes and AI calls.
48. Enqueue events in PostgreSQL with unique event IDs per store. Test: Two deliveries create one job. Acknowledge only after the write succeeds.
49. Process the queue using Supabase Cron and a TypeScript Edge Function. Test: A delayed event cannot restore a sold product.
50. Link inventory to variants through the Shopify Admin GraphQL API. Test: An out-of-stock S does not exclude M.
51. Compare the index with the catalog daily using Supabase Cron. Test: Recover a missed change without deleting data after an interrupted import.
Integration with the existing storefront
52. Connect Explore query submission. Test: Opening Explore makes no AI calls. Submitting once sends one backend request.
53. Store filters and recent IDs in the Hydrogen session. Test: “I’m looking for a lamp” followed by “up to PLN 400” leaves only H. A separate session inherits no filters.
54. Pass the current product ID to ISKRA. Test: After navigating from A to C, both product modes use C.
55. Cancel older requests with AbortController. Test: “Show me others” excludes previous IDs. A late response cannot overwrite a newer result.
56. Connect ok, empty, and fallback statuses to PL/EN messages. Test: AI failures neither block purchases nor expose technical errors.
Curator acceptance tests
57. Compare Shopify alone, Shopify with vector search, and full ISKRA. Test: Run 4 queries per mode and measure relevance, latency, and cost.
58. Run TypeScript and SQL tests, codegen, lint, and build using repository commands. Test: No new errors or secrets in client code.
59. Simulate failures in an Oxygen preview. Test: Hide cards if Shopify cannot verify them. The storefront still works with ISKRA disabled.
60. Document variable names without values, migrations, imports, and how to disable ISKRA. Test: Reproduce startup in a clean test environment.
61. Prepare a readiness report. Test: Separate mock results, live service results, and blocked tests. Report costs and filter violations.

Test data
Create a fixed fictional catalog. Prices are in PLN. Use distinct product and variant IDs. Supply Shopify IDs in the format required by the adapter.
ID	Product	Price	Status
A	Art Deco brass lamp	490	Available
B	Art Deco brass lamp	390	Sold
C	Art Deco walnut side table	650	Available
D	Art Deco glass vase	120	Available
E	Milk glass lamp	720	Available
F	Silk blouse	180	S unavailable, M available
G	Brass wall sconce	250	Unpublished
H	Ceramic lamp	350	Available