import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/**/*.test.ts'],
        setupFiles: ['./tests/setup.ts'],
        // src/config switches media.file_root to ./src/ when JEST_WORKER_ID is set; Vitest does not set it
        // AI_DATABASE_PATH keeps chat history out of ./data
        env: { JEST_WORKER_ID: '1', AI_DATABASE_PATH: ':memory:' },
        // keep Jest's behaviour: call history persists until a test clears it explicitly
        clearMocks: false,
        // shared CI reads test-results/junit.xml (Codecov test results)
        reporters: ['default', 'junit'],
        outputFile: { junit: './test-results/junit.xml' },
        coverage: {
            enabled: true,
            provider: 'v8',
            include: ['src/**/*.{js,ts}'],
            // shared CI reads coverage/coverage-summary.json (PR comment) and coverage/lcov.info (Codecov)
            reporter: ['text', 'text-summary', 'json', 'json-summary', 'lcov'],
            reportsDirectory: './coverage',
        },
    },
});
