import { vi, describe, it, expect, beforeAll } from 'vitest';

const mockExecuteReply = vi.fn<any>(() => Promise.resolve({ content: 'pong reply!' }));
const mockExecuteLegacy = vi.fn<any>(() => Promise.resolve({ content: 'pong legacy!' }));

const countSignalHandlers = () => ['SIGINT', 'SIGTERM'].map((signal) => process.listenerCount(signal));
const handlersBefore = countSignalHandlers();

vi.doMock('@pookiesoft/bongbot-core', () => {
    return {
        startWithFunctions: vi.fn(async function () {
            return {
                user: { id: 'bot123' },
                on: vi.fn(),
                logger: { info: vi.fn(), error: vi.fn() },
                commands: new Map([
                    ['quote', { executeReply: mockExecuteReply }],
                    ['chat', { executeLegacy: mockExecuteLegacy }],
                ]),
            };
        }),
    };
});

vi.doMock('discord.js', () => ({
    Collection: Map,
}));

vi.doMock('../src/config/index.js', () => ({
    validateRequiredConfig: vi.fn(),
}));

vi.doMock('../src/helpers/errorBuilder.js', () => ({
    buildUnknownError: vi.fn(function (err: any) {
        return { content: `Error: ${err.message}` };
    }),
}));

vi.doMock('../src/commands/buildCommands.js', () => ({
    default: vi.fn(),
}));

vi.doMock('../src/commands/naniko.js', () => ({
    default: vi.fn().mockImplementation(function () {
        return {};
    }),
}));

describe('BongBot index.ts', () => {
    let bongCore: any;
    let mockBot: any;

    beforeAll(async () => {
        bongCore = await import('@pookiesoft/bongbot-core');
        await import('../src/index.js');
        mockBot = await (bongCore.startWithFunctions as any).mock.results[0].value;
    });

    it('initializes the bot with core package', () => {
        expect(bongCore.startWithFunctions).toHaveBeenCalledWith('PookieSoft', 'BongBot', expect.any(Function), [
            'setupCollector',
        ]);
    });

    it('leaves the stop signals to bongbot-core', () => {
        expect(countSignalHandlers()).toEqual(handlersBefore);
    });

    describe('messageCreate handler', () => {
        let messageHandler: Function;

        beforeAll(() => {
            messageHandler = mockBot.on.mock.calls.find((c: any[]) => c[0] === 'messageCreate')[1];
        });

        it('ignores messages from other bots', async () => {
            const message = { author: { bot: true } };
            await messageHandler(message);
            expect(mockExecuteReply).not.toHaveBeenCalled();
        });

        it('ignores messages that do not mention the bot', async () => {
            const message = {
                author: { bot: false },
                mentions: { users: { has: () => false } },
            };
            await messageHandler(message);
            expect(mockExecuteReply).not.toHaveBeenCalled();
        });

        it('executes "quote" when content is empty (just a mention)', async () => {
            const replyMsg = { delete: vi.fn() };
            const message = {
                author: { bot: false },
                mentions: { users: { has: () => true } },
                content: '<@bot123>',
                reply: vi.fn<({}) => Promise<{ delete: Function }>>().mockResolvedValue(replyMsg),
            };

            await messageHandler(message);

            expect(mockExecuteReply).toHaveBeenCalled();
            expect(replyMsg.delete).toHaveBeenCalled();
            expect(message.reply).toHaveBeenCalledWith({ content: 'pong reply!' });
        });

        it('executes "chat" when mention contains text', async () => {
            const replyMsg = { delete: vi.fn() };
            const message = {
                author: { bot: false },
                mentions: { users: { has: () => true } },
                content: '<@bot123> how are you?',
                reply: vi.fn<({}) => Promise<{ delete: Function }>>().mockResolvedValue(replyMsg),
            };

            await messageHandler(message);

            expect(mockExecuteLegacy).toHaveBeenCalled();
            expect(message.reply).toHaveBeenCalledWith({ content: 'pong legacy!' });
        });

        it('handles errors via errorBuilder', async () => {
            const ERROR_BUILDER = await import('../src/helpers/errorBuilder.js');
            mockExecuteLegacy.mockRejectedValueOnce(new Error('AI Failed'));

            const replyMsg = { delete: vi.fn() };
            const message = {
                author: { bot: false },
                mentions: { users: { has: () => true } },
                content: '<@bot123> break it',
                reply: vi.fn<() => Promise<{ delete: Function }>>().mockResolvedValue(replyMsg),
            };

            await messageHandler(message);

            expect(ERROR_BUILDER.buildUnknownError).toHaveBeenCalled();
            expect(replyMsg.delete).toHaveBeenCalled();
        });

        it('handles errors when initial reply fails (branch coverage for line 34)', async () => {
            const ERROR_BUILDER = await import('../src/helpers/errorBuilder.js');

            const message = {
                author: { bot: false },
                mentions: { users: { has: () => true } },
                content: '<@bot123> trigger error',
                reply: vi.fn<() => Promise<void>>().mockRejectedValueOnce(new Error('Discord API Down')),
            };

            await messageHandler(message);

            expect(ERROR_BUILDER.buildUnknownError).toHaveBeenCalled();
            expect(message.reply).toHaveBeenCalledTimes(2);
        });
    });

    it('initializes TikTok client on clientReady', async () => {
        const TikTok = (await import('../src/commands/naniko.js')).default;
        const readyHandler = mockBot.on.mock.calls.find((c: any[]) => c[0] === 'clientReady')[1];

        readyHandler();
        expect(TikTok).toHaveBeenCalled();
    });
});

describe('Booru autocomplete routing', () => {
    async function setup() {
        const core = await import('@pookiesoft/bongbot-core');
        const bot = await (core.startWithFunctions as any).mock.results[0].value;
        const handler = bot.on.mock.calls.find((call: any[]) => call[0] === 'interactionCreate')[1];
        return { bot, handler };
    }

    it('routes autocomplete to the registered command', async () => {
        const { bot, handler } = await setup();
        const autocomplete = vi.fn<any>().mockResolvedValue(undefined);
        bot.commands.set('booru', { autocomplete });
        const interaction = { isAutocomplete: () => true, commandName: 'booru' };
        await handler(interaction);
        expect(autocomplete).toHaveBeenCalledWith(interaction);
        await handler({ isAutocomplete: () => false, commandName: 'booru' });
        expect(autocomplete).toHaveBeenCalledTimes(1);
    });

    it('ignores commands without autocomplete', async () => {
        const { handler } = await setup();
        await expect(handler({ isAutocomplete: () => true, commandName: 'missing' })).resolves.toBeUndefined();
        await expect(handler({ isAutocomplete: () => true, commandName: 'chat' })).resolves.toBeUndefined();
    });

    it('logs autocomplete failures', async () => {
        const { bot, handler } = await setup();
        const error = new Error('Provider failed');
        bot.commands.set('booru', { autocomplete: vi.fn<any>().mockRejectedValue(error) });
        await handler({ isAutocomplete: () => true, commandName: 'booru' });
        expect(bot.logger.error).toHaveBeenCalledWith(error);
    });
});
