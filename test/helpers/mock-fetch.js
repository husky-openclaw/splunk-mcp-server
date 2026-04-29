export function createMockFetch(sequence) {
  const calls = [];

  const fetchImpl = async (url, options = {}) => {
    const next = sequence[calls.length];
    if (!next) {
      throw new Error(`Unexpected fetch call ${calls.length + 1}`);
    }

    calls.push({ url, options });

    return {
      ok: next.ok,
      status: next.status,
      async text() {
        return JSON.stringify(next.body);
      }
    };
  };

  return { fetchImpl, calls };
}
