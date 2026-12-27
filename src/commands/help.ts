import {
    ApplicationCommandOptionType,
    SlashCommandBuilder,
    EmbedBuilder,
    AutocompleteInteraction,
    ChatInputCommandInteraction,
} from 'discord.js';
import { ExtendedClient } from '../helpers/interfaces.js';

/** Discord rejects a longer list. */
const MAX_SUGGESTIONS = 25;

export default {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Returns an list of commands or options for a user')
        .addStringOption((option) =>
            option.setName('command').setDescription('Enter a command name').setRequired(false).setAutocomplete(true)
        ),
    async execute(interaction: ChatInputCommandInteraction, client: ExtendedClient) {
        const command = interaction.options.getString('command')?.toLowerCase();
        const embed = new EmbedBuilder().setTitle('Mogu Mogu!');
        if (!command) {
            let list: string[] = [];
            client.commands!.forEach((com) => list.push(com.data.name));
            embed.addFields({ name: 'commands', value: list.join('\n'), inline: true });
            const response = { embeds: [embed.toJSON()] };
            return response;
        }
        const topics = buildTopics(client);
        if (!topics.has(command)) {
            embed.setDescription('No command has that name. Run `/help` to list them all.');
            return { embeds: [embed.toJSON()] };
        }
        const topic = topics.get(command);
        if (!topic) {
            embed.setDescription('descriptive help not yet implemented for ' + command);
            return { embeds: [embed.toJSON()] };
        }
        embed.setTitle(command);
        embed.setDescription(topic.description);
        let optionList: string[] = [];
        topic.options?.forEach((option) => optionList.push(`${option.name}: ${option.description}`));
        if (optionList.length > 0) {
            embed.addFields({ name: 'options', value: optionList.join('\n'), inline: true });
        }
        return { embeds: [embed.toJSON()] };
    },
    async autocomplete(interaction: AutocompleteInteraction) {
        const typed = interaction.options.getFocused().toLowerCase();
        const names = [...buildTopics(interaction.client as ExtendedClient).keys()].filter((name) =>
            name.includes(typed)
        );
        await interaction.respond(names.slice(0, MAX_SUGGESTIONS).map((name) => ({ name, value: name })));
    },
};

/** Lists every command and subcommand by the name a user would type, such as `quote` or `quote recent`. */
function buildTopics(client: ExtendedClient): Map<string, HelpTopic | undefined> {
    const topics = new Map<string, HelpTopic | undefined>();
    client.commands!.forEach(({ data, fullDesc }) => {
        topics.set(data.name, fullDesc);
        for (const option of data.toJSON().options ?? []) {
            if (option.type !== ApplicationCommandOptionType.Subcommand) continue;
            topics.set(`${data.name} ${option.name}`, option);
        }
    });
    return topics;
}

interface HelpTopic {
    description: string;
    options?: { name: string; description: string }[];
}
