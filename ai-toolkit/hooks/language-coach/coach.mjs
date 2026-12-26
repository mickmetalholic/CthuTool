function cleanPrompt(prompt) {
  return prompt
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]+`/g, ' ')
    .replace(/“[^”\n]*”|「[^」\n]*」|『[^』\n]*』|"[^"\n]*"/g, ' ')
    .replace(/\[[^\]\n]*\]\(https?:\/\/[^)\s]+\)/gi, ' ')
    .replace(/https?:\/\/[!-~]+/gi, ' ')
    .split(/\r?\n/)
    .filter((line) => !/^\s*[!/>]/.test(line))
    .join('\n')
    .trim();
}

// Match the user's request, not English prose in the task, quoted examples or logs.
function requestedEnglishFeedback(prompt) {
  const text = cleanPrompt(prompt);
  const englishRequest = /^(?:(?:can|could|would) you\s+)?(?:please\s+)?(?:correct|review|proofread|fix|polish|improve|check)\s+(?:my|this|the following)\s+(?:written\s+)?(?:english(?:\s+(?:grammar|writing|sentence|text|phrasing|wording))?|grammar|wording)(?=\s*(?:$|[?!.:,：]|and\b|before\b|for me\b))/i;
  const feedbackRequest = /^(?:please\s+)?(?:(?:give me|provide)\s+feedback on my english\b|english feedback\s*[:：])/i;
  const chineseRequest = /^(?:请|麻烦|能否|可以|帮我|帮忙|先|给我|能不能){0,4}(?:英语纠错|英文纠错|(?:检查|纠正|修改|改正|润色|批改|改|点评|看看)(?:一下|下)?(?:我的?|这段|这句|下面的?|以下的?)?(?:英文|英语)(?:的?(?:表达|语法|句子|写作|措辞))?|(?:我的?|这段|这句)?(?:英文|英语)(?:表达|语法)?(?:对吗|自然吗|有问题吗))(?=$|[\s:：，。！？、,.!?]|并|然后|吗)/u;
  return text.split(/(?<=[.!?。！？])\s+|\n+/u).some((part) => {
    const intent = part.trim();
    return englishRequest.test(intent) || feedbackRequest.test(intent) || chineseRequest.test(intent);
  });
}

export async function readHookPayload() {
  try {
    let raw = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) raw += chunk;
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

const markdownFeedback = `At the beginning of the final answer, put an English feedback section followed by the actual reply:

## English feedback

> **Suggested wording:** <suggested wording>
>
> **Notes:** <brief explanations of meaningful edits>

If the wording is unchanged and there are no notes, use "Your message is grammatically correct and sounds natural." under the heading. If wording is unchanged and there are optional notes, use "No changes needed" in place of "Suggested wording". Omit Notes when there are none.`;

const cardFeedback = `Use cthu_language_feedback_present for the styled card when available. Call it once before task-related tool calls and continue with the main answer without repeating the feedback. Pass version 1, variant "compact", the user's English prose as original, the best rewrite as bestVersion, and an ordered notes array. Each note has a concise message and one category from grammar, naturalness, tone, idiom, clarity, or other. For natural prose without a concrete suggestion, return the original unchanged and use an empty notes array.

If the card tool is unavailable or fails, use the following Markdown approach and continue the task.

${markdownFeedback}`;

export function coachingContext(prompt, useCard = false) {
  if (typeof prompt !== 'string' || !requestedEnglishFeedback(prompt)) return '';
  return `Cthu AI Toolkit English coach. Apply these instructions only to the user message immediately preceding this hook. Skip it if feedback for that message was already presented or a later user message has arrived.

Review only the English the user explicitly asked you to correct, then continue with the rest of the request. Check grammar, naturalness, tone, and idiomatic usage. Suggest fluent wording that preserves intent. Rewrite unnatural phrasing freely, explain meaningful changes, and distinguish corrections from optional style suggestions. Keep already natural prose unchanged when there is no concrete suggestion. Leave code, commands, logs, file paths, identifiers, quoted text, and names alone unless the user asks. Keep feedback out of progress updates and fully answer the user's actual request.

${useCard ? cardFeedback : markdownFeedback}`;
}
