import type { DotfilesSystem } from '../infra/dotfiles/system';
import {
  type EnvironmentName,
  environmentNames,
  environmentSource,
  readUserStates,
  type UserState,
} from '../infra/user-environment';
import type { DoctorCheck } from './doctor';

export function environmentFinding(
  name: EnvironmentName,
  saved: UserState | undefined,
  current: string | undefined,
  source: string,
  windows: boolean,
): DoctorCheck {
  const loaded = Boolean(current?.trim());
  const row = (message: string, action?: string): DoctorCheck => ({
    group: 'Environment Variables',
    id: `env.${name}`,
    name,
    status: action ? 'warning' : 'ok',
    message,
    detail: `User source: ${source} · Current process: ${loaded ? 'set' : 'unset'}`,
    ...(action ? { action } : {}),
  });
  if (!saved)
    return row('User settings unreadable', `Check access to ${source}.`);
  if (
    name === 'ANYSUB_TOKEN' &&
    !loaded &&
    (saved === 'absent' || saved === 'empty')
  )
    return { ...row('Optional token not configured'), status: 'skipped' };
  if (saved === 'absent' && name === 'HERMES_HOME' && !windows)
    return row(loaded ? 'Process override' : 'Default (~/.hermes)');
  if (saved === 'absent' || saved === 'empty') {
    return row(
      saved === 'empty'
        ? 'Empty user setting'
        : loaded
          ? 'Process only'
          : 'Not configured',
      `Set ${name} in ${source} and restart the parent app.`,
    );
  }
  if (saved === 'different')
    return row(
      loaded ? 'Process value differs' : 'Saved but not loaded',
      'Restart the terminal or parent app and check for startup overrides.',
    );
  return row('User and process match');
}

export async function diagnoseEnvironment(system: DotfilesSystem) {
  const states = await readUserStates(system).catch(() => undefined);
  const env = system.environment ?? process.env;
  return environmentNames.map((name) =>
    environmentFinding(
      name,
      states?.[name],
      env[name],
      environmentSource(system),
      system.os === 'windows',
    ),
  );
}
