import { vi, describe, it, test, expect, beforeEach, afterEach } from 'vitest';
import type { Client, ChatInputCommandInteraction, CacheType } from 'discord.js';

// Mock functions must be defined before unstable_mockModule
const mockBuild = vi.fn<() => Promise<any>>().mockResolvedValue({
    files: [{ attachment: 'mock-attachment', name: 'clown.jpg' }],
});
const mockAddDefaultFooter = vi.fn<any>().mockReturnValue({ build: mockBuild });
const mockConstructEmbedWithImage = vi.fn<any>().mockReturnValue({
    addDefaultFooter: mockAddDefaultFooter,
});
const mockBuildError = vi.fn<() => Promise<any>>().mockResolvedValue({
    embeds: [],
    files: [],
    flags: 64,
    isError: true,
});

// Mock embedBuilder before any imports that use it
vi.doMock('../../src/helpers/embedBuilder.js', () => ({
    default: vi.fn().mockImplementation(function () {
        return {
            constructEmbedWithImage: mockConstructEmbedWithImage,
        };
    }),
}));

// Mock errorBuilder before any imports that use it
vi.doMock('../../src/helpers/errorBuilder.js', () => ({
    buildError: mockBuildError,
}));

// Now import the command (after mocks are set up)
const { default: youCommand } = (await import('../../src/commands/you.js')) as { default: any };

// Import and run test utilities inline to avoid module resolution issues
describe('command structure', () => {
    test('should have a data property', () => {
        expect(youCommand.data).toBeDefined();
    });

    test('should have a name of "you"', () => {
        expect(youCommand.data.name).toBe('you');
    });

    test('should have a description', () => {
        expect(youCommand.data.description).toBeTruthy();
    });

    test('should have an execute method', () => {
        expect(youCommand.execute).toBeInstanceOf(Function);
    });
});

describe('you command execution', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockBuild.mockResolvedValue({
            files: [{ attachment: 'mock-attachment', name: 'clown.jpg' }],
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should return the correct file object', async () => {
        const mockInteraction = {} as unknown as ChatInputCommandInteraction<CacheType>;
        const mockClient = {
            version: '1.0.0',
            user: {
                displayAvatarURL: vi.fn().mockReturnValue('http://example.com/avatar.png'),
            },
        } as unknown as Client;

        const result = await youCommand.execute(mockInteraction, mockClient);

        expect(mockConstructEmbedWithImage).toHaveBeenCalledWith('clown.jpg');
        expect(mockAddDefaultFooter).toHaveBeenCalledWith(mockClient);
        expect(mockBuild).toHaveBeenCalled();
        expect(result).toHaveProperty('files');
        expect((result as any).files[0]).toHaveProperty('attachment');
        expect((result as any).files[0].name).toBe('clown.jpg');
    });

    it('should handle error scenarios', async () => {
        // Make the build function throw an error for this test
        mockBuild.mockRejectedValueOnce(new Error('Build failed'));

        const mockInteraction = {
            commandName: 'you',
        } as unknown as ChatInputCommandInteraction<CacheType>;
        const mockClient = {
            version: '1.0.0',
            user: {
                displayAvatarURL: vi.fn().mockReturnValue('http://example.com/avatar.png'),
            },
        } as unknown as Client;

        const result = await youCommand.execute(mockInteraction, mockClient);
        expect(result).toHaveProperty('isError', true);
        expect(result).toHaveProperty('embeds');
        expect(result).toHaveProperty('files');
        expect(result).toHaveProperty('flags', 64); // MessageFlags.Ephemeral
    });
});
