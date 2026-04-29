export class SplunkClient {
  constructor({ baseUrl, token, fetchImpl = globalThis.fetch } = {}) {
    if (!baseUrl) throw new Error('baseUrl is required');
    if (!token) throw new Error('token is required');
    if (typeof fetchImpl !== 'function') throw new Error('fetchImpl is required');

    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.token = token;
    this.fetchImpl = fetchImpl;
  }

  async runSearch(query, { count = 100, outputMode = 'json' } = {}) {
    const response = await this.fetchImpl(`${this.baseUrl}/services/search/jobs/export`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({ search: query, count: String(count), output_mode: outputMode })
    });

    const payload = await parseResponse(response);
    if (!response.ok) {
      throw createSplunkError('search_failed', payload, response.status);
    }

    return {
      fields: payload.fields ?? [],
      results: payload.results ?? []
    };
  }

  async listIndexes({ count = 100 } = {}) {
    const response = await this.fetchImpl(
      `${this.baseUrl}/services/data/indexes?output_mode=json&count=${encodeURIComponent(count)}`,
      {
        headers: {
          Authorization: `Bearer ${this.token}`
        }
      }
    );

    const payload = await parseResponse(response);
    if (!response.ok) {
      throw createSplunkError('list_indexes_failed', payload, response.status);
    }

    return (payload.entry ?? []).map((entry) => ({
      name: entry.name,
      totalEventCount: entry.content?.totalEventCount ?? 0,
      maxTotalDataSizeMB: entry.content?.maxTotalDataSizeMB ?? null
    }));
  }
}

export async function parseResponse(response) {
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}

export function createSplunkError(code, payload, status) {
  const detail = payload?.messages?.map((item) => item.text).join('; ') || payload?.error || 'Unknown Splunk error';
  const error = new Error(detail);
  error.code = code;
  error.status = status;
  error.payload = payload;
  return error;
}
