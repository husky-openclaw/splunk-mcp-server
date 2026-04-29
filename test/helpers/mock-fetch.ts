type MockResponse = { ok: boolean; status: number; body: unknown };

type CallRecord = { url: string; options: RequestInit };

export function createMockFetch(responses: MockResponse[]) {
  const queue = [...responses];
  const calls: CallRecord[] = [];

  const fetchImpl: typeof fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const next = queue.shift();
    if (!next) {
      throw new Error('No mocked response remaining');
    }

    calls.push({
      url: String(input),
      options: init ?? {},
    });

    return new Response(JSON.stringify(next.body), {
      status: next.status,
      headers: { 'content-type': 'application/json' },
    });
  };

  return { fetchImpl, calls };
}
