// One JSON object on stdin. Outputs a local decision only. No Notion access.
import { pathToFileURL } from 'node:url';

function uniqueIds(values) {
  if (!Array.isArray(values) ||
      values.some(value => typeof value !== 'string' || !value.trim())) {
    throw new Error('Expected an array of non-empty identifiers');
  }
  return [...new Set(values)];
}

const block = reason => ({ action: 'block', reason });

function classifyKnowledge({ manual, show, publication }) {
  if (manual !== null || typeof show !== 'boolean' ||
      typeof publication !== 'boolean' || show === publication)
    return block('classification');
  return show
    ? { action: 'classify', type: 'Podcast', icon: 'radio' }
    : { action: 'classify', type: 'Magazine Article', icon: 'news' };
}

// Run on the destination library for every new page, including selected relations.
function checkTemplate(input) {
  const { library, templates, template_id: selected } = input;
  if (typeof library !== 'string' || !library.trim() ||
      input.templatesComplete !== true || !Array.isArray(templates) ||
      Object.hasOwn(input, 'content')) return block('template');

  const seen = new Set();
  for (const row of templates) {
    if (typeof row?.id !== 'string' || !row.id || row.id !== row.id.trim() ||
        seen.has(row.id) || typeof row.match !== 'boolean') return block('template');
    seen.add(row.id);
  }
  const matching = templates.filter(row => row.match);
  if (matching.length) {
    if (matching.length !== 1 || selected !== matching[0].id || input.canApply !== true)
      return block('template');
    return { action: 'create', template_id: selected };
  }

  if (Object.hasOwn(input, 'template_id')) return block('template');
  if (library === 'belongings' || (library === 'apps' && !templates.length))
    return { action: 'create', exception: library };
  if (library === 'knowledge' && templates.length && templates.every(row => row.ordinary === true)) {
    const classification = classifyKnowledge(input);
    if (classification.action === 'block') return classification;
    return { action: 'create', exception: classification.type };
  }
  return block('template');
}

export function checkOperation(input) {
  switch (input.kind) {
    case 'create': {
      const matches = uniqueIds(input.matches);
      if (input.ambiguous !== false || matches.length > 1) return block('identity');
      if (matches.length === 1) return { action: 'reuse', id: matches[0] };
      if (input.complete !== true || !['query', 'views'].includes(input.source))
        return block('coverage');
      return checkTemplate(input);
    }
    case 'selection': {
      const { count, submitted, choice } = input;
      if (!Number.isSafeInteger(count) || count < 1) return block('candidates');
      if (submitted !== true) return block('pending');
      if (choice === 'none') return { action: 'skip' };
      if (choice === 'all') return { action: 'select', choice };
      if (!Array.isArray(choice) || !choice.length ||
          choice.some(n => !Number.isSafeInteger(n) || n < 1 || n > count))
        return block('clarify');
      return { action: 'select', choice: [...new Set(choice)] };
    }
    case 'membership': {
      if (input.complete !== true) return block('coverage');
      const before = uniqueIds(input.before);
      const current = uniqueIds(input.current);
      const requested = uniqueIds(input.requested);
      if (before.length !== current.length || before.some(id => !current.includes(id)))
        return block('stale');
      let values;
      if (input.mode === 'add') values = [...new Set([...current, ...requested])];
      else if (input.mode === 'remove') values = current.filter(id => !requested.includes(id));
      else if (input.mode === 'replace' && input.explicit === true) values = requested;
      else return block('intent');
      if (values.length === current.length && current.every(id => values.includes(id)))
        return { action: 'unchanged' };
      return { action: 'update', values };
    }
    case 'remove': {
      if (input.complete !== true) return block('coverage');
      const impact = uniqueIds(input.dependents);
      if (impact.length && input.confirmed !== true) return block('dependencies');
      return { action: 'trash', affected: impact.length };
    }
    case 'knowledge':
      return classifyKnowledge(input);
    default:
      return block('unknown operation');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    let raw = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) raw += chunk;
    const decision = checkOperation(JSON.parse(raw));
    console.log(JSON.stringify(decision));
    if (decision.action === 'block') process.exitCode = 1;
  } catch {
    console.log(JSON.stringify({ action: 'block', reason: 'invalid input' }));
    process.exitCode = 1;
  }
}
