import { coachingContext, readHookPayload } from './coach.mjs';

const input = await readHookPayload();
const additionalContext = coachingContext(input?.prompt);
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
