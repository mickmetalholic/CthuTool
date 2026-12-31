import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { kind, label, layout, match, placeholders } from '../lib/catalog';
import {
  linksQuery,
  type Options,
  reportQuery,
  type Service,
} from '../lib/home';
import { Dashboard } from './dashboard';
import { Meter, Monitor, percent, ratio } from './monitor';
import { ServiceIcon } from './service-icon';

function Row({
  service: s,
  detail = false,
}: {
  service: Service;
  detail?: boolean;
}) {
  const note = [label(s.group), kind(s.group)].filter(Boolean).join(' · ');
  const status =
    s.state === 'unreachable'
      ? '不可达'
      : s.state === 'reachable' && s.latencyMs != null
        ? s.latencyMs + ' ms'
        : '—';
  return (
    <a
      className="service-row"
      href={s.href || undefined}
      rel="noreferrer"
      target="_blank"
      aria-disabled={!s.href}
      title={s.href ? note : '未加载链接'}
    >
      <ServiceIcon name={s.name} />
      <span className="service-title">
        {s.name}
        {detail && <small>{note}</small>}
      </span>
      <span className="latency" data-state={s.state}>
        {s.state === 'unchecked' ? (
          <ArrowUpRight aria-label="外部链接" />
        ) : (
          <>
            {status}
            <span
              className="lamp"
              title={
                s.state === 'reachable'
                  ? '可达'
                  : s.state === 'pending'
                    ? '待检测'
                    : undefined
              }
            />
          </>
        )}
      </span>
    </a>
  );
}

function Directory({
  searching,
  cancel,
}: {
  searching: boolean;
  cancel: () => void;
}) {
  const { data, refetch, isFetching } = useSuspenseQuery(linksQuery);
  const [lastLinks, saveLinks] = useState<Service[]>([]);
  useEffect(() => {
    if (data.services) saveLinks(data.services);
  }, [data.services]);
  const links = data.services?.length
    ? data.services
    : !data.services && lastLinks.length
      ? lastLinks.map(
          (link): Service => ({
            ...link,
            state: 'pending',
            latencyMs: undefined,
          }),
        )
      : placeholders;
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const results = match(links, query);
  useEffect(() => {
    if (searching) input.current?.focus();
    else setQuery('');
  }, [searching]);
  return (
    <main className="directory shell">
      {!data.services?.length && (
        <div className="home-notice" role="status">
          {data.services ? '尚未配置服务地址' : '服务目录暂不可用'}
          {data.id && !data.services && <small>请求 ID {data.id}</small>}
          <button
            type="button"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            重新加载
          </button>
        </div>
      )}
      {searching ? (
        <div className="results" ref={list}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              list.current
                ?.querySelector<HTMLAnchorElement>('a[href]')
                ?.click();
            }}
          >
            <label>
              <Search />
              <input
                ref={input}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="搜索服务"
                placeholder="搜索服务、主机或系统"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    input.current?.focus();
                  }}
                  aria-label="清除搜索"
                >
                  <X />
                </button>
              )}
            </label>
            <button type="button" onClick={cancel}>
              取消
            </button>
          </form>
          <p role="status">
            {results.length ? results.length + ' 个结果' : '没有匹配的服务'}
          </p>
          {results.map((s) => (
            <Row key={s.group + '/' + s.name} service={s} detail />
          ))}
        </div>
      ) : (
        <div className="directory-grid">
          {layout(links).map(
            (col, i) =>
              col.length > 0 && (
                <div key={col[0].group} className={'group-column col-' + i}>
                  {col.map(({ group, links }) => (
                    <section key={group}>
                      <h2>
                        {label(group)}
                        <small>{kind(group)}</small>
                      </h2>
                      {links.map((s) => (
                        <Row key={s.name} service={s} />
                      ))}
                    </section>
                  ))}
                </div>
              ),
          )}
        </div>
      )}
    </main>
  );
}

export function Homepage() {
  const { panel } = useSearch({ from: '/' });
  const navigate = useNavigate({ from: '/' });
  const [light, setLight] = useState(false);
  const [searching, setSearching] = useState(false);
  const expanded = panel === 'monitor';
  const [paused, setPaused] = useState(false);
  const [host, setHost] = useState<string>();
  const [minutes, setMinutes] = useState<NonNullable<Options['minutes']>>(15);
  const searchButton = useRef<HTMLButtonElement>(null);
  const { data, refetch, isFetching } = useQuery({
    ...reportQuery({ host, minutes: expanded ? minutes : undefined }),
    enabled: !paused,
  });
  const report = data?.report;
  const current = report?.current;
  const memory = ratio(current?.memoryUsed, current?.memoryTotal);
  function closeSearch() {
    setSearching(false);
    searchButton.current?.focus();
  }
  function show(next: typeof panel) {
    setSearching(false);
    setPaused(false);
    void navigate({
      search: next ? { panel: next } : {},
      replace: true,
      resetScroll: false,
    });
  }
  function toggle() {
    show(expanded ? undefined : 'monitor');
  }
  function openSearch() {
    if (panel) show(undefined);
    setSearching(true);
  }
  useEffect(() => {
    try {
      setLight(localStorage.getItem('shadowsnexus-theme') === 'light');
    } catch {}
  }, []);
  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (searching) closeSearch();
      else if (panel) show(undefined);
    }
    if (
      !searching &&
      (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key === 'k'))
    ) {
      e.preventDefault();
      openSearch();
    }
  });
  useEffect(() => {
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  const summary = (
    <>
      <span>{report?.host || host || '资源监控'}</span>
      <span>
        CPU {percent(current?.cpu)} <Meter value={current?.cpu} />
      </span>
      <span>
        内存 {percent(memory)} <Meter value={memory} />
      </span>
      <ChevronDown size={16} />
    </>
  );
  return (
    <div className="nexus" data-light={light} data-expanded={Boolean(panel)}>
      <header className="landscape">
        <div className="shell mast">
          <h1>Shadowsnexus</h1>
          <button
            className="quick"
            type="button"
            aria-expanded={expanded}
            onClick={toggle}
            title={expanded ? '收起资源监控' : '展开资源监控'}
          >
            {summary}
          </button>
          <div className="tools">
            <button
              type="button"
              aria-label="服务状态"
              title="服务状态"
              aria-expanded={panel === 'status'}
              onClick={() => show(panel === 'status' ? undefined : 'status')}
            >
              <Activity />
            </button>
            <button
              type="button"
              aria-label="搜索"
              title="搜索服务 (/)"
              ref={searchButton}
              onClick={searching ? closeSearch : openSearch}
            >
              {searching ? <X /> : <Search />}
            </button>
            <button
              type="button"
              aria-label={light ? '切换深色模式' : '切换浅色模式'}
              onClick={() => {
                setLight(!light);
                try {
                  localStorage.setItem(
                    'shadowsnexus-theme',
                    light ? 'dark' : 'light',
                  );
                } catch {}
              }}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </div>
        </div>
      </header>
      {expanded && (
        <Monitor
          {...{
            report,
            minutes,
            setMinutes,
            paused,
            toggle,
            isFetching,
          }}
          id={data?.id}
          retry={() => void refetch()}
          selectHost={(value) => {
            setHost(value);
            setPaused(false);
          }}
          pause={() => setPaused(!paused)}
        />
      )}
      <Dashboard open={panel === 'status'} close={() => show(undefined)} />
      <Directory searching={searching} cancel={closeSearch} />
    </div>
  );
}
