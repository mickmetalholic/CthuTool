import { createUserMessage } from '@deepseek-ai/dsh-llm';
import { coachingContext } from './coach.mjs';

export const name = 'cthu-toolkit-language-coach';

export function apply(ctx, { card = false } = {}) {
  ctx.on('agent/pre-step', async ({ agent, messages, step }, next) => {
    const decision = await next();
    if (
      decision.kind !== 'enter' ||
      step !== 1 ||
      agent.session.header.origin === 'subagent'
    ) {
      return decision;
    }

    const message = decision.messages.findLast(
      (candidate) =>
        candidate.source.kind === 'user' && messages.includes(candidate),
    );
    const prompt = message?.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n');
    const context = coachingContext(prompt, card);
    if (!context) return decision;

    return {
      ...decision,
      messages: [
        ...decision.messages,
        createUserMessage({
          content: [{ type: 'text', text: context }],
          source: { kind: name, form: 'instructions' },
        }),
      ],
    };
  });
}
