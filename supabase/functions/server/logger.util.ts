/**
 * Structured Logger Utility
 * Provides consistent, structured logging for debugging and observability
 */

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface LogContext {
  service?: string;
  userId?: string;
  requestId?: string;
  endpoint?: string;
  method?: string;
  [key: string]: any;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
  error?: {
    message: string;
    stack?: string;
    code?: string;
  };
}

class Logger {
  private service: string;

  constructor(service: string = 'make-server') {
    this.service = service;
  }

  /**
   * Format log entry as structured JSON
   */
  private formatEntry(level: LogLevel, message: string, context?: LogContext, error?: Error): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: {
        service: this.service,
        ...context,
      },
    };

    if (error) {
      entry.error = {
        message: error.message,
        stack: error.stack,
        code: (error as any).code,
      };
    }

    return entry;
  }

  /**
   * Write log entry to console
   */
  private write(entry: LogEntry): void {
    const output = JSON.stringify(entry);

    switch (entry.level) {
      case 'DEBUG':
      case 'INFO':
        console.log(output);
        break;
      case 'WARN':
        console.warn(output);
        break;
      case 'ERROR':
        console.error(output);
        break;
    }
  }

  /**
   * Debug level logging
   */
  debug(message: string, context?: LogContext): void {
    const entry = this.formatEntry('DEBUG', message, context);
    this.write(entry);
  }

  /**
   * Info level logging
   */
  info(message: string, context?: LogContext): void {
    const entry = this.formatEntry('INFO', message, context);
    this.write(entry);
  }

  /**
   * Warning level logging
   */
  warn(message: string, context?: LogContext, error?: Error): void {
    const entry = this.formatEntry('WARN', message, context, error);
    this.write(entry);
  }

  /**
   * Error level logging
   */
  error(message: string, context?: LogContext, error?: Error): void {
    const entry = this.formatEntry('ERROR', message, context, error);
    this.write(entry);
  }

  /**
   * Log HTTP request
   */
  request(method: string, path: string, context?: LogContext): void {
    this.info('HTTP Request', {
      method,
      endpoint: path,
      ...context,
    });
  }

  /**
   * Log HTTP response
   */
  response(method: string, path: string, status: number, duration?: number, context?: LogContext): void {
    const level: LogLevel = status >= 500 ? 'ERROR' : status >= 400 ? 'WARN' : 'INFO';
    const entry = this.formatEntry(level, 'HTTP Response', {
      method,
      endpoint: path,
      status,
      durationMs: duration,
      ...context,
    });
    this.write(entry);
  }

  /**
   * Log database query
   */
  query(table: string, operation: string, context?: LogContext): void {
    this.debug('Database Query', {
      table,
      operation,
      ...context,
    });
  }

  /**
   * Log authentication event
   */
  auth(event: string, userId?: string, context?: LogContext): void {
    this.info('Auth Event', {
      event,
      userId,
      ...context,
    });
  }

  /**
   * Log security event
   */
  security(event: string, severity: 'low' | 'medium' | 'high' | 'critical', context?: LogContext): void {
    const level: LogLevel = severity === 'critical' || severity === 'high' ? 'ERROR' : 'WARN';
    const entry = this.formatEntry(level, `Security Event: ${event}`, {
      severity,
      ...context,
    });
    this.write(entry);
  }

  /**
   * Log performance metric
   */
  performance(metric: string, value: number, unit: string, context?: LogContext): void {
    this.info('Performance Metric', {
      metric,
      value,
      unit,
      ...context,
    });
  }

  /**
   * Create child logger with additional context
   */
  child(context: LogContext): Logger {
    const childLogger = new Logger(this.service);
    const originalWrite = childLogger.write.bind(childLogger);
    childLogger.write = (entry: LogEntry) => {
      entry.context = { ...context, ...entry.context };
      originalWrite(entry);
    };
    return childLogger;
  }
}

// Export singleton instance
export const logger = new Logger('make-server');

// Export class for creating custom instances
export { Logger };
