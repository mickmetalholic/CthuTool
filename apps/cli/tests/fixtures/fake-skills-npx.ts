import { chmod, mkdir, writeFile } from 'node:fs/promises';
import { delimiter, join } from 'node:path';

/**
 * Run CLI integration tests without fetching the pinned skills CLI from npm.
 * The tests below only need an empty installed-skills listing.
 */
export async function createFakeSkillsNpxEnv(
  root: string,
): Promise<NodeJS.ProcessEnv> {
  // Exercise a real entrypoint path that would break if passed through a shell unquoted.
  const binRoot = join(root, 'fake skills & tools');
  const scriptPath = join(binRoot, 'fake-npx.mjs');
  const script = `import { deepStrictEqual } from 'node:assert';
deepStrictEqual(process.argv.slice(2), [
  '--yes', 'skills@1.5.19', 'list', '--global', '--agent', 'codex', '--json',
]);
process.stdout.write('[]');
`;

  await mkdir(binRoot, { recursive: true });
  await writeFile(scriptPath, script, 'utf8');
  if (process.platform !== 'win32') {
    const executable = join(binRoot, 'npx');
    await writeFile(executable, `#!/usr/bin/env node\n${script}`, 'utf8');
    await chmod(executable, 0o755);
  }

  return {
    PATH: `${binRoot}${delimiter}${process.env.PATH ?? ''}`,
    CHC_SKILLS_NPX_CLI_PATH: scriptPath,
  };
}
