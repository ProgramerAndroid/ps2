// POST /api/iskra (step 9). One POST per action. GET and other methods return 405.
// Logic lives in ~/lib/iskra-handler; this file only parses the body and sends the response.
// The request body is never logged.

import type { ActionFunctionArgs } from "react-router";

import { envContext } from "~/lib/env";
import { readFixtureAliasesAllowed } from "~/lib/iskra-config";
import { handleIskraInput } from "~/lib/iskra-handler";

export async function action({ request, context }: ActionFunctionArgs) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const env = context.get(envContext);
  const result = handleIskraInput(input, { allowFixtureAliases: readFixtureAliasesAllowed(env) });
  return Response.json(result.body, {
    status: result.status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function loader() {
  return new Response("Method Not Allowed", {
    status: 405,
    headers: { Allow: "POST" },
  });
}
