/**
 * @fileoverview MSW server setup utilities to eliminate duplication
 */
import { vi, beforeEach, afterEach } from 'vitest';
import { server } from '../mocks/server.js';

/**
 * Standard MSW setup for tests that use HTTP mocking
 * Should be called in describe block of tests that need MSW
 */
const setupMSWServer = () => {
    afterEach(() => server.resetHandlers());
};

/**
 * Standard mock cleanup for tests
 * Includes console mock cleanup and Vitest mock restoration
 */
const setupMockCleanup = () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(function () {});
        vi.spyOn(console, 'warn').mockImplementation(function () {});
        vi.spyOn(console, 'log').mockImplementation(function () {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();
    });
};

/**
 * Combined setup for tests that need both MSW and mock cleanup
 */
const setupStandardTestEnvironment = () => {
    setupMSWServer();
    setupMockCleanup();
};

export { setupStandardTestEnvironment, setupMSWServer, setupMockCleanup, server };
