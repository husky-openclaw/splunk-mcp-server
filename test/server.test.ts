import { describe, expect, it } from 'vitest';
import { formatToolError } from '../src/server.js';
import { SplunkApiError } from '../src/splunk-client.js';

describe('server formatting helpers', () => {
  it('formats Splunk API errors into MCP-friendly structured content', () => {
    const result = formatToolError(new SplunkApiError('Unauthorized', 401, { message: 'bad token' }));
    expect(result.structuredContent).toEqual({
      error: 'Unauthorized',
      status: 401,
      details: { message: 'bad token' },
    });
    expect(result.content[0].text).toContain('Unauthorized');
  });
});
