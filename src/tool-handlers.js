export function createToolHandlers(client) {
  return {
    async search({ query, count } = {}) {
      if (!query) {
        throw new Error('query is required');
      }

      const result = await client.runSearch(query, { count });
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2)
          }
        ],
        structuredContent: result
      };
    },

    async listIndexes({ count } = {}) {
      const indexes = await client.listIndexes({ count });
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(indexes, null, 2)
          }
        ],
        structuredContent: { indexes }
      };
    }
  };
}
