#!/usr/bin/env node
// External Node.js / TypeScript-compatible agent interoperating with Nokyma over MCP & A2A HTTP.
const BASE = process.argv[2] || "http://127.0.0.1:8085";

async function main() {
  const cardRes = await fetch(`${BASE}/.well-known/agent.json`);
  if (!cardRes.ok) throw new Error(`agent.json HTTP ${cardRes.status}`);
  const card = await cardRes.json();
  if (card.name !== "polyglot-agent") throw new Error(`unexpected agent: ${card.name}`);

  const mcpRes = await fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    }),
  });
  const mcp = await mcpRes.json();
  const names = (mcp.result?.tools || []).map((t) => t.name);
  if (!names.includes("quote_order")) throw new Error(`missing quote_order in ${names}`);

  const a2aRes = await fetch(`${BASE}/a2a/tasks/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: "task-ts-1",
      skill: "quote_order",
      arguments: { unit_cents: 1000, qty: 2, discount_pct: 0 },
    }),
  });
  const task = await a2aRes.json();
  if (task.status?.state !== "completed") throw new Error(JSON.stringify(task));
  const text = task.artifacts?.[0]?.parts?.[0]?.text || "";
  if (!text.includes("2000")) throw new Error(`unexpected output: ${text}`);
  console.log("TS_NODE_POLYGLOT_OK:", text);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
