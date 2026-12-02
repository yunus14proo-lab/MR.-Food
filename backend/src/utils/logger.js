'use strict';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const currentLevel = LEVELS[(process.env.LOG_LEVEL || 'info').toLowerCase()] || LEVELS.info;

function stamp() {
  return new Date().toISOString();
}

function write(level, scope, message, meta) {
  if (LEVELS[level] < currentLevel) return;
  const prefix = `[${stamp()}] [${level.toUpperCase()}]${scope ? ` [${scope}]` : ''}`;
  const target = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  if (meta === undefined) target(`${prefix} ${message}`);
  else target(`${prefix} ${message}`, meta);
}

function createLogger(scope) {
  return {
    debug: (message, meta) => write('debug', scope, message, meta),
    info: (message, meta) => write('info', scope, message, meta),
    warn: (message, meta) => write('warn', scope, message, meta),
    error: (message, meta) => write('error', scope, message, meta),
  };
}

module.exports = { createLogger, logger: createLogger('app') };
