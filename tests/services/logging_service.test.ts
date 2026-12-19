import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Logger } from '../../src/helpers/interfaces.js';

const mockDefaultLoggerInstance: Logger = {
    info: vi.fn(),
    debug: vi.fn(),
    error: vi.fn(),
    close: vi.fn(),
};

const mockFileLoggerInstance: Logger = {
    info: vi.fn(),
    debug: vi.fn(),
    error: vi.fn(),
    close: vi.fn(),
};

const MockDefaultLogger = vi.fn(function () {
    return mockDefaultLoggerInstance;
});
const MockFileLogger = vi.fn(function () {
    return mockFileLoggerInstance;
});

vi.doMock('../../src/loggers/default_logger.js', () => ({
    default: MockDefaultLogger,
}));

vi.doMock('../../src/loggers/file_logger.js', () => ({
    default: MockFileLogger,
}));

describe('LoggingService', () => {
    let LOGGER: typeof import('../../src/services/logging_service.js').default;
    let originalDefaultLogger: string | undefined;

    beforeEach(async () => {
        vi.clearAllMocks();
        originalDefaultLogger = process.env.DEFAULT_LOGGER;
        delete process.env.DEFAULT_LOGGER;

        vi.resetModules();

        const module = await import('../../src/services/logging_service.js');
        LOGGER = module.default;
    });

    afterEach(() => {
        if (originalDefaultLogger) {
            process.env.DEFAULT_LOGGER = originalDefaultLogger;
        } else {
            delete process.env.DEFAULT_LOGGER;
        }
        LOGGER.closeAll();
    });

    describe('default getter', () => {
        it('should return the default logger when DEFAULT_LOGGER is not set', () => {
            const logger = LOGGER.default;
            expect(logger).toBe(mockDefaultLoggerInstance);
        });

        it('should return the file logger when DEFAULT_LOGGER is set to "file"', async () => {
            process.env.DEFAULT_LOGGER = 'file';
            vi.resetModules();
            const module = await import('../../src/services/logging_service.js');
            const logger = module.default.default;
            expect(logger).toBe(mockFileLoggerInstance);
        });

        it('should return the same logger instance on subsequent calls', () => {
            const logger1 = LOGGER.default;
            const logger2 = LOGGER.default;
            expect(logger1).toBe(logger2);
            expect(MockDefaultLogger).toHaveBeenCalledTimes(1);
        });
    });

    describe('log method', () => {
        it('should call error method when passed an Error instance', async () => {
            const testError = new Error('Test error message');
            await LOGGER.log(testError);
            expect(mockDefaultLoggerInstance.error).toHaveBeenCalledWith(testError);
        });

        it('should call debug method when passed a string', async () => {
            await LOGGER.log('Test debug message');
            expect(mockDefaultLoggerInstance.debug).toHaveBeenCalledWith('Test debug message');
        });

        it('should stringify and call debug method when passed an object', async () => {
            const testObj = { key: 'value', num: 123 };
            await LOGGER.log(testObj);
            expect(mockDefaultLoggerInstance.debug).toHaveBeenCalledWith(JSON.stringify(testObj));
        });

        it('should stringify and call debug method when passed an array', async () => {
            const testArray = [1, 2, 3];
            await LOGGER.log(testArray);
            expect(mockDefaultLoggerInstance.debug).toHaveBeenCalledWith(JSON.stringify(testArray));
        });

        it('should stringify and call debug method when passed a number', async () => {
            await LOGGER.log(42);
            expect(mockDefaultLoggerInstance.debug).toHaveBeenCalledWith('42');
        });
    });

    describe('LoggerService singleton', () => {
        it('should reuse existing file logger connection', async () => {
            process.env.DEFAULT_LOGGER = 'file';
            vi.resetModules();
            const module = await import('../../src/services/logging_service.js');
            const logger1 = module.default.default;
            const logger2 = module.default.default;
            expect(logger1).toBe(logger2);
        });

        it('should create separate instances for default and file loggers', async () => {
            vi.resetModules();
            const module = await import('../../src/services/logging_service.js');

            delete process.env.DEFAULT_LOGGER;
            const defaultLogger = module.default.default;

            process.env.DEFAULT_LOGGER = 'file';
            const fileLogger = module.default.default;

            expect(defaultLogger).not.toBe(fileLogger);
        });
    });

    describe('closeAll method', () => {
        it('should close all logger connections', async () => {
            vi.resetModules();
            const module = await import('../../src/services/logging_service.js');

            // Access both loggers to create connections
            delete process.env.DEFAULT_LOGGER;
            module.default.default;

            process.env.DEFAULT_LOGGER = 'file';
            module.default.default;

            // Close all connections
            module.default.closeAll();

            expect(mockDefaultLoggerInstance.close).toHaveBeenCalled();
            expect(mockFileLoggerInstance.close).toHaveBeenCalled();
        });

        it('should handle loggers without close method', async () => {
            vi.resetModules();

            // Create a logger without a close method
            const loggerWithoutClose: Logger = {
                info: vi.fn(),
                debug: vi.fn(),
                error: vi.fn(),
            };
            MockDefaultLogger.mockImplementationOnce(function () {
                return loggerWithoutClose;
            });

            const module = await import('../../src/services/logging_service.js');
            delete process.env.DEFAULT_LOGGER;
            module.default.default;

            // Should not throw when close is undefined
            expect(() => module.default.closeAll()).not.toThrow();
        });

        it('should clear connections after closeAll', async () => {
            vi.resetModules();
            const module = await import('../../src/services/logging_service.js');

            delete process.env.DEFAULT_LOGGER;
            module.default.default;
            module.default.closeAll();

            // Reset mock to track new instantiation
            MockDefaultLogger.mockClear();

            // Getting logger again should create a new instance
            module.default.default;
            expect(MockDefaultLogger).toHaveBeenCalledTimes(1);
        });
    });
});
