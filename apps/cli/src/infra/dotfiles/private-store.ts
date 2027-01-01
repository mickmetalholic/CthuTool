import { randomUUID } from 'node:crypto';
import { chmod, lstat, mkdir, open, rename, rm } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import type { DotfilesSystem } from './system';
import { checkedRun } from './system';

export async function assertNoLinks(path: string, root: string) {
  const rel = relative(resolve(root), resolve(path));
  if (rel.startsWith(`..${sep}`) || rel === '..')
    throw new Error('Private storage must remain under the user home');
  let current = resolve(root);
  for (const part of ['', ...rel.split(sep).filter(Boolean)]) {
    current = join(current, part);
    try {
      if ((await lstat(current)).isSymbolicLink())
        throw new Error(`Refusing linked private storage: ${current}`);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    }
  }
}
async function protect(
  path: string,
  system: DotfilesSystem,
  directory: boolean,
) {
  if (system.os !== 'windows') {
    await chmod(path, directory ? 0o700 : 0o600);
    return;
  }
  // Limit the update to the owner and access rules. Writing audit rules requires elevation.
  const kind = directory ? 'Directory' : 'File';
  const inheritance = directory ? 'ContainerInherit,ObjectInherit' : 'None';
  const script = [
    "$ErrorActionPreference='Stop'",
    '$p=$env:CTHU_PRIVATE_PATH',
    '$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User',
    "$sections=[Security.AccessControl.AccessControlSections]'Access,Owner'",
    `$acl=[IO.${kind}]::GetAccessControl($p,$sections)`,
    'if($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){$acl.SetOwner($sid)}',
    '$acl.SetAccessRuleProtection($true,$false)',
    'foreach($r in @($acl.GetAccessRules($true,$false,[Security.Principal.SecurityIdentifier]))){$acl.RemoveAccessRuleSpecific($r)}',
    `$rule=[Security.AccessControl.FileSystemAccessRule]::new($sid,'FullControl','${inheritance}','None','Allow')`,
    '$acl.AddAccessRule($rule)',
    `[IO.${kind}]::SetAccessControl($p,$acl)`,
    `$saved=[IO.${kind}]::GetAccessControl($p,$sections)`,
    "if($saved.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){throw 'Unexpected private storage owner'}",
    "foreach($r in $saved.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])){if($r.IdentityReference.Value -ne $sid.Value){throw 'Unexpected ACL principal'}}",
    "if(-not $saved.AreAccessRulesProtected){throw 'ACL inheritance is enabled'}",
  ].join(';');
  await checkedRun(
    system,
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', script],
    { env: { ...process.env, CTHU_PRIVATE_PATH: path } },
  );
}
export async function privateDirectory(path: string, system: DotfilesSystem) {
  await assertNoLinks(path, system.home);
  await mkdir(path, { recursive: true, mode: 0o700 });
  // Restrict every private ancestor too, including preexisting directories.
  let current = path;
  while (current !== system.home && relative(system.home, current) !== '..') {
    await protect(current, system, true);
    if (current === join(system.home, '.cthutool')) break;
    current = dirname(current);
  }
}
export async function privateWrite(
  path: string,
  value: string | Uint8Array,
  system: DotfilesSystem,
  replace: typeof rename = rename,
) {
  await privateDirectory(dirname(path), system);
  await assertNoLinks(path, system.home);
  const temp = `${path}.tmp-${randomUUID()}`;
  try {
    const handle = await open(temp, 'wx', 0o600);
    try {
      await protect(temp, system, false);
      await handle.writeFile(value);
      await handle.sync();
    } finally {
      await handle.close();
    }
    // No delete-and-retry fallback: a failed replacement must retain the old file.
    await replace(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
}
