export type ConfigIssue = {
  readonly path: string;
  readonly message: string;
};

export type ConfigErrorCode = 'FILE_READ' | 'PARSE' | 'VALIDATION';

export class ConfigError extends Error {
  constructor(
    readonly code: ConfigErrorCode,
    message: string,
    readonly issues: readonly ConfigIssue[] = [],
    readonly path?: string,
  ) {
    super(message);
    this.name = 'ConfigError';
  }
}

export type ObservabilityLogLevel = 'debug' | 'info' | 'warn' | 'error';

export type ObservabilityEnvironment = 'development' | 'test' | 'production';

export type ObservabilityConfig = {
  readonly logLevel: ObservabilityLogLevel;
  readonly diagnosticsEnabled: boolean;
  readonly diagnosticsDir: string;
  readonly consoleDiagnostics: boolean;
  readonly samplingRatio: number;
  readonly telemetryExporterEndpoint?: string;
};

export type ObservabilityConfigOptions = {
  readonly environment?: ObservabilityEnvironment;
};

export const OBSERVABILITY_ENV_KEYS = {
  consoleDiagnostics: 'OBSERVABILITY_CONSOLE_DIAGNOSTICS',
  diagnosticsDir: 'OBSERVABILITY_DIAGNOSTICS_DIR',
  diagnosticsEnabled: 'OBSERVABILITY_DIAGNOSTICS_ENABLED',
  logLevel: 'OBSERVABILITY_LOG_LEVEL',
  samplingRatio: 'OBSERVABILITY_SAMPLING_RATIO',
  telemetryExporterEndpoint: 'OBSERVABILITY_EXPORTER_ENDPOINT',
} as const;

const OBSERVABILITY_LOG_LEVELS = new Set<ObservabilityLogLevel>([
  'debug',
  'info',
  'warn',
  'error',
]);
const SENSITIVE_OBSERVABILITY_KEY_PATTERN =
  /(authorization|cookie|localstorage|password|profiledir|profilepath|secret|sessionstorage|storagestate|token)/i;
export function defaultObservabilityConfig(
  environment: ObservabilityEnvironment = 'development',
): ObservabilityConfig {
  if (environment === 'production') {
    return {
      consoleDiagnostics: false,
      diagnosticsDir: './data/diagnostics',
      diagnosticsEnabled: false,
      logLevel: 'info',
      samplingRatio: 1,
    };
  }

  if (environment === 'test') {
    return {
      consoleDiagnostics: false,
      diagnosticsDir: './tmp/diagnostics',
      diagnosticsEnabled: false,
      logLevel: 'error',
      samplingRatio: 1,
    };
  }

  return {
    consoleDiagnostics: true,
    diagnosticsDir: './data/diagnostics',
    diagnosticsEnabled: true,
    logLevel: 'debug',
    samplingRatio: 1,
  };
}

export function parseObservabilityConfig(
  value: unknown = {},
  options: ObservabilityConfigOptions = {},
): ObservabilityConfig {
  const environment = options.environment ?? 'development';
  const defaults = defaultObservabilityConfig(environment);
  const issues: ConfigIssue[] = [];

  if (value === undefined) {
    return defaults;
  }
  if (!isRecord(value)) {
    throw validationError([
      { path: 'observability', message: 'must be an object' },
    ]);
  }

  collectSensitiveObservabilityIssues(value, 'observability', issues);

  const logLevel = readOptionalLogLevel(
    value,
    'observability.logLevel',
    'logLevel',
    issues,
  );
  const diagnosticsEnabled = readOptionalBoolean(
    value,
    'observability.diagnosticsEnabled',
    'diagnosticsEnabled',
    issues,
  );
  const diagnosticsDir = readOptionalString(
    value,
    'observability.diagnosticsDir',
    'diagnosticsDir',
    issues,
  );
  const consoleDiagnostics = readOptionalBoolean(
    value,
    'observability.consoleDiagnostics',
    'consoleDiagnostics',
    issues,
  );
  const samplingRatio = readOptionalRatio(
    value,
    'observability.samplingRatio',
    'samplingRatio',
    issues,
  );
  const telemetryExporterEndpoint = readOptionalUrl(
    value,
    'observability.telemetryExporterEndpoint',
    'telemetryExporterEndpoint',
    issues,
  );

  if (issues.length > 0) {
    throw validationError(issues);
  }

  return {
    consoleDiagnostics: consoleDiagnostics ?? defaults.consoleDiagnostics,
    diagnosticsDir: diagnosticsDir ?? defaults.diagnosticsDir,
    diagnosticsEnabled: diagnosticsEnabled ?? defaults.diagnosticsEnabled,
    logLevel: logLevel ?? defaults.logLevel,
    samplingRatio: samplingRatio ?? defaults.samplingRatio,
    ...(telemetryExporterEndpoint ? { telemetryExporterEndpoint } : {}),
  };
}

export function parseObservabilityEnv(
  env: Record<string, string | undefined>,
  options: ObservabilityConfigOptions = {},
): ObservabilityConfig {
  const environment =
    options.environment ?? readEnvironment(env.NODE_ENV) ?? 'development';

  return parseObservabilityConfig(
    {
      consoleDiagnostics: env[OBSERVABILITY_ENV_KEYS.consoleDiagnostics],
      diagnosticsDir: env[OBSERVABILITY_ENV_KEYS.diagnosticsDir],
      diagnosticsEnabled: env[OBSERVABILITY_ENV_KEYS.diagnosticsEnabled],
      logLevel: env[OBSERVABILITY_ENV_KEYS.logLevel],
      samplingRatio: env[OBSERVABILITY_ENV_KEYS.samplingRatio],
      telemetryExporterEndpoint:
        env[OBSERVABILITY_ENV_KEYS.telemetryExporterEndpoint],
    },
    { environment },
  );
}

function readOptionalString(
  value: Record<string, unknown>,
  path: string,
  key: string,
  issues: ConfigIssue[],
): string | undefined {
  const raw = value[key];
  if (raw === undefined) {
    return undefined;
  }
  if (typeof raw !== 'string' || raw.trim() === '') {
    issues.push({ path, message: 'must be a non-empty string' });
    return undefined;
  }
  return raw;
}

function readOptionalBoolean(
  value: Record<string, unknown>,
  path: string,
  key: string,
  issues: ConfigIssue[],
): boolean | undefined {
  const raw = value[key];
  if (raw === undefined) {
    return undefined;
  }
  if (raw === true || raw === 'true') {
    return true;
  }
  if (raw === false || raw === 'false') {
    return false;
  }
  issues.push({ path, message: 'must be true or false' });
  return undefined;
}

function readOptionalLogLevel(
  value: Record<string, unknown>,
  path: string,
  key: string,
  issues: ConfigIssue[],
): ObservabilityLogLevel | undefined {
  const raw = value[key];
  if (raw === undefined) {
    return undefined;
  }
  if (
    typeof raw === 'string' &&
    OBSERVABILITY_LOG_LEVELS.has(raw as ObservabilityLogLevel)
  ) {
    return raw as ObservabilityLogLevel;
  }
  issues.push({ path, message: 'must be debug, info, warn, or error' });
  return undefined;
}

function readOptionalRatio(
  value: Record<string, unknown>,
  path: string,
  key: string,
  issues: ConfigIssue[],
): number | undefined {
  const raw = value[key];
  if (raw === undefined) {
    return undefined;
  }
  const parsed = typeof raw === 'string' ? Number(raw) : raw;
  if (
    typeof parsed !== 'number' ||
    Number.isNaN(parsed) ||
    parsed < 0 ||
    parsed > 1
  ) {
    issues.push({ path, message: 'must be a number between 0 and 1' });
    return undefined;
  }
  return parsed;
}

function readOptionalUrl(
  value: Record<string, unknown>,
  path: string,
  key: string,
  issues: ConfigIssue[],
): string | undefined {
  const raw = value[key];
  if (raw === undefined) {
    return undefined;
  }
  if (typeof raw !== 'string' || !isValidUrl(raw)) {
    issues.push({ path, message: 'must be a valid URL' });
    return undefined;
  }
  return raw;
}

function validationError(issues: readonly ConfigIssue[]): ConfigError {
  return new ConfigError(
    'VALIDATION',
    issues.map((issue) => `${issue.path}: ${issue.message}`).join('; '),
    issues,
  );
}

function collectSensitiveObservabilityIssues(
  value: Record<string, unknown>,
  basePath: string,
  issues: ConfigIssue[],
): void {
  for (const key of Object.keys(value)) {
    const path = `${basePath}.${key}`;
    if (SENSITIVE_OBSERVABILITY_KEY_PATTERN.test(key)) {
      issues.push({
        path,
        message: 'is not supported in observability config',
      });
      continue;
    }
    const child = value[key];
    if (isRecord(child)) {
      collectSensitiveObservabilityIssues(child, path, issues);
    }
  }
}

function readEnvironment(
  value: string | undefined,
): ObservabilityEnvironment | undefined {
  if (value === 'development' || value === 'test' || value === 'production') {
    return value;
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}
