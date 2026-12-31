import { Cat, Circle, Feather, Gem, Orbit, Subtitles } from 'lucide-react';

const files: Record<string, string> = {
  Emby: 'emby.svg',
  YACReader: 'yacreader-official.svg',
  Headlamp: 'headlamp.svg',
  'Argo CD': 'argo-cd.svg',
  Traefik: 'traefik.svg',
  Backrest: 'restic.png',
  Hermes: 'hermes-official.png',
  'UGREEN NAS': 'ugreen-official.png',
  OpenWrt: 'openwrt-official.png',
  Sunshine: 'sunshine.svg',
};
export function ServiceIcon({ name }: { name: string }) {
  if (Object.hasOwn(files, name))
    return (
      <img className="service-icon" src={'/icons/' + files[name]} alt="" />
    );
  const symbol = () => {
    switch (name) {
      case 'BookOrbit':
        return <Orbit color="#349af9" />;
      case 'Plex':
        return <path fill="#f6b61b" d="M8 2h6l7 10-7 10H8l7-10z" />;
      case 'Jellyfin':
        return (
          <>
            <defs>
              <linearGradient id="jelly" x2="1" y2=".6">
                <stop stopColor="#cf62da" />
                <stop offset="1" stopColor="#2496ea" />
              </linearGradient>
            </defs>
            <path
              d="M12 3Q9 3 3 20Q12 22 21 20Q15 3 12 3Z"
              stroke="url(#jelly)"
              strokeWidth="3"
              fill="none"
            />
            <path fill="#8c83ef" d="M12 10l3 7H9z" />
          </>
        );
      case 'Obsidian':
        return <Gem color="#af91fa" fill="#8451d9" />;
      case 'Logseq Reading':
      case 'Logseq Tech Learning':
        return (
          <g fill="#61cbca">
            <circle cx="6" cy="6" r="3.5" />
            <circle cx="16" cy="5" r="2.5" />
            <ellipse cx="14" cy="16" rx="8" ry="5" />
          </g>
        );
      case 'Nikki':
        return <Cat fill="#ffefe4" color="#e27458" />;
      case 'Open WebUI':
        return (
          <>
            <circle
              cx="9.5"
              cy="12"
              r="7"
              stroke="currentColor"
              strokeWidth="3.5"
              fill="none"
            />
            <path stroke="currentColor" strokeWidth="3" d="M21 4v16" />
          </>
        );
      case 'Anysub':
        return <Subtitles color="#32a1fa" />;
      case 'LocalAI':
        return <Feather />;
      case 'Ollama':
        return (
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M5 21Q0 12 5 9Q3 0 6 2Q9 3 9 7Q12 6 15 7Q16 1 18 2Q21 1 19 9Q24 12 19 21M8 13h.1M16 13h.1" />
            <ellipse cx="12" cy="17" rx="3" ry="2" />
          </g>
        );
      default:
        return <Circle />;
    }
  };
  return (
    <svg className="service-icon" aria-hidden="true" viewBox="0 0 24 24">
      {symbol()}
    </svg>
  );
}
