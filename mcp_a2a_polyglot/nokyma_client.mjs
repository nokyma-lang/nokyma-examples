/**
 * Reusable zero-dependency Node.js / TypeScript-compatible client SDK
 * for Nokyma MCP HTTP & A2A v0.2+ servers (`nokymac mcp-serve --http`).
 *
 * Supports Agent Card discovery, MCP `tools/list` & `tools/call` (JSON or SSE),
 * A2A `tasks/send` & `tasks/sendSubscribe` (SSE), and Bearer / Macaroon auth.
 */

export class NokymaAgentClient {
  /**
   * @param {string} baseUrl - Base URL of the Nokyma HTTP server (e.g. http://127.0.0.1:8085)
   * @param {{ token?: string, headers?: Record<string, string> }} [options]
   */
  constructor(baseUrl, options = {}) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.token = options.token || "";
    this.extraHeaders = options.headers || {};
    this._reqId = 0;
  }

  _nextId() {
    this._reqId += 1;
    return this._reqId;
  }

  _headers(accept = "application/json") {
    const headers = {
      "Content-Type": "application/json",
      Accept: accept,
      ...this.extraHeaders,
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }
    return headers;
  }

  async discover() {
    const res = await fetch(`${this.baseUrl}/.well-known/agent.json`, {
      headers: this._headers(),
    });
    if (!res.ok) throw new Error(`agent.json HTTP ${res.status}`);
    return res.json();
  }

  async mcpListTools() {
    const resp = await this._postJson("/mcp", {
      jsonrpc: "2.0",
      id: this._nextId(),
      method: "tools/list",
      params: {},
    });
    return resp.result?.tools || [];
  }

  async mcpCallTool(name, args = {}, { streamSse = false } = {}) {
    const payload = {
      jsonrpc: "2.0",
      id: this._nextId(),
      method: "tools/call",
      params: { name, arguments: args },
    };
    if (streamSse) {
      const events = await this._postSse("/mcp", payload);
      return events.length > 0 ? events[events.length - 1].data : {};
    }
    return this._postJson("/mcp", payload);
  }

  async a2aSendTask(skill, args = {}, taskId = undefined) {
    const id = taskId || `task-ts-${this._nextId()}`;
    return this._postJson("/a2a/tasks/send", {
      id,
      skill,
      arguments: args,
    });
  }

  async a2aSendSubscribe(skill, args = {}, taskId = undefined) {
    const id = taskId || `task-ts-sse-${this._nextId()}`;
    return this._postSse("/a2a/tasks/sendSubscribe", {
      jsonrpc: "2.0",
      id: `ts-sse-${this._reqId}`,
      method: "tasks/sendSubscribe",
      params: { id, skill, arguments: args },
    });
  }

  async _postJson(path, body) {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: this._headers("application/json"),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`POST ${path} HTTP ${res.status}: ${detail}`);
    }
    return res.json();
  }

  async _postSse(path, body) {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: this._headers("text/event-stream"),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`POST ${path} (SSE) HTTP ${res.status}: ${detail}`);
    }
    const raw = await res.text();
    return parseSseEvents(raw);
  }
}

export function parseSseEvents(rawStream) {
  const events = [];
  let eventName = "message";
  let dataLines = [];

  for (const line of rawStream.split(/\r?\n/)) {
    if (line === "") {
      if (dataLines.length > 0) {
        const joined = dataLines.join("\n");
        let parsed = joined;
        try {
          parsed = JSON.parse(joined);
        } catch {
          // keep raw string
        }
        events.push({ event: eventName, data: parsed });
        eventName = "message";
        dataLines = [];
      }
    } else if (line.startsWith("event:")) {
      eventName = line.slice("event:".length).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice("data:".length).trim());
    }
  }
  if (dataLines.length > 0) {
    const joined = dataLines.join("\n");
    let parsed = joined;
    try {
      parsed = JSON.parse(joined);
    } catch {
      // keep raw string
    }
    events.push({ event: eventName, data: parsed });
  }
  return events;
}
