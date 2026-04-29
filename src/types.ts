export type SplunkToolResult = {
  content: Array<{ type: 'text'; text: string }>;
};

export interface SplunkConfig {
  baseUrl: string;
  username: string;
  password: string;
  owner: string;
  app: string;
  defaultSearchPreview: boolean;
}

export interface SplunkPagination {
  count?: number;
  offset?: number;
}

export interface SplunkSearchParams extends SplunkPagination {
  query: string;
  earliestTime?: string;
  latestTime?: string;
  execMode?: 'normal' | 'blocking' | 'oneshot';
  timeoutSeconds?: number;
  preview?: boolean;
}

export interface SplunkEntitySummary {
  name: string;
  title?: string;
  description?: string;
  disabled?: boolean;
  updated?: string;
  links?: Record<string, string>;
  acl?: Record<string, unknown>;
  raw?: Record<string, unknown>;
}

export interface SplunkSearchResponse {
  sid?: string;
  fields?: string[];
  rows: Array<Record<string, unknown>>;
  messages?: Array<Record<string, unknown>>;
  resultCount?: number;
  preview?: boolean;
  raw?: unknown;
}
