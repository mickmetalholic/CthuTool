import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const name = 'cthu-ai-toolkit';
export const inject = ['skills'];

const catalog = JSON.parse(await readFile(new URL('./catalog.json', import.meta.url), 'utf8'));
const candidates = catalog.map(({ name: skillName, description, modelInvocable }) => {
  const folder = new URL(`./skills/${skillName}/`, import.meta.url);
  return {
    name: skillName,
    description,
    provider: name,
    source: 'bundled',
    rank: 600,
    invocation: { modelInvocable: modelInvocable === true, userInvocable: true },
    resourceBase: { kind: 'directory', path: fileURLToPath(folder) },
    locator: new URL('SKILL.md', folder),
  };
});

export function apply(ctx) {
  ctx.skills.registerProvider(() => ({
    name,
    list: async () => candidates,
    get: async (candidate) => ({
      ...candidate,
      content: await readFile(candidate.locator, 'utf8'),
    }),
  }));
}
