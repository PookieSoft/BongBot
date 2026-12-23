import { chatgpt, gemini } from '@pookiesoft/bongbot-ai';
import type { AiModel } from '@pookiesoft/bongbot-ai';

const NO_MODEL: AiModel = {
    name: 'no AI service',
    reply: async () => 'Hmph! Why are you trying to talk to me when no AI service is active?',
};

/** the model that /chat uses, from OPENAI_ACTIVE and GOOGLEAI_ACTIVE */
export function selectChatModel({ openai, googleai }: Providers): AiModel {
    if (openai.active) return chatgpt;
    if (googleai.active) return gemini;
    return NO_MODEL;
}

interface Providers {
    openai: { active: boolean };
    googleai: { active: boolean };
}
