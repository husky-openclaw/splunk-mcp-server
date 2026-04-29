export type TokenCredentials = {
  type: 'token';
  token: string;
};

export type BasicCredentials = {
  type: 'basic';
  username: string;
  password: string;
};

export type SplunkConfig = {
  url: string;
  authMode: 'token' | 'basic';
  credentials: TokenCredentials | BasicCredentials;
  app: string;
  owner: string;
  timeoutMs: number;
  tls: {
    verify: boolean;
    caCertPath?: string;
  };
  nodeEnv: 'development' | 'test' | 'production';
};

export declare class ConfigError extends Error {
  issues: string[];
  constructor(issues: string[]);
}

export declare function getConfigSchema(): Record<string, unknown>;
export declare function loadConfig(env?: NodeJS.ProcessEnv): SplunkConfig;
