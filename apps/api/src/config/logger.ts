type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogPayload {
  level: LogLevel;
  message: string;
  requestId?: string;
  meta?: Record<string, unknown>;
}

function writeLog({ level, message, requestId, meta }: LogPayload): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    ...(requestId ? { requestId } : {}),
    message,
    ...(meta && Object.keys(meta).length > 0 ? { meta } : {}),
  };

  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>, requestId?: string) =>
    writeLog({ level: 'info', message, meta, requestId }),
  warn: (message: string, meta?: Record<string, unknown>, requestId?: string) =>
    writeLog({ level: 'warn', message, meta, requestId }),
  error: (message: string, meta?: Record<string, unknown>, requestId?: string) =>
    writeLog({ level: 'error', message, meta, requestId }),
  debug: (message: string, meta?: Record<string, unknown>, requestId?: string) => {
    if (process.env.NODE_ENV !== 'production') {
      writeLog({ level: 'debug', message, meta, requestId });
    }
  },
};
