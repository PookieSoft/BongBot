import { beforeAll, afterEach, afterAll } from 'vitest';
import { LOGGER } from '@pookiesoft/bongbot-core';
import { server } from './mocks/server.js';

// Replace bongbot-core's default (SQLite) logger with a silent one, so tests never write to ./logs
LOGGER.register(
    'default',
    class SilentLogger {
        info() {}
        debug() {}
        error() {}
    }
);

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => server.resetHandlers());
afterAll(async () => {
    server.close();
    // Allow pending requests to complete before the run exits
    await new Promise((resolve) => setTimeout(resolve, 100));
});
