import { vi, describe, test, expect, beforeEach } from 'vitest';
import { ChatCommand } from '@pookiesoft/bongbot-ai';
import { Collection, InteractionContextType } from 'discord.js';
import type { ExtendedClient } from '@pookiesoft/bongbot-core';

// Core imports SQLite, whose module initialization needs the real filesystem API.
const { Caller, LOGS_COMMAND } = await import('@pookiesoft/bongbot-core');
const commandCount = 33;
// Mock all command modules
vi.doMock('../../src/commands/arab.js', () => ({
    default: { data: { name: 'arab', toJSON: () => ({ name: 'arab' }) } },
}));
vi.doMock('../../src/commands/callirap.js', () => ({
    default: { data: { name: 'callirap', toJSON: () => ({ name: 'callirap' }) } },
}));
vi.doMock('../../src/commands/cherry.js', () => ({
    default: { data: { name: 'cherry', toJSON: () => ({ name: 'cherry' }) } },
}));
vi.doMock('../../src/commands/classic.js', () => ({
    default: { data: { name: 'classic', toJSON: () => ({ name: 'classic' }) } },
}));
vi.doMock('../../src/commands/club_kid.js', () => ({
    default: { data: { name: 'club_kid', toJSON: () => ({ name: 'club_kid' }) } },
}));
vi.doMock('../../src/commands/creeper.js', () => ({
    default: { data: { name: 'creeper', toJSON: () => ({ name: 'creeper' }) } },
}));
vi.doMock('../../src/commands/cringe.js', () => ({
    default: { data: { name: 'cringe', toJSON: () => ({ name: 'cringe' }) } },
}));
vi.doMock('../../src/commands/dance.js', () => ({
    default: { data: { name: 'dance', toJSON: () => ({ name: 'dance' }) } },
}));
vi.doMock('../../src/commands/die.js', () => ({
    default: { data: { name: 'die', toJSON: () => ({ name: 'die' }) } },
}));
vi.doMock('../../src/commands/funk.js', () => ({
    default: { data: { name: 'funk', toJSON: () => ({ name: 'funk' }) } },
}));
vi.doMock('../../src/commands/help.js', () => ({
    default: { data: { name: 'help', toJSON: () => ({ name: 'help' }) } },
}));
vi.doMock('../../src/commands/hentai.js', () => ({
    default: { data: { name: 'hentai', toJSON: () => ({ name: 'hentai' }) } },
}));
vi.doMock('../../src/commands/hoe.js', () => ({
    default: { data: { name: 'hoe', toJSON: () => ({ name: 'hoe' }) } },
}));
vi.doMock('../../src/commands/info.js', () => ({
    default: { data: { name: 'info', toJSON: () => ({ name: 'info' }) } },
}));
vi.doMock('../../src/commands/mirasi.js', () => ({
    default: { data: { name: 'mirasi', toJSON: () => ({ name: 'mirasi' }) } },
}));
vi.doMock('../../src/commands/no.js', () => ({
    default: { data: { name: 'no', toJSON: () => ({ name: 'no' }) } },
}));
vi.doMock('../../src/commands/ping.js', () => ({
    default: { data: { name: 'ping', toJSON: () => ({ name: 'ping' }) } },
}));
vi.doMock('../../src/commands/roll.js', () => ({
    default: { data: { name: 'roll', toJSON: () => ({ name: 'roll' }) } },
}));
vi.doMock('../../src/commands/seachicken.js', () => ({
    default: { data: { name: 'seachicken', toJSON: () => ({ name: 'seachicken' }) } },
}));
vi.doMock('../../src/commands/userinfo.js', () => ({
    default: { data: { name: 'userinfo', toJSON: () => ({ name: 'userinfo' }) } },
}));
vi.doMock('../../src/commands/vape.js', () => ({
    default: { data: { name: 'vape', toJSON: () => ({ name: 'vape' }) } },
}));
vi.doMock('../../src/commands/yes.js', () => ({
    default: { data: { name: 'yes', toJSON: () => ({ name: 'yes' }) } },
}));
vi.doMock('../../src/commands/you.js', () => ({
    default: { data: { name: 'you', toJSON: () => ({ name: 'you' }) } },
}));

// Mock bongbot-ptero package
vi.doMock('@pookiesoft/bongbot-ptero', () => ({
    pterodactyl: { data: { name: 'pterodactyl', toJSON: () => ({ name: 'pterodactyl' }) } },
}));

// Mock bongbot-quote package
const quotedb = { data: { name: 'quote', toJSON: () => ({ name: 'quote' }) } };
vi.doMock('@pookiesoft/bongbot-quote', () => ({ quotedb }));

// Mock bongbot-tiktok package, which opens a database and starts a timer
const liveCommands = ['register', 'unregister', 'streamers'].map((name) => ({
    data: { name, toJSON: () => ({ name }) },
}));
const startLiveNotifications = vi.fn(() => liveCommands);
vi.doMock('@pookiesoft/bongbot-tiktok', () => ({ startLiveNotifications }));

// Import after mocks are set up
const { default: buildCommands } = await import('../../src/commands/buildCommands.js');

describe('buildCommands', () => {
    let mockClient: ExtendedClient;

    beforeEach(() => {
        process.env.IMAGE_PROVIDER = 'safebooru';
        mockClient = {
            commands: new Collection(),
        } as unknown as ExtendedClient;
    });

    test('should create a commands collection on the client', () => {
        buildCommands(mockClient);

        expect(mockClient.commands).toBeInstanceOf(Collection);
    });

    test('should add all commands to the client commands collection', () => {
        buildCommands(mockClient);

        // Should have commandCount commands based on the commandsArray
        expect(mockClient.commands?.size).toBe(commandCount);
    });

    test('should set commands with correct names as keys', () => {
        buildCommands(mockClient);

        // Test a few command names
        expect(mockClient.commands?.has('fox')).toBe(true);
        expect(mockClient.commands?.has('clown')).toBe(true);
        expect(mockClient.commands?.has('booru')).toBe(true);
        expect(mockClient.commands?.has('ping')).toBe(true);
        expect(mockClient.commands?.has('help')).toBe(true);
        expect(mockClient.commands?.has('arab')).toBe(true);
        expect(mockClient.commands?.has('chat')).toBe(true);
    });

    test('should return an array of command data in JSON format', () => {
        const result = buildCommands(mockClient);

        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBe(commandCount);
    });

    test('should return commands with name property', () => {
        const result = buildCommands(mockClient);

        // Check that each command has a name
        result.forEach((cmd) => {
            expect(cmd).toHaveProperty('name');
            expect(typeof cmd.name).toBe('string');
        });
    });

    test('should store command objects in the collection', () => {
        buildCommands(mockClient);

        const pingCommand = mockClient.commands?.get('ping');
        expect(pingCommand).toBeDefined();
        expect(pingCommand).toHaveProperty('data');
        expect(pingCommand.data).toHaveProperty('name');
        expect(pingCommand.data.name).toBe('ping');
    });

    test(`should handle all ${commandCount} commands without errors`, () => {
        expect(() => buildCommands(mockClient)).not.toThrow();

        const result = buildCommands(mockClient);
        expect(result.length).toBe(commandCount);
    });
});

test('registers the chat command from BongBot-AI, for servers only', () => {
    const client = { commands: new Collection() } as unknown as ExtendedClient;
    const chat = buildCommands(client).find((command) => command.name === 'chat');
    expect(chat.contexts).toEqual([InteractionContextType.Guild]);
    expect(client.commands.get('chat')).toBeInstanceOf(ChatCommand);
});

test('registers the quote command from BongBot-Quote', () => {
    const client = { commands: new Collection() } as unknown as ExtendedClient;
    buildCommands(client);
    expect(client.commands.get('quote')).toBe(quotedb);
});

test("starts the live notifications with the bot's own logger, and registers their commands", () => {
    startLiveNotifications.mockClear();
    const client = { commands: new Collection(), logger: {} } as unknown as ExtendedClient;
    buildCommands(client);
    expect(startLiveNotifications).toHaveBeenCalledExactlyOnceWith(client, { logger: client.logger });
    expect(client.commands.get('register')).toBe(liveCommands[0]);
});

test('registers the logs command from BongBot-Core, hidden from members by default', () => {
    const client = { commands: new Collection() } as unknown as ExtendedClient;
    const logs = buildCommands(client).find((command) => command.name === 'logs');
    expect(logs?.default_member_permissions).toBe('0');
    expect(client.commands.get('logs')).toBe(LOGS_COMMAND);
});

test('registers the real Booru search schema with autocomplete', () => {
    const client = { commands: new Collection() } as unknown as ExtendedClient;
    const commands = buildCommands(client);
    const search = commands.find((command) => command.name === 'booru').options[0];
    expect(search.name).toBe('search');
    expect(search.options).toHaveLength(5);
    expect(search.options.every((option: any) => option.autocomplete)).toBe(true);
    expect(search.options[0].required).toBe(true);
    expect(new Set(commands.map((command) => command.name)).size).toBe(commandCount);
});

test.each([
    ['fox', 'shirakami_fubuki'],
    ['clown', 'omaru_polka'],
])('%s searches through the configured Booru provider', async (name, tag) => {
    process.env.IMAGE_PROVIDER = 'safebooru';
    process.env.ALLOW_AI_IMAGES = 'false';
    const get = vi.spyOn(Caller.prototype, 'get').mockResolvedValue([]);
    try {
        const client = { commands: new Collection() } as unknown as ExtendedClient;
        buildCommands(client);
        const response = await client.commands.get(name)!.execute({} as any, client);
        expect(response).toMatchObject({ content: 'No images found for those tags.' });
        expect(get).toHaveBeenCalledWith('https://safebooru.org', '/index.php', expect.any(String));
        const query = new URLSearchParams(get.mock.calls[0][2] as string);
        expect(query.get('tags')).toBe(`${tag} -ai-generated`);
    } finally {
        get.mockRestore();
    }
});

test('rejects invalid provider configuration before starting anything or registering commands', () => {
    startLiveNotifications.mockClear();
    process.env.IMAGE_PROVIDER = 'invalid';
    const client = { commands: new Collection() } as unknown as ExtendedClient;
    try {
        expect(() => buildCommands(client)).toThrow('IMAGE_PROVIDER must be safebooru or gelbooru.');
        expect(client.commands.size).toBe(0);
        expect(startLiveNotifications).not.toHaveBeenCalled();
    } finally {
        delete process.env.IMAGE_PROVIDER;
    }
});

test('downloads an image through Core binary HTTP and returns a Discord attachment', async () => {
    process.env.IMAGE_PROVIDER = 'safebooru';
    const bytes = Buffer.from('image bytes');
    const url = 'https://safebooru.org/images/example.png';
    const get = vi
        .spyOn(Caller.prototype, 'get')
        .mockResolvedValueOnce([{ id: 1, rating: 'general', file_url: url }])
        .mockResolvedValueOnce({ data: bytes, contentType: 'image/png' });
    try {
        const client = { commands: new Collection() } as unknown as ExtendedClient;
        buildCommands(client);
        const response = (await client.commands.get('fox')!.execute({} as any, client)) as any;
        expect(get).toHaveBeenLastCalledWith(
            url,
            null,
            null,
            expect.objectContaining({ Referer: 'https://safebooru.org/' }),
            'binary'
        );
        expect(response.files[0].attachment).toEqual(bytes);
        expect(response.files[0].name).toBe('safebooru-image.png');
    } finally {
        get.mockRestore();
    }
});
