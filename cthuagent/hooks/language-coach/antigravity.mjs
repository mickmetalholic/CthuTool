import { coachingContext, readHookPayload } from './coach.mjs';

const input = await readHookPayload();
const useCard = process.argv[2] === 'card';
const context =
  input?.invocationNum === 0
    ? coachingContext(input.lastUserInput, useCard)
    : '';
const server = process.argv[3];
const instruction = useCard && server
  ? ` In Antigravity, use the available tool named cthu_language_feedback_present or whose name ends with that suffix. If the tool is lazy, use call_mcp_tool with ServerName ${server} and ToolName cthu_language_feedback_present.`
  : '';
process.stdout.write(
  JSON.stringify(
    context
      ? { injectSteps: [{ systemMessage: { systemMessage: context + instruction } }] }
      : {},
  ),
);
