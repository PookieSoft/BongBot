import { beforeAll, afterEach, afterAll, vi } from 'vitest';
import { server } from './mocks/server.js';

// Global test mock for better-sqlite3 to avoid loading native bindings in tests
const { mockRun, mockPrepare, mockDb } = vi.hoisted(() => {
    const mockRun = vi.fn();
    const mockPrepare = vi.fn(function () {
        return { run: mockRun };
    });
    return {
        mockRun,
        mockPrepare,
        mockDb: {
            prepare: mockPrepare,
            exec: vi.fn(),
            close: vi.fn(),
        },
    };
});
vi.mock('better-sqlite3', () => ({
    // a function implementation, so the mock can be called with `new`
    default: vi.fn(function () {
        return mockDb;
    }),
}));

// Expose the sqlite mocks to tests so we can assert the logger wrote to the DB
// without having to re-mock better-sqlite3 inside each test file.
// Tests can access these at runtime via globalThis.__mockBetterSqliteRun etc.
// @ts-ignore
globalThis.__mockBetterSqliteRun = mockRun;
// @ts-ignore
globalThis.__mockBetterSqlitePrepare = mockPrepare;
// @ts-ignore
globalThis.__mockBetterSqliteDb = mockDb;

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => server.resetHandlers());
afterAll(async () => {
    server.close();
    // Allow pending requests to complete before the run exits
    await new Promise((resolve) => setTimeout(resolve, 100));
});
