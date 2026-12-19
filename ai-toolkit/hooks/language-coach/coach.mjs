const cjkRun =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu;
const englishSentenceWord =
  /^(?:i|you|he|she|it|we|they|me|my|your|our|the|this|that|these|those|am|is|are|was|were|can|could|would|should|do|does|did|have|has|had|please|what|why|when|where|how|because)$/i;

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

function extractUserIntent(prompt) {
  const trimmed = prompt.trim();
  if (trimmed === '') {
    return '';
  }

  const segments = trimmed
    .split(/(?<=[.!?。！？])\s+|\n{2,}/u)
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (segments.length < 2) {
    return trimmed;
  }

  const tail = segments.at(-1);
  const body = segments.slice(0, -1).join(' ');
  if (
    tail.length > 0 &&
    tail.length <= 120 &&
    body.length >= 80 &&
    body.length >= tail.length * 3
  ) {
    return tail;
  }

  return trimmed;
}

function isCodeLikeToken(token) {
  return (
    token.includes('_') ||
    /\d/.test(token) ||
    /[a-z][A-Z]/.test(token) ||
    /^[A-Z0-9]{2,}$/.test(token)
  );
}

function isEnglishProsePrompt(prompt) {
  const intent = extractUserIntent(cleanPrompt(prompt));
  if (intent === '') {
    return false;
  }

  const englishWords = intent.match(/\b[A-Za-z][A-Za-z'-]*\b/g) ?? [];
  if (englishWords.length < 3) {
    return false;
  }

  if (englishWords.every(isCodeLikeToken)) {
    return false;
  }

  const cjkSpans = intent.match(cjkRun);
  if (!cjkSpans) return true;

  // Long product names and identifiers do not make Chinese text English prose.
  // Mixed prose qualifies when the CJK text fits into short placeholders.
  const proseWords = englishWords.filter((word) => !isCodeLikeToken(word));
  const cjkLengths = cjkSpans.map((span) => [...span].length);
  const cjkCharacters = cjkLengths.reduce((total, length) => total + length, 0);
  return (
    proseWords.length >= Math.max(4, cjkCharacters) &&
    cjkLengths.every((length) => length <= 4) &&
    proseWords.some((word) => englishSentenceWord.test(word))
  );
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
  if (typeof prompt !== 'string' || !isEnglishProsePrompt(prompt)) return '';
  return `Cthu AI Toolkit English coach. Apply these instructions only to the user message immediately preceding this hook. Skip it if feedback for that message was already presented or a later user message has arrived.

Review the user's English before working on their request. Check grammar, naturalness, tone, and idiomatic usage. Suggest fluent wording that preserves intent. Rewrite unnatural phrasing freely, explain meaningful changes, and distinguish corrections from optional style suggestions. Keep already natural prose unchanged when there is no concrete suggestion. Leave code, commands, logs, file paths, identifiers, quoted text, and names alone unless the user asks. Keep feedback out of progress updates and fully answer the user's actual request.

${useCard ? cardFeedback : markdownFeedback}`;
}
