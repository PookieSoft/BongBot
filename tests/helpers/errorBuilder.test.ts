import { vi, describe, test, expect, beforeEach, afterEach } from 'vitest';
import { MessageFlags, Colors } from 'discord.js';

// Mock functions
const mockLog = vi.fn();
const mockSetTitle = vi.fn<any>().mockReturnThis();
const mockSetColor = vi.fn<any>().mockReturnThis();
const mockToJSON = vi.fn<any>();
const mockConstructEmbedWithRandomFile = vi.fn<() => Promise<any>>();

// Setup mockToJSON to return dynamic values
mockToJSON.mockImplementation(function () {
    return {
        mockEmbed: true,
        title: mockSetTitle.mock.calls[0]?.[0] || '',
        color: mockSetColor.mock.calls[0]?.[0] || null,
    };
});

const mockEmbedBuilder = vi.fn().mockImplementation(function () {
    return {
        setTitle: mockSetTitle,
        setColor: mockSetColor,
        toJSON: mockToJSON,
    };
});

// Mock core's LOGGER before import
vi.doMock('@pookiesoft/bongbot-core', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@pookiesoft/bongbot-core')>()),
    LOGGER: {
        log: mockLog,
    },
}));

// Mock embedBuilder before import
vi.doMock('../../src/helpers/embedBuilder.js', () => ({
    default: mockEmbedBuilder,
}));

// Setup constructEmbedWithRandomFile mock
mockConstructEmbedWithRandomFile.mockImplementation(async function () {
    return {
        embeds: [
            {
                mockEmbed: true,
                title: mockSetTitle.mock.calls[0]?.[0] || '',
                color: mockSetColor.mock.calls[0]?.[0] || null,
            },
        ],
        files: [{ name: 'mockFile.png' }],
    };
});

// Reconfigure mockEmbedBuilder to return the mock with constructEmbedWithRandomFile
mockEmbedBuilder.mockImplementation(function () {
    return {
        constructEmbedWithRandomFile: mockConstructEmbedWithRandomFile,
    };
});

// Import after mocking
const errorBuilder = await import('../../src/helpers/errorBuilder.js');

describe('errorBuilder helper', () => {
    // Create a mock embed instance that will be returned
    const createMockEmbedInstance = () => ({
        setTitle: mockSetTitle,
        setColor: mockSetColor,
        toJSON: mockToJSON,
    });

    beforeEach(() => {
        vi.clearAllMocks();
        // Mock console.error to prevent actual logging during tests
        vi.spyOn(console, 'error').mockImplementation(function () {});

        // Reset mock implementations
        mockSetTitle.mockClear().mockReturnThis();
        mockSetColor.mockClear().mockReturnThis();
        mockToJSON.mockClear();

        // Reset constructEmbedWithRandomFile
        mockConstructEmbedWithRandomFile.mockClear().mockImplementation(async function () {
            return {
                embeds: [createMockEmbedInstance()],
                files: [{ name: 'mockFile.png' }],
            };
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('buildError should correctly build an error embed with command name', async () => {
        const mockInteraction = { commandName: 'testCommand' };
        const mockError = new Error('Test Error Message');

        const result = await errorBuilder.buildError(mockInteraction as any, mockError);

        expect(mockLog).toHaveBeenCalledWith(mockError);
        expect(mockEmbedBuilder).toHaveBeenCalledTimes(1);
        expect(result).toEqual({
            embeds: [
                {
                    mockEmbed: true,
                    title: 'There was an error while executing the "testCommand" command.',
                    color: Colors.Red,
                },
            ],
            files: [{ name: 'mockFile.png' }],
            flags: MessageFlags.Ephemeral,
            isError: true,
        });
    });

    test('buildError should correctly build an error embed for unknown command', async () => {
        const mockInteraction = { commandName: undefined };
        const mockError = new Error('Test Error Message');

        const result = await errorBuilder.buildError(mockInteraction as any, mockError);

        expect(mockLog).toHaveBeenCalledWith(mockError);
        expect(mockEmbedBuilder).toHaveBeenCalledTimes(1);
        expect(result).toEqual({
            embeds: [
                {
                    mockEmbed: true,
                    title: 'There was an error while executing the "unknown" command.',
                    color: Colors.Red,
                },
            ],
            files: [{ name: 'mockFile.png' }],
            flags: MessageFlags.Ephemeral,
            isError: true,
        });
    });

    test('buildUnknownError should correctly build an error embed with default message', async () => {
        const mockError = new Error('Unexpected Error');

        const result = await errorBuilder.buildUnknownError(mockError);

        expect(mockLog).toHaveBeenCalledWith(mockError);
        expect(mockEmbedBuilder).toHaveBeenCalledTimes(1);
        expect(result).toEqual({
            embeds: [
                {
                    mockEmbed: true,
                    title: "Leave me alone! I'm not talking to you! (there was an unexpected error)",
                    color: Colors.Red,
                },
            ],
            files: [{ name: 'mockFile.png' }],
            flags: MessageFlags.Ephemeral,
            isError: true,
        });
    });
});
