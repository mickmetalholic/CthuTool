import { readFile } from 'node:fs/promises';
import { hostname } from 'node:os';
import { join } from 'node:path';
import { NotionApi, type NotionPage } from '../../infra/dotfiles/notion-http';
import { notionApiVersion } from '../../infra/dotfiles/source';
import type { DotfilesSystem } from '../../infra/dotfiles/system';
import { readDevice, setDevice } from '../chc-config-store';
import { requireNotionToken } from './auth';

export type Device = { id: string; name: string; os: string; tools: string[] };
export type Tool = {
  id: string;
  name: string;
  method: string;
  pkg: string;
  checks: string[];
  aliases: string[];
  runtime: string;
  selected: boolean;
};
export type Picker = (editor: {
  title: string;
  description?: string;
  current?: string;
  choices: { value: string; label: string }[];
}) => Promise<string | undefined>;

function uid(s: string) {
  const id = s.trim().replaceAll('-', '').toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(id)) throw new Error('Invalid Notion page ID');
  return id;
}
function prop(row: NotionPage, key: string) {
  const field = row.properties[key];
  if (!field) return '';
  return (
    field.select?.name ??
    field.status?.name ??
    (field.title ?? field.rich_text ?? [])
      .map((t) => t.plain_text ?? t.text?.content ?? '')
      .join('')
  ).trim();
}
function title(row: NotionPage) {
  return prop(
    row,
    Object.keys(row.properties).find(
      (k) => row.properties[k].type === 'title',
    ) ?? '',
  )
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .trim()
    .slice(0, 160);
}
function platform(system: DotfilesSystem) {
  return { windows: 'Windows', linux: 'Linux', darwin: 'Darwin' }[system.os];
}

export async function liveLibrary(system: DotfilesSystem, source: string) {
  const { sources, apiVersion } = JSON.parse(
    await readFile(join(source, 'dotfiles/notion/live.json'), 'utf8'),
  );
  if (
    apiVersion !== notionApiVersion ||
    !sources?.software ||
    !sources?.devices ||
    uid(sources.software) === uid(sources.devices)
  )
    throw new Error('Invalid Dev Tools sources');
  const api = new NotionApi(requireNotionToken(system), system.fetch);
  const records = await api.pages(sources.devices, 'Dev Tools');
  const devices: Device[] = [];
  for (const page of records) {
    const os = prop(page, 'OS');
    if (os !== (system.os === 'darwin' ? 'macOS' : platform(system))) continue;
    const links = page.properties['Dev Tools'];
    if (
      links?.type !== 'relation' ||
      !Array.isArray(links.relation) ||
      links.has_more
    )
      throw new Error(
        'Devices.Dev Tools relation is missing or incomplete. Share both data sources with the Notion integration.',
      );
    const name = title(page);
    if (name)
      devices.push({
        id: uid(page.id),
        name,
        os,
        tools: [...new Set(links.relation.map((t) => uid(t.id)))],
      });
  }
  if (new Set(devices.map((d) => d.id)).size !== devices.length)
    throw new Error('Duplicate Notion device page ID.');
  if (!devices.length)
    throw new Error(
      'No compatible Notion devices. Check OS and integration access.',
    );
  return {
    devices,
    async tools(device: Device) {
      const rows = await api.pages(sources.software, '');
      return resolveDeviceTools(device, rows, platform(system) ?? '');
    },
  };
}

export function resolveDeviceTools(
  device: Device,
  rows: NotionPage[],
  os: string,
) {
  if (!device.tools.length)
    throw new Error('No linked Dev Tools. Check the device and Notion access.');
  const required = new Set(device.tools);
  const found = new Set<string>();
  const names = new Set<string>();
  const tools: Tool[] = [];
  for (const row of rows) {
    const id = uid(row.id);
    const selected = required.has(id);
    const name = title(row);
    const state = prop(row, 'State');
    if (
      selected &&
      Object.values(row.properties).some(
        (p) => p.has_more && ['rich_text', 'title'].includes(p.type),
      )
    )
      throw new Error(
        'A Dev Tool property is truncated. Review the linked record.',
      );
    if (!name || state !== 'active') {
      if (selected)
        throw new Error(
          'A linked tool is unnamed or inactive. Review Devices → Dev Tools.',
        );
      continue;
    }
    if (names.has(name.toLowerCase()) || found.has(id))
      throw new Error(
        'Duplicate Dev Tool identity. Check Notion before applying.',
      );
    names.add(name.toLowerCase());
    found.add(id);
    const field = `${os} Install`;
    if (
      selected &&
      (!row.properties[field] || !row.properties[`${os} Package`])
    )
      throw new Error(`Incomplete Dev Tool schema: ${field} / Package`);
    const lines = (key: string) =>
      prop(row, key)
        .split(/[\n,]/)
        .map((t) => t.trim())
        .filter(Boolean);
    tools.push({
      id,
      name,
      selected,
      method: prop(row, field),
      pkg: prop(row, `${os} Package`),
      checks: lines('Checks'),
      aliases: lines(`${os} Aliases`),
      runtime: prop(row, 'Runtime'),
    });
  }
  if ([...required].some((id) => !found.has(id)))
    throw new Error(
      'Incomplete Dev Tools relation. Check library access and linked pages.',
    );
  return tools;
}

export function suggestedDevice(devices: Device[], machine = hostname()) {
  const name = machine.trim().toLowerCase();
  const matches = devices.filter(
    (t) =>
      t.name
        .split(/\s+[-–—]\s+/)[0]
        .trim()
        .toLowerCase() === name,
  );
  return matches.length === 1 ? matches[0] : undefined;
}
export async function bindDevice(
  system: DotfilesSystem,
  devices: Device[],
  prompt?: Picker,
  explicit?: string,
) {
  const current = await readDevice(system.home);
  const selected = current
    ? devices.find((d) => d.id === current)
    : suggestedDevice(devices);
  const choice =
    explicit ??
    (await prompt?.({
      title: `Select Notion device · ${hostname()}`,
      description:
        'Confirm the device for Dev Tools. Esc cancels without saving.',
      current: selected?.id ?? '',
      choices: [
        ...(!selected ? [{ value: '', label: 'Choose a device…' }] : []),
        ...devices.map((d) => ({
          value: d.id,
          label:
            d.name +
            ' · ' +
            d.os +
            ' · ' +
            d.tools.length +
            ' tools · ' +
            d.id.slice(-6),
        })),
      ],
    }));
  if (!choice) {
    if (explicit !== undefined)
      throw new Error('Expected a Notion device page ID.');
    return;
  }
  const id = uid(choice);
  const device = devices.find((d) => d.id === id);
  if (!device) throw new Error('Unknown or incompatible Notion device.');
  await setDevice(system.home, device.id);
  return device;
}
export async function deviceCatalog(
  system: DotfilesSystem,
  source: string,
  prompt?: Picker,
) {
  const id = await readDevice(system.home);
  if (!id && !prompt)
    throw new Error(
      'No device bound. Run chc dotfiles or chc config set dotfiles.device <page-id>.',
    );
  const lib = await liveLibrary(system, source);
  const device =
    lib.devices.find((d) => d.id === id) ??
    (await bindDevice(system, lib.devices, prompt));
  if (!device)
    throw new Error(
      id
        ? 'Bound device is unavailable or incompatible. Run chc config set dotfiles.device.'
        : 'No device bound. Run chc dotfiles or chc config set dotfiles.device <page-id>.',
    );
  return { device, tools: await lib.tools(device) };
}
