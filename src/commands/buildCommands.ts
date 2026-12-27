import { ExtendedClient } from '@pookiesoft/bongbot-core';
import arab from './arab.js';
import callirap from './callirap.js';
import cherry from './cherry.js';
import classic from './classic.js';
import club_kid from './club_kid.js';
import creeper from './creeper.js';
import cringe from './cringe.js';
import dance from './dance.js';
import die from './die.js';
import funk from './funk.js';
import help from './help.js';
import hentai from './hentai.js';
import hoe from './hoe.js';
import info from './info.js';
import mirasi from './mirasi.js';
import no from './no.js';
import ping from './ping.js';
import roll from './roll.js';
import seachicken from './seachicken.js';
import userinfo from './userinfo.js';
import vape from './vape.js';
import yes from './yes.js';
import you from './you.js';
import { chatbot } from '@pookiesoft/bongbot-ai';
import { pterodactyl } from '@pookiesoft/bongbot-ptero';
import { createLazyQuoteCommand, createQuoteModule } from '@pookiesoft/bongbot-quote';
import type { QuoteModule } from '@pookiesoft/bongbot-quote';
import { Caller, commandBuilder, LOGS_COMMAND } from '@pookiesoft/bongbot-core';
import {
    buildCommands as buildBooruCommands,
    createProvider,
    HttpImageDownloader,
    RetryingCaller,
} from '@pookiesoft/bongbot-booru';
import { apis } from '../config/index.js';
import { selectChatModel } from '../helpers/select_chat_model.js';

const commandsArray = [
    arab,
    callirap,
    cherry,
    classic,
    club_kid,
    creeper,
    cringe,
    dance,
    die,
    funk,
    help,
    hentai,
    hoe,
    info,
    mirasi,
    no,
    ping,
    roll,
    seachicken,
    userinfo,
    vape,
    yes,
    you,
    pterodactyl,
    buildQuoteCommand(),
    LOGS_COMMAND,
];

export default function buildCommands(client: ExtendedClient) {
    const caller = new RetryingCaller(new Caller());
    const provider = createProvider(caller);
    const downloader = new HttpImageDownloader(caller);
    const chat = chatbot.getData(selectChatModel(apis));
    return [...commandBuilder(client, [...commandsArray, chat]), ...buildBooruCommands(client, provider, downloader)];
}

/** Opens the quote storage on first use. Unlike Quote's own `quotedb`, it can be closed. */
function buildQuoteCommand() {
    let quotes: QuoteModule | undefined;
    const command = createLazyQuoteCommand({}, async (options) => (quotes = await createQuoteModule(options)));
    return { ...command, close: async () => quotes?.close() };
}
