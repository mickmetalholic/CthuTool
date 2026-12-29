import { coachingContext, readHookPayload } from './coach.mjs';

const input = await readHookPayload();
const prompt = input?.user_prompt ?? input?.prompt ?? input?.message;
const isFormReply =
  typeof prompt === 'string' &&
  prompt.trimStart().startsWith('<send_user_message_question_reply>');
const additionalContext = isFormReply
  ? ''
  : coachingContext(prompt, process.argv[2] === 'card');
process.stdout.write(
  JSON.stringify(
    additionalContext
      ? {
          hookSpecificOutput: {
            hookEventName: 'UserPromptSubmit',
            additionalContext,
          },
        }
      : {},
  ),
);
