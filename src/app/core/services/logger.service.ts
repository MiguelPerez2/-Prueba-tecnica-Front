import { Injectable } from '@angular/core';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface ClientLogEntry {
  level: LogLevel;
  message: string;
  context: string;
  data?: unknown;
  timestamp: string;
}

@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  debug(message: string, context = 'App', data?: unknown): void {
    this.write('DEBUG', message, context, data);
  }

  info(message: string, context = 'App', data?: unknown): void {
    this.write('INFO', message, context, data);
  }

  warn(message: string, context = 'App', data?: unknown): void {
    this.write('WARN', message, context, data);
  }

  error(message: string, context = 'App', data?: unknown): void {
    this.write('ERROR', message, context, data);
  }

  buildServerPayload(entry: ClientLogEntry): Record<string, unknown> {
    return {
      level: entry.level,
      message: entry.message,
      context: entry.context,
      data: entry.data,
      timestamp: entry.timestamp,
      source: 'frontend'
    };
  }

  private write(level: LogLevel, message: string, context: string, data?: unknown): void {
    const entry: ClientLogEntry = {
      level,
      message,
      context,
      data,
      timestamp: new Date().toISOString()
    };

    const logMessage = `[${entry.timestamp}] [${entry.level}] [${entry.context}] ${entry.message}`;

    switch (level) {
      case 'DEBUG':
        console.debug(logMessage, entry.data ?? '');
        break;
      case 'INFO':
        console.info(logMessage, entry.data ?? '');
        break;
      case 'WARN':
        console.warn(logMessage, entry.data ?? '');
        break;
      case 'ERROR':
        console.error(logMessage, entry.data ?? '');
        break;
      default:
        console.log(logMessage, entry.data ?? '');
    }
  }
}
