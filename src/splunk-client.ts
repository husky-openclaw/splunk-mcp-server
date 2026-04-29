import type { SplunkConfig, SplunkEntitySummary, SplunkPagination, SplunkSearchParams, SplunkSearchResponse } from "./types.js";

export class SplunkApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(message: string, status: number, details: unknown) {
    super(message);
    this.name = "SplunkApiError";
    this.status = status;
    this.details = details;
  }
}

export class SplunkClient {
  constructor(
    private readonly config: SplunkConfig,
    private readonly fetchImpl: typeof fetch = globalThis.fetch,
  ) {}

  async runSearch(params: SplunkSearchParams): Promise<SplunkSearchResponse> {
    const execMode = params.execMode ?? "blocking";
    const preview = params.preview ?? this.config.defaultSearchPreview;
    const body = new URLSearchParams({
      search: params.query,
      output_mode: "json",
      exec_mode: execMode,
      count: String(params.count ?? 100),
      offset: String(params.offset ?? 0),
      preview: preview ? "1" : "0",
    });

    if (params.earliestTime) body.set("earliest_time", params.earliestTime);
    if (params.latestTime) body.set("latest_time", params.latestTime);
    if (params.timeoutSeconds) body.set("timeout", String(params.timeoutSeconds));

    const path = execMode === "oneshot" ? "/services/search/jobs/oneshot" : "/services/search/jobs/export";
    const response = await this.requestJson(path, { method: "POST", body });
    const rows = this.pickRows(response);

    return {
      sid: response.sid,
      fields: this.pickFields(response),
      rows,
      messages: Array.isArray(response.messages) ? response.messages : undefined,
      resultCount: rows.length,
      preview: response.preview,
      raw: response,
    };
  }

  async listIndexes(pagination: SplunkPagination): Promise<SplunkEntitySummary[]> {
    return this.listEntities("/services/data/indexes", pagination);
  }

  async listSavedSearches(pagination: SplunkPagination): Promise<SplunkEntitySummary[]> {
    return this.listEntities(this.namespacedPath("/servicesNS/{owner}/{app}/saved/searches"), pagination);
  }

  async listApps(pagination: SplunkPagination): Promise<SplunkEntitySummary[]> {
    return this.listEntities("/services/apps/local", pagination);
  }

  private async listEntities(path: string, pagination: SplunkPagination): Promise<SplunkEntitySummary[]> {
    const data = await this.requestJson(path, {
      query: {
        count: String(pagination.count ?? 50),
        offset: String(pagination.offset ?? 0),
        output_mode: "json",
      },
    });

    const entries = Array.isArray(data.entry) ? data.entry : [];
    return entries.map((entry: Record<string, unknown>) => ({
      name: String(entry.name ?? ""),
      title:
        typeof entry.content === "object" && entry.content && "displayName" in entry.content
          ? String((entry.content as Record<string, unknown>).displayName ?? "")
          : undefined,
      description:
        typeof entry.content === "object" && entry.content && "description" in entry.content
          ? String((entry.content as Record<string, unknown>).description ?? "")
          : undefined,
      disabled:
        typeof entry.content === "object" && entry.content && "disabled" in entry.content
          ? Boolean((entry.content as Record<string, unknown>).disabled)
          : undefined,
      updated: typeof entry.updated === "string" ? entry.updated : undefined,
      links: typeof entry.links === "object" && entry.links ? (entry.links as Record<string, string>) : undefined,
      acl: typeof entry.acl === "object" && entry.acl ? (entry.acl as Record<string, unknown>) : undefined,
      raw: entry,
    }));
  }

  private namespacedPath(path: string): string {
    return path.replace("{owner}", encodeURIComponent(this.config.owner)).replace("{app}", encodeURIComponent(this.config.app));
  }

  private async requestJson(
    path: string,
    options: { method?: string; body?: URLSearchParams; query?: Record<string, string> } = {},
  ): Promise<Record<string, any>> {
    const url = new URL(`${this.config.baseUrl}${path}`);
    Object.entries(options.query ?? {}).forEach(([key, value]) => url.searchParams.set(key, value));
    if (!url.searchParams.has("output_mode")) url.searchParams.set("output_mode", "json");

    const response = await this.fetchImpl(url, {
      method: options.method ?? "GET",
      headers: {
        ...this.getAuthHeaders(),
        ...(options.body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      },
      body: options.body?.toString(),
      signal: AbortSignal.timeout(this.config.timeoutMs),
    } as RequestInit);

    const text = await response.text();
    const payload = text ? safeJsonParse(text) : {};

    if (!response.ok) {
      throw new SplunkApiError(`Splunk API request failed with status ${response.status}`, response.status, payload);
    }

    if (typeof payload !== "object" || payload === null) {
      throw new SplunkApiError("Splunk API returned a non-JSON object payload", response.status, text);
    }

    return payload;
  }

  private getAuthHeaders(): Record<string, string> {
    if (this.config.credentials.type === "token") {
      return { Authorization: `Bearer ${this.config.credentials.token}` };
    }

    return {
      Authorization: `Basic ${Buffer.from(`${this.config.credentials.username}:${this.config.credentials.password}`).toString("base64")}`,
    };
  }


  private pickRows(payload: Record<string, any>): Array<Record<string, unknown>> {
    if (Array.isArray(payload.results)) return payload.results;
    if (Array.isArray(payload.rows) && Array.isArray(payload.fields)) {
      return payload.rows.map((row: unknown[]) =>
        Object.fromEntries(payload.fields.map((field: string, index: number) => [field, row[index]])),
      );
    }
    return [];
  }

  private pickFields(payload: Record<string, any>): string[] | undefined {
    if (Array.isArray(payload.fields)) return payload.fields;
    const rows = this.pickRows(payload);
    return rows[0] ? Object.keys(rows[0]) : undefined;
  }
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

