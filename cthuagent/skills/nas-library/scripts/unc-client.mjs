import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, posix } from 'node:path';

const endpoint = 'https://nas.shadowsnexus.com';
const lower = (value) => value.normalize('NFC').toLowerCase();

const installPath = join(
  homedir(),
  '.local',
  'bin',
  process.platform === 'win32' ? 'unc.exe' : 'unc',
);
const executable = existsSync(installPath) ? installPath : 'unc';

export function invoke(args, keyword) {
  const command = [...args, '--format', 'json', '--timeout', '15'];
  if (args[0] !== 'auth') command.push('--server-url', endpoint);
  if (keyword !== undefined) command.push('--', keyword);
  const processResult = spawnSync(executable, command, {
    encoding: 'utf8',
    timeout: 45000,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
  if (processResult.error?.code === 'ENOENT') {
    const install =
      process.platform === 'win32'
        ? "$env:UNC_NO_SKILLS='1'; $installer=Join-Path $env:TEMP 'unc-install.ps1'; Invoke-WebRequest https://cli.ugnas.com/install.ps1 -OutFile $installer; & $installer"
        : 'curl -fsSL https://cli.ugnas.com/install.sh | UNC_NO_SKILLS=1 sh';
    throw new Error(
      `unc is required. Install it with: ${install}\nThen open a new terminal and run: unc auth login`,
    );
  }
  if (processResult.error) throw processResult.error;
  let response;
  try {
    response = JSON.parse(processResult.stdout);
  } catch {
    throw new Error(
      `unc ${args.slice(0, 2).join(' ')} returned no valid JSON. Check unc version and unc auth status.`,
    );
  }
  if (processResult.status !== 0 || !response.success) {
    // A multi-path listing can succeed for some directories and fail for others.
    if (
      args[0] === 'file' &&
      args[1] === 'ls' &&
      Array.isArray(response.items) &&
      response.items.some((item) => item.success === false)
    )
      return response;
    const detail = response.items?.find((item) => item.error)?.error;
    throw new Error(
      response.error ||
        response.message ||
        detail ||
        `unc ${args.slice(0, 2).join(' ')} failed`,
    );
  }
  return response;
}

export function listShares(invokeUnc = invoke) {
  const auth = invokeUnc(['auth', 'status']);
  if (auth.authenticated !== true || auth.token_valid !== true)
    throw new Error('unc is not authorized. Run unc auth login first.');

  if (
    !/^https:\/\/nas\.shadowsnexus\.com(?::443)?\/?$/i.test(
      auth.server_url ?? '',
    )
  )
    throw new Error(
      'Unexpected NAS server. Check unc auth status for KAELTHAS.',
    );
  const shares = invokeUnc([
    'file',
    'ls-root',
    '--root',
    'shared',
    '--limit',
    '1000',
  ]).data?.data?.file_list;
  if (
    !Array.isArray(shares?.files) ||
    Number(shares.total) > shares.files.length
  )
    throw new Error('Incomplete NAS share listing.');
  return shares.files;
}

export function resolveShare(shares, path) {
  const [name, ...parts] = path.split('/');
  const share = shares.find((entry) => lower(entry.name) === lower(name));
  if (
    !share ||
    !/^\/volume\d+\//.test(share.path) ||
    share.path.split('/').length !== 3 ||
    lower(posix.basename(share.path)) !== lower(name)
  ) {
    throw new Error(`Share not available on the authenticated NAS: ${name}`);
  }
  return {
    relative: [share.name, ...parts].join('/'),
    nas: [share.path, ...parts].join('/'),
  };
}
