import { vi, describe, it, expect } from 'vitest';
import { setupMockCleanup } from '../utils/testSetup.js';
import { testCommandStructure, createMockInteraction, createMockClient } from '../utils/commandTestUtils.js';
import helpCommand from '../../src/commands/help.js';
import { SlashCommandBuilder } from 'discord.js';
import type { AutocompleteInteraction, ChatInputCommandInteraction } from 'discord.js';
import type { ExtendedClient } from '../../src/helpers/interfaces.js';

// Setup standard mock cleanup
setupMockCleanup();

// Test standard command structure
testCommandStructure(helpCommand, 'help');

describe('help command execution', () => {
    it('should return a list of commands when no command is specified', async () => {
        const mockCommands = new Map<string, any>();
        mockCommands.set('command1', {
            data: new SlashCommandBuilder().setName('command1').setDescription('command1'),
        });
        mockCommands.set('command2', {
            data: new SlashCommandBuilder().setName('command2').setDescription('command2'),
        });

        const mockClient = createMockClient({
            commands: mockCommands,
        }) as unknown as ExtendedClient;

        const interaction = {
            ...createMockInteraction({}),
            options: {
                getString: vi.fn().mockReturnValue(null),
            },
        } as unknown as ChatInputCommandInteraction;

        const result = await helpCommand.execute(interaction, mockClient);

        expect(result).toHaveProperty('embeds');
        expect(result.embeds[0].fields![0].value).toBe('command1\ncommand2');
    });

    it('should return detailed help for a specified command', async () => {
        const mockCommands = new Map<string, any>();
        mockCommands.set('testcommand', {
            data: new SlashCommandBuilder().setName('testcommand').setDescription('testcommand'),
            fullDesc: {
                description: 'This is a test command.',
                options: [
                    { name: 'option1', description: 'Description for option 1' },
                    { name: 'option2', description: 'Description for option 2' },
                ],
            },
        });

        const mockClient = createMockClient({
            commands: mockCommands,
        }) as unknown as ExtendedClient;

        const interaction = {
            ...createMockInteraction({}),
            options: {
                getString: vi.fn().mockReturnValue('testcommand'),
            },
        } as unknown as ChatInputCommandInteraction;

        const result = await helpCommand.execute(interaction, mockClient);

        expect(result).toHaveProperty('embeds');
        expect(result.embeds[0].title).toBe('testcommand');
        expect(result.embeds[0].description).toBe('This is a test command.');
        expect(result.embeds[0].fields![0].value).toBe(
            'option1: Description for option 1\noption2: Description for option 2'
        );
    });

    it('should return a message for commands without full description', async () => {
        const mockCommands = new Map<string, any>();
        mockCommands.set('testcommand', {
            data: new SlashCommandBuilder().setName('testcommand').setDescription('testcommand'),
        });

        const mockClient = createMockClient({
            commands: mockCommands,
        }) as unknown as ExtendedClient;

        const interaction = {
            ...createMockInteraction({}),
            options: {
                getString: vi.fn().mockReturnValue('testcommand'),
            },
        } as unknown as ChatInputCommandInteraction;

        const result = await helpCommand.execute(interaction, mockClient);

        expect(result).toHaveProperty('embeds');
        expect(result.embeds[0].description).toBe('descriptive help not yet implemented for testcommand');
    });

    it('should handle commands with no options', async () => {
        const mockCommands = new Map<string, any>();
        mockCommands.set('simplecommand', {
            data: new SlashCommandBuilder().setName('simplecommand').setDescription('simplecommand'),
            fullDesc: {
                description: 'A simple command with no options.',
                options: [],
            },
        });

        const mockClient = createMockClient({
            commands: mockCommands,
        }) as unknown as ExtendedClient;

        const interaction = {
            ...createMockInteraction({}),
            options: {
                getString: vi.fn().mockReturnValue('simplecommand'),
            },
        } as unknown as ChatInputCommandInteraction;

        const result = await helpCommand.execute(interaction, mockClient);

        expect(result).toHaveProperty('embeds');
        expect(result.embeds[0].title).toBe('simplecommand');
        expect(result.embeds[0].description).toBe('A simple command with no options.');
        // Should not have an options field since there are no options
        expect(result.embeds[0].fields).toBeUndefined();
    });
});

describe('help for commands with subcommands', () => {
    const UNKNOWN = 'No command has that name. Run `/help` to list them all.';
    const panel = {
        data: new SlashCommandBuilder()
            .setName('panel')
            .setDescription('Manage servers')
            .addSubcommand((subcommand) =>
                subcommand
                    .setName('manage')
                    .setDescription('Control a server')
                    .addStringOption((option) => option.setName('server_name').setDescription('Which server'))
            )
            .addSubcommand((subcommand) => subcommand.setName('list').setDescription('List servers')),
        fullDesc: { description: 'All about servers', options: [] },
    };
    const ping = {
        data: new SlashCommandBuilder()
            .setName('ping')
            .setDescription('Pong')
            .addStringOption((option) => option.setName('manage').setDescription('Not a subcommand')),
    };
    const client = {
        commands: new Map<string, any>([
            ['panel', panel],
            ['ping', ping],
        ]),
    } as unknown as ExtendedClient;

    async function helpWith(command: string) {
        const interaction = { options: { getString: () => command } } as unknown as ChatInputCommandInteraction;
        return (await helpCommand.execute(interaction, client)).embeds[0];
    }

    it.each(['nonsense', 'panel nonsense', 'ping manage'])('says when there is no command called %s', async (name) => {
        expect((await helpWith(name)).description).toBe(UNKNOWN);
    });

    it.each(['panel manage', 'Panel Manage'])('describes the subcommand in "%s" and its options', async (name) => {
        const embed = await helpWith(name);

        expect(embed.title).toBe('panel manage');
        expect(embed.description).toBe('Control a server');
        expect(embed.fields![0].value).toBe('server_name: Which server');
    });

    async function suggestionsFor(typed: string, from = client) {
        const respond = vi.fn();
        const interaction = { client: from, options: { getFocused: () => typed }, respond };
        await helpCommand.autocomplete(interaction as unknown as AutocompleteInteraction);
        return respond.mock.calls[0][0];
    }

    it.each([
        ['', ['panel', 'panel manage', 'panel list', 'ping']],
        ['MANAGE', ['panel manage']],
        ['nonsense', []],
    ])('suggests commands and subcommands matching "%s"', async (typed, names) => {
        expect(await suggestionsFor(typed)).toEqual(names.map((name) => ({ name, value: name })));
    });

    it('suggests no more than the 25 names Discord allows', async () => {
        const names = Array.from({ length: 30 }, (_, index) => `command${index}`);
        const commands = new Map(
            names.map((name) => [name, { data: new SlashCommandBuilder().setName(name).setDescription(name) }])
        );

        expect(await suggestionsFor('', { commands } as unknown as ExtendedClient)).toHaveLength(25);
    });

    it('asks Discord for suggestions while the user types', () => {
        expect(helpCommand.data.toJSON().options![0]).toHaveProperty('autocomplete', true);
    });
});
