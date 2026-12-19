/**
 * @fileoverview Shared utilities for command testing to eliminate code duplication
 */
import { vi, describe, it, expect } from 'vitest';
import { Command } from './interfaces.js';
import fs from 'fs';

/**
 * Standard command structure tests that all commands should pass
 * @param {Object} command - The command module to test
 * @param {string} expectedName - Expected command name
 * @param {string} expectedAttachment - Expected attachment filename (for media commands)
 */
const testCommandStructure = (command: Command, expectedName: string) => {
    describe(`${expectedName} command structure`, () => {
        it('should have a data property of SlashCommandBuilder type', () => {
            expect(command.data.constructor.name).toBe('SlashCommandBuilder');
        });

        it(`should have a name of "${expectedName}"`, () => {
            expect(command.data.name).toBe(expectedName);
        });

        it('should have a description', () => {
            expect(command.data.description).toBeTruthy();
        });

        it('should have an execute method', () => {
            expect(command.execute).toBeInstanceOf(Function);
        });
    });
};

/**
 * Standard media command tests for commands that return file attachments
 * @param {Object} command - The command module to test
 * @param {string} expectedAttachment - Expected attachment filename
 */
const testMediaCommand = (command: Command, expectedAttachment: string) => {
    describe(`${command.data.name} command execution`, () => {
        it(`should return an object with ${expectedAttachment} as attachment`, async () => {
            const result = await command.execute();
            expect(result).toHaveProperty('files');
            expect(result.files[0]).toHaveProperty('attachment');
            expect(result.files[0]).toHaveProperty('name');
            expect(result.files[0].name).toBe(expectedAttachment);
        });

        it('should handle errors gracefully', async () => {
            // Force an error condition
            vi.spyOn(fs, 'readFileSync').mockImplementation(function () {
                throw new Error('File not found');
            });

            const result = await command.execute();
            expect(result.isError).toBe(true);
        });
    });
};

/**
 * Setup function for media command tests
 * @param {string} commandName - Name of the command
 * @param {string} filename - Expected filename
 * @param {string} moduleName - Optional module name if different from command name
 */
const setupMediaCommandTest = async (commandName: string, filename: string, moduleName = commandName) => {
    const command = await import(`../../src/commands/${moduleName}`).then((mod) => mod.default);
    describe(`${commandName} command`, () => {
        testCommandStructure(command, commandName);
        testMediaCommand(command, filename);
    });
};

interface MockInteractionOptions {
    commandName?: string;
    // Add other optional properties that can be passed in options if needed
}

/**
 * Create a standardized mock interaction for testing
 * @param {Object} options - Configuration for the mock interaction
 * @returns {Object} Mock interaction object
 */
const createMockInteraction = (options: MockInteractionOptions = {}) => {
    const defaults = {
        options: {
            getString: vi.fn(),
            getInteger: vi.fn(),
            getUser: vi.fn(),
        },
        guild: {
            id: 'test_guild_id',
            members: {
                cache: new Map(),
                fetch: vi.fn(),
            },
        },
        user: {
            id: 'test_user_id',
            username: 'testuser',
        },
        reply: vi.fn(),
        commandName: options.commandName || 'test',
    };

    return { ...defaults, ...options };
};

/**
 * Create a standardized mock client for testing
 * @param {Object} options - Configuration for the mock client
 * @returns {Object} Mock client object
 */
const createMockClient = (options = {}) => {
    const defaults = {
        user: {
            displayAvatarURL: vi.fn(function () {
                return 'http://example.com/bot_avatar.jpg';
            }),
        },
        commands: new Map(),
    };

    return { ...defaults, ...options };
};

export { testCommandStructure, testMediaCommand, setupMediaCommandTest, createMockInteraction, createMockClient };
