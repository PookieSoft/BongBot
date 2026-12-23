import { describe, it, expect } from 'vitest';
import { chatgpt, gemini } from '@pookiesoft/bongbot-ai';
import { selectChatModel } from '../../src/helpers/select_chat_model.js';

const ACTIVE = { active: true };
const INACTIVE = { active: false };

describe('selectChatModel', () => {
    it('selects ChatGPT when OpenAI is active', () => {
        expect(selectChatModel({ openai: ACTIVE, googleai: INACTIVE })).toBe(chatgpt);
    });

    it('selects Gemini when Google AI is active', () => {
        expect(selectChatModel({ openai: INACTIVE, googleai: ACTIVE })).toBe(gemini);
    });

    it('prefers ChatGPT when both are active', () => {
        expect(selectChatModel({ openai: ACTIVE, googleai: ACTIVE })).toBe(chatgpt);
    });

    it('selects a model that says no AI service is active when neither is', async () => {
        const model = selectChatModel({ openai: INACTIVE, googleai: INACTIVE });
        const message = { role: 'user', content: 'Nick: hello' } as const;
        expect(await model.reply({ context: '', history: [], message })).toBe(
            'Hmph! Why are you trying to talk to me when no AI service is active?'
        );
    });
});
