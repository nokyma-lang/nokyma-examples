#!/usr/bin/env node
// External Node.js / TypeScript-compatible agent interoperating with Nokyma over MCP & A2A HTTP.
import { NokymaAgentClient } from "./nokyma_client.mjs";

const BASE = process.argv[2] || "http://127.0.0.1:8085";
const TOKEN = process.env.NOKYMA_TOKEN || "";
const USE_SSE = process.argv.includes("--sse");

async function main() {
  const client = new NokymaAgentClient(BASE, { token: TOKEN });

  const card = await client.discover();
  if (card.name !== "polyglot-agent") {
    throw new Error(`unexpected agent: ${card.name}`);
  }

  const tools = await client.mcpListTools();
  const names = tools.map((t) => t.name);
  if (!names.includes("quote_order")) {
    throw new Error(`missing quote_order in ${names}`);
  }

  const task = await client.a2aSendTask(
    "quote_order",
    { unit_cents: 1000, qty: 2, discount_pct: 0 },
    "task-ts-1"
  );
  if (task.status?.state !== "completed") {
    throw new Error(JSON.stringify(task));
  }
  const text = task.artifacts?.[0]?.parts?.[0]?.text || "";
  if (!text.includes("2000")) {
    throw new Error(`unexpected output: ${text}`);
  }

  if (USE_SSE) {
    const events = await client.a2aSendSubscribe(
      "quote_order",
      { unit_cents: 1000, qty: 2, discount_pct: 0 },
      "task-ts-sse-1"
    );
    if (events.length < 2) {
      throw new Error(`expected >=2 SSE events, got ${JSON.stringify(events)}`);
    }
  }

  console.log("TS_NODE_POLYGLOT_OK:", text);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
