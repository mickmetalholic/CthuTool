import { coachingContext, readHookPayload } from './coach.mjs';

const input = await readHookPayload();
const context = input?.extra?.parent_session_id
  ? ''
  : coachingContext(input?.extra?.user_message);
process.stdout.write(JSON.stringify(context ? { context } : {}));
