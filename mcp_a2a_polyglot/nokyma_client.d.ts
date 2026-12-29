export interface NokymaClientOptions {
  token?: string;
  headers?: Record<string, string>;
}

export interface SseEvent<T = unknown> {
  event: string;
  data: T;
}

export interface McpToolSpec {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export class NokymaAgentClient {
  readonly baseUrl: string;
  readonly token: string;

  constructor(baseUrl: string, options?: NokymaClientOptions);
  discover(): Promise<Record<string, unknown>>;
  mcpListTools(): Promise<McpToolSpec[]>;
  mcpCallTool(
    name: string,
    args?: Record<string, unknown>,
    options?: { streamSse?: boolean }
  ): Promise<Record<string, unknown>>;
  a2aSendTask(
    skill: string,
    args?: Record<string, unknown>,
    taskId?: string
  ): Promise<Record<string, unknown>>;
  a2aSendSubscribe(
    skill: string,
    args?: Record<string, unknown>,
    taskId?: string
  ): Promise<SseEvent<Record<string, unknown>>[]>;
}

export function parseSseEvents(rawStream: string): SseEvent[];
