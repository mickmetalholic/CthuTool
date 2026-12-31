import type { Service } from './home';

export const columns = [
  ['Media', 'AI'],
  ['CTHULHU', 'KAELTHAS'],
  ['OPENWRT', 'SARGERAS', 'NERZHUL', 'NYARLATHOTEP'],
];
const categories: Record<string, string> = {
  Media: '影音与阅读',
  AI: 'AI 工具',
};
const kinds: Record<string, string> = {
  CTHULHU: 'K3S',
  KAELTHAS: 'NAS',
  OPENWRT: 'Router',
  SARGERAS: 'Windows',
  NERZHUL: 'Windows',
  NYARLATHOTEP: 'macOS',
  LOCAL: '本机',
};
export const kind = (group: string) =>
  Object.hasOwn(kinds, group) ? kinds[group] : '';
export const label = (group: string) =>
  Object.hasOwn(categories, group) ? categories[group] : group;
const defaults: Record<string, string[]> = {
  Media: ['Emby', 'YACReader', 'BookOrbit', 'Plex', 'Jellyfin'],
  AI: ['Open WebUI', 'Anysub', 'LocalAI', 'Ollama'],
  CTHULHU: [
    'Headlamp',
    'Argo CD',
    'Traefik',
    'Backrest',
    'Hermes',
    'Obsidian',
    'Logseq Reading',
    'Logseq Tech Learning',
  ],
  KAELTHAS: ['UGREEN NAS'],
  OPENWRT: ['OpenWrt', 'Nikki'],
  SARGERAS: ['Hermes', 'Sunshine'],
  NERZHUL: ['Hermes', 'Sunshine'],
  NYARLATHOTEP: ['Hermes', 'Sunshine'],
};
export const placeholders: Service[] = Object.entries(defaults).flatMap(
  ([group, names]) =>
    names.map((name) => ({ group, name, href: '', state: 'pending' as const })),
);
export function match(links: Service[], query: string) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return links.filter(({ name, group }) => {
    const text = [name, group, label(group), kind(group)]
      .join(' ')
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
export function layout(links: Service[]) {
  const groups = new Map<string, Service[]>();
  for (const link of links) {
    const group = groups.get(link.group) ?? [];
    group.push(link);
    groups.set(link.group, group);
  }
  const result = columns.map((col) => col.filter((group) => groups.has(group)));
  for (const name of groups.keys())
    if (!columns.flat().includes(name)) result[2].push(name);
  return result.map((col) =>
    col.map((group) => ({ group, links: groups.get(group) ?? [] })),
  );
}
