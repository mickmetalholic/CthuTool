import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { link, mkdir, open, readFile, unlink, utimes } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import {
  createNasPathResolver,
  inspectDestination,
  inspectPath,
} from './nas-import-paths.mjs';

async function hashHandle(handle) {
  const hash = createHash('sha256');
  for await (const chunk of handle.createReadStream({
    start: 0,
    autoClose: false,
  }))
    hash.update(chunk);
  return hash.digest('hex');
}

export async function hashFile(file) {
  await inspectPath(file);
  const handle = await open(
    file,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
  );
  try {
    return await hashHandle(handle);
  } finally {
    await handle.close();
  }
}

function matchesTime(value, actual) {
  const match =
    /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,9}))?(Z|[+-]\d\d:\d\d)$/.exec(
      value,
    );
  if (!match)
    throw new Error(
      'LastWriteTimeUtc must be an ISO timestamp with an explicit timezone.',
    );
  const millis = Date.parse(match[1] + match[3]);
  if (!Number.isFinite(millis)) throw new Error('Invalid LastWriteTimeUtc.');
  const fraction = match[2] ?? '';
  const expected = BigInt(millis) * 1000000n + BigInt(fraction.padEnd(9, '0'));
  const precision = 10n ** BigInt(9 - fraction.length);
  return expected / precision === actual / precision;
}

async function snapshot(item, resolve) {
  if (
    !item ||
    (item.Action !== undefined && item.Action !== 'Copy') ||
    !Number.isSafeInteger(item.Bytes) ||
    item.Bytes < 0
  )
    throw new Error(
      'Only explicit file Copy items with nonnegative integer Bytes are supported.',
    );
  const source = resolve(item.Source, 'source');
  const destination = resolve(item.Destination, 'destination');
  const info = await inspectPath(source.native);
  if (!info?.isFile())
    throw new Error('Source must be an existing regular file.');
  if (
    info.size !== BigInt(item.Bytes) ||
    !matchesTime(item.LastWriteTimeUtc, info.mtimeNs)
  )
    throw new Error(`Source changed since planning: ${source.canonical}`);
  if (typeof item.SourceSha256 !== 'string' || !item.SourceSha256)
    throw new Error('SourceSha256 required. Regenerate and approve the plan.');
  if (
    !/^[a-f\d]{64}$/i.test(item.SourceSha256) ||
    (await hashFile(source.native)) !== item.SourceSha256.toLowerCase()
  )
    throw new Error(`Source hash does not match the plan: ${source.canonical}`);
  const shareInfo = await inspectPath(destination.share);
  if (!shareInfo?.isDirectory())
    throw new Error('Destination share is unavailable.');
  await inspectDestination(destination);
  if (await inspectPath(destination.native))
    throw new Error(
      'Destination already exists; resolve and approve the conflict first.',
    );
  return {
    source,
    destination,
    info,
    shareInfo,
    item: {
      Source: source.canonical,
      Destination: destination.canonical,
      Bytes: item.Bytes,
      LastWriteTimeUtc: item.LastWriteTimeUtc,
      SourceSha256: item.SourceSha256,
    },
  };
}

function sameFile(left, right) {
  return Boolean(
    right &&
    left.size === right.size &&
    left.mtimeNs === right.mtimeNs &&
    left.ino === right.ino &&
    left.dev === right.dev,
  );
}

async function copyExclusive(input, destination) {
  const output = await open(destination, 'wx');
  try {
    const hash = createHash('sha256');
    const buffer = Buffer.alloc(4 * 1024 * 1024);
    for (;;) {
      const { bytesRead } = await input.read(buffer, 0, buffer.length, null);
      if (bytesRead === 0) break;
      hash.update(buffer.subarray(0, bytesRead));
      let written = 0;
      while (written < bytesRead) {
        const { bytesWritten } = await output.write(
          buffer,
          written,
          bytesRead - written,
          null,
        );
        if (!bytesWritten) throw new Error('Copy made no progress.');
        written += bytesWritten;
      }
    }
    await output.sync();
    return hash.digest('hex');
  } finally {
    await output.close();
  }
}

// Same-directory, no-replace rename only. Node rename can overwrite on both hosts.
export function publishExclusive(temporary, destination) {
  if (path.dirname(temporary) !== path.dirname(destination))
    throw new Error('Same directory required');
  const options = { windowsHide: true, timeout: 30000, stdio: 'pipe' };
  if (process.platform === 'win32') {
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        "$ErrorActionPreference='Stop'; [System.IO.File]::Move($env:NAS_TEMP_PATH,$env:NAS_FINAL_PATH)",
      ],
      {
        ...options,
        env: {
          ...process.env,
          NAS_TEMP_PATH: temporary,
          NAS_FINAL_PATH: destination,
        },
      },
    );
  } else if (process.platform === 'darwin') {
    execFileSync(
      '/usr/bin/python3',
      [
        '-I',
        '-c',
        'import ctypes,os,sys\nlib=ctypes.CDLL(None,use_errno=True)\nif lib.renamex_np(os.fsencode(sys.argv[1]),os.fsencode(sys.argv[2]),4): raise OSError(ctypes.get_errno(),"RENAME_EXCL failed")',
        temporary,
        destination,
      ],
      options,
    );
  } else throw new Error('Exclusive rename unavailable');
}

async function copyVerified(snapshot, resolverFactory, publishLink) {
  const { source, destination, item, info, shareInfo } = snapshot;
  const parent = path.dirname(destination.native);
  const temporary = path.join(parent, `.nas-copy-${randomUUID()}.partial`);
  let input;
  let moved = false;
  let phase = 'Prepare';
  async function verifyShare() {
    const current = resolverFactory()(item.Destination, 'destination');
    const currentInfo = await inspectPath(current.share);
    if (
      current.native !== destination.native ||
      !currentInfo?.isDirectory() ||
      currentInfo.dev !== shareInfo.dev ||
      currentInfo.ino !== shareInfo.ino
    )
      throw new Error('Destination share changed during copying.');
  }
  try {
    await verifyShare();
    await inspectDestination(destination);
    await inspectPath(parent);
    await mkdir(parent, { recursive: true });
    await inspectPath(parent);
    if (await inspectPath(destination.native))
      throw new Error('Destination already exists.');
    await inspectPath(source.native);
    input = await open(
      source.native,
      constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
    );
    if (!sameFile(info, await input.stat({ bigint: true })))
      throw new Error('Source changed before copying.');
    phase = 'CopyTemporary';
    const digest = await copyExclusive(input, temporary);
    if (
      digest !== item.SourceSha256.toLowerCase() ||
      (await hashHandle(input)) !== digest ||
      !sameFile(info, await input.stat({ bigint: true })) ||
      !sameFile(info, await inspectPath(source.native))
    )
      throw new Error('Source changed during the copy.');
    if (
      (await inspectPath(temporary))?.size !== info.size ||
      (await hashFile(temporary)) !== digest
    )
      throw new Error('Temporary file failed size/SHA-256 verification.');
    const time = Number(info.mtimeNs) / 1e9;
    await utimes(temporary, time, time);
    await verifyShare();
    if (await inspectPath(destination.native))
      throw new Error('Destination already exists.');
    try {
      // A hard link publishes the verified file without replacing an existing destination.
      phase = 'Publish';
      await publishLink(temporary, destination.native);
    } catch (error) {
      if (
        ![
          'ENOTSUP',
          'EOPNOTSUPP',
          'ENOSYS',
          'EPERM',
          'EXDEV',
          'EACCES',
        ].includes(error.code)
      )
        throw error;
      publishExclusive(temporary, destination.native);
      moved = true;
    }
    phase = 'VerifyDestination';
    await verifyShare();
    if (
      (await inspectPath(destination.native))?.size !== info.size ||
      (await hashFile(destination.native)) !== digest
    )
      throw new Error('Destination failed size/SHA-256 verification.');
    phase = 'RemoveTemporary';
    if (!moved) await unlink(temporary);
    return {
      Source: item.Source,
      Destination: item.Destination,
      Bytes: item.Bytes,
      Sha256: digest,
    };
  } catch (error) {
    const failure = new Error(
      `Copy stopped. Source=${item.Source}; Destination=${item.Destination}; PossiblePartial=${temporary}; Reason=${error.message}`,
    );
    failure.recovery = {
      Phase: phase,
      Source: item.Source,
      Destination: item.Destination,
      Temporary: temporary,
      ExpectedSha256: item.SourceSha256,
    };
    throw failure;
  } finally {
    await input?.close();
  }
}

export async function runImport(
  options,
  resolverFactory = createNasPathResolver,
  publishLink = link,
) {
  const completed = [];
  try {
    const resolve = resolverFactory();
    const manifest = resolve(options['plan-path'], 'plan');
    if (!(await inspectPath(manifest.native))?.isFile())
      throw new Error('A local manifest file is required.');
    const bytes = await readFile(manifest.native);
    const PlanSha256 = createHash('sha256').update(bytes).digest('hex');
    const plan = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    if (
      plan.SchemaVersion !== 1 ||
      !Array.isArray(plan.Items) ||
      !plan.Items.length
    )
      throw new Error(
        'A nonempty SchemaVersion=1 file-copy manifest is required.',
      );
    if (
      options.execute &&
      options['confirmed-plan-sha256']?.toLowerCase() !== PlanSha256
    )
      throw new Error(
        'Execution requires the exact SHA-256 of the plan already shown to and confirmed by the user.',
      );
    const checks = [];
    const destinations = new Set();
    const directories = new Map();
    for (const item of plan.Items) {
      try {
        const checked = await snapshot(item, resolve);
        const key = checked.destination.canonical
          .normalize('NFC')
          .toLowerCase();
        if (destinations.has(key))
          throw new Error('Two plan items resolve to the same destination.');
        destinations.add(key);
        let parent = path.dirname(checked.destination.native);
        while (!(await inspectPath(parent))) {
          const relative = path.relative(checked.destination.share, parent);
          const canonical = path.win32.join(
            checked.destination.canonical.split('\\').slice(0, 4).join('\\'),
            relative.replaceAll('/', '\\'),
          );
          directories.set(canonical.normalize('NFC').toLowerCase(), canonical);
          parent = path.dirname(parent);
        }
        checks.push({ Status: 'Ready', Item: checked.item, Error: null });
      } catch (error) {
        checks.push({ Status: 'Blocked', Item: item, Error: error.message });
      }
    }
    for (const check of checks) {
      if (
        check.Status === 'Ready' &&
        directories.has(check.Item.Destination.normalize('NFC').toLowerCase())
      ) {
        check.Status = 'Blocked';
        check.Error =
          'One destination is also an ancestor directory of another destination.';
      }
    }
    const ready = checks.filter((check) => check.Status === 'Ready');
    const BlockedCount = checks.length - ready.length;
    const summary = {
      Status: BlockedCount ? 'Blocked' : 'PreviewOnly',
      PlanSha256,
      FileCount: checks.length,
      ReadyBytes: ready.reduce((sum, check) => sum + check.Item.Bytes, 0),
      BlockedCount,
      NewDirectories: [...directories.values()].sort(),
      Items: checks,
    };
    if (!options.execute || BlockedCount)
      return { result: summary, code: options.execute && BlockedCount ? 1 : 0 };
    for (const check of ready)
      completed.push(
        await copyVerified(
          await snapshot(check.Item, resolverFactory()),
          resolverFactory,
          publishLink,
        ),
      );
    return {
      result: {
        Status: 'Completed',
        PlanSha256,
        FileCount: completed.length,
        Bytes: completed.reduce((sum, item) => sum + item.Bytes, 0),
        VerifiedCopies: completed,
        SourceFilesPreserved: true,
      },
      code: 0,
    };
  } catch (error) {
    return {
      result: {
        Status: 'Failed',
        Error: error.message,
        CompletedCopies: completed,
        Recovery: error.recovery,
        AutomaticCleanupAttempted: false,
      },
      code: 1,
    };
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const { values } = parseArgs({
    options: {
      'plan-path': { type: 'string' },
      execute: { type: 'boolean' },
      'confirmed-plan-sha256': { type: 'string' },
    },
  });
  const { result, code } = await runImport(values);
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = code;
}
