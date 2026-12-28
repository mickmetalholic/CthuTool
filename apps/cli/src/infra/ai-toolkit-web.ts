import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  chatgptToolkitArchivePath,
  isToolkitReleaseVersion,
  planToolkitTarget,
  readToolkitRelease,
  type ToolkitPaths,
  type ToolkitPlan,
  webPublicationHint,
  webToolkitPluginId,
} from '../domain/ai-toolkit';
import {
  chatgptSkillsArchive,
  removedChatgptSkillPaths,
} from '../domain/ai-toolkit-package';
import {
  readToolkitRecord,
  toolkitJson,
  toolkitMissing,
  writeToolkitFile,
} from './ai-toolkit-files';
import { retainToolkitArtifacts } from './ai-toolkit-retention';

async function chatgptUpdateFor(plan: ToolkitPlan, state: string) {
  const receipt = await readToolkitRecord(
    join(state, 'chatgpt-publication.json'),
  );
  if (
    !isToolkitReleaseVersion(receipt?.version) ||
    receipt.version === plan.version ||
    typeof receipt.archiveSha256 !== 'string' ||
    receipt.accountPluginId !== webToolkitPluginId ||
    typeof receipt.releaseId !== 'string'
  )
    return;

  for (const archiveTarget of ['chatgpt-web', 'chatgpt'] as const) {
    const path = chatgptToolkitArchivePath(
      state,
      receipt.version,
      archiveTarget,
    );
    let previous: Buffer;
    try {
      previous = await readFile(path);
    } catch (error) {
      if (toolkitMissing(error)) continue;
      throw error;
    }
    if (
      createHash('sha256').update(previous).digest('hex') ===
      receipt.archiveSha256
    ) {
      return {
        accountPluginId: receipt.accountPluginId,
        previousReleaseId: receipt.releaseId,
        deletePaths: removedChatgptSkillPaths(previous, plan),
      };
    }
  }
}

// Only the repository publishing skill stages Web releases. A preview never writes state.
export async function prepareWebToolkit(
  source: string,
  paths: ToolkitPaths,
  expectedBuild?: string,
) {
  const release = await readToolkitRelease(source);
  const plan = await planToolkitTarget(release, 'chatgpt-web', paths);
  const archive = chatgptSkillsArchive(plan);
  const archiveSha256 = createHash('sha256').update(archive).digest('hex');
  const report = {
    target: plan.target,
    version: plan.version,
    pluginId: plan.pluginId,
    artifact: plan.artifact,
    destination: plan.destination,
    skills: plan.skills,
    skipped: plan.skipped,
    bindings: plan.bindings,
    hooks: plan.hooks.map(({ name }) => name),
    files: Object.keys(plan.files),
    archiveSha256,
  };
  if (expectedBuild === undefined)
    return { ...report, status: 'planned' as const };
  if (
    expectedBuild !== `${plan.version}:${archiveSha256}` ||
    !plan.skills.length ||
    plan.skipped.length
  )
    throw new Error('Incomplete or changed Web payload. Preview again.');
  const result = {
    ...report,
    status: 'pending_publication' as const,
    detail: webPublicationHint,
    chatgptUpdate: await chatgptUpdateFor(plan, paths.state),
  };
  await writeToolkitFile(plan.artifact, archive);
  await writeToolkitFile(
    join(paths.state, 'results', 'chatgpt-web.json'),
    toolkitJson(result),
  );
  await retainToolkitArtifacts(paths, 'chatgpt-web', plan.version).catch(() => {
    console.error('Skipped artifact cleanup for ChatGPT Web.');
  });
  return result;
}
