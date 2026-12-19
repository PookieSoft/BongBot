import { vi, describe, it, test, expect, beforeEach, afterEach } from 'vitest';
import type { ChatInputCommandInteraction, CacheType } from 'discord.js';
import { ExtendedClient } from '@pookiesoft/bongbot-core';

// Mock functions
const mockGenerateCard = vi.fn<() => Promise<any>>();
const mockBuildError = vi.fn<() => Promise<string>>();

// Mock infoCard before import
vi.doMock('@pookiesoft/bongbot-core', () => ({
    generateCard: mockGenerateCard,
}));

// Mock errorBuilder before import
vi.doMock('../../src/helpers/errorBuilder.js', () => ({
    buildError: mockBuildError,
}));

// Import after mocking
const { default: infoCommand } = await import('../../src/commands/info.js');

// Inline command structure tests
describe('command structure', () => {
    test('should have a data property', () => {
        expect(infoCommand.data).toBeDefined();
    });

    test('should have a name of "info"', () => {
        expect(infoCommand.data.name).toBe('info');
    });

    test('should have a description', () => {
        expect(infoCommand.data.description).toBeTruthy();
    });

    test('should have an execute method', () => {
        expect(infoCommand.execute).toBeInstanceOf(Function);
    });
});

describe('info command execution', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should return an embed on success', async () => {
        const mockEmbed = { title: 'Test Embed' };
        mockGenerateCard.mockResolvedValue(mockEmbed);

        const mockInteraction = {} as unknown as ChatInputCommandInteraction<CacheType>;
        const mockClient = {} as unknown as ExtendedClient;
        const result = await infoCommand.execute(mockInteraction, mockClient);

        expect(mockGenerateCard).toHaveBeenCalled();
        expect(result).toEqual({ embeds: [mockEmbed] });
    });

    it('should return an error message on failure', async () => {
        mockGenerateCard.mockRejectedValue(new Error('Card generation failed'));
        mockBuildError.mockResolvedValue('Error message');
        const mockClient = {} as unknown as ExtendedClient;
        const mockInteraction = {} as unknown as ChatInputCommandInteraction<CacheType>;
        const result = await infoCommand.execute(mockInteraction, mockClient);

        expect(mockGenerateCard).toHaveBeenCalled();
        expect(mockBuildError).toHaveBeenCalled();
        expect(result).toBe('Error message');
    });
});
