import type { Message, MessageReplyOptions } from 'discord.js';
import type { ExtendedClient } from '@pookiesoft/bongbot-core';
import { validateRequiredConfig } from './config/index.js';
import { buildUnknownError } from './helpers/errorBuilder.js';
import buildCommands from './commands/buildCommands.js';
import TikTok from './commands/naniko.js';
import { startWithFunctions } from '@pookiesoft/bongbot-core';

let tiktok_client: TikTok;
/** initialise shared bot code */
const bot: ExtendedClient = await startWithFunctions('PookieSoft', 'BongBot', buildCommands, ['setupCollector']);

/** needed as additional config not in -core */
validateRequiredConfig();
bot.on('clientReady', () => {
    tiktok_client = new TikTok(bot, bot.logger as any);
});

/** Core handles slash commands; Booru also needs tag autocomplete. */
bot.on('interactionCreate', async (interaction) => {
    if (!interaction.isAutocomplete()) return;
    try {
        await bot.commands.get(interaction.commandName)?.autocomplete?.(interaction);
    } catch (error) {
        bot.logger.error(error as Error);
    }
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, stop);

async function stop() {
    const logError = (error: Error) => bot.logger.error(error);
    // Removes the buttons from open server panels, which needs the connection
    await bot.commands.get('pterodactyl')!.close().catch(logError);
    await bot.destroy().catch(logError);
    await bot.commands.get('quote')!.close().catch(logError);
    try {
        bot.commands.get('chat')!.close();
    } catch (error) {
        logError(error as Error);
    }
    process.exit(0);
}

/** respond to messages */
bot.on('messageCreate', async (message: Message) => {
    if (message!.author!.bot || !message!.mentions?.users!.has(bot.user!.id)) return;
    let reply;
    try {
        reply = await message.reply({ content: 'BongBot is thinking...', allowedMentions: { repliedUser: false } });
        const mentionRegex = new RegExp(`<@!?${bot.user!.id}>`, 'g');
        const content = message.content.replace(mentionRegex, '').trim();
        let response;
        if (!content) response = await bot.commands!.get('quote')!.executeReply(message, bot);
        else response = await bot.commands!.get('chat')!.executeLegacy(message, bot);
        await reply.delete();
        await message.reply(response);
    } catch (error) {
        const errorResp = await buildUnknownError(error);
        if (reply) {
            await reply.delete();
        }
        await message.reply(errorResp as MessageReplyOptions);
    }
});
