import { useQuery } from '@tanstack/react-query';
import {
  Check,
  ChevronRight,
  ChevronUp,
  CodeXml,
  Database,
  Pause,
  Play,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { append, type Snapshot, type State, summary } from '../lib/status';
import { statusQuery } from '../lib/status-query';

const labels = {
  ok: '正常',
  failed: '异常',
  unknown: '未知',
  disabled: '未配置',
};
const times = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
function time(s: Snapshot) {
  return times.format(s.checkedAt);
}

function Row({ database, s }: { database?: boolean; s: Snapshot }) {
  const Icon = database ? Database : CodeXml;
  const state: State = database ? s.database : s.live;
  return (
    <details>
      <summary className="flex items-center gap-3 sm:gap-5">
        <span className="tile">
          <Icon size={26} strokeWidth={1.65} />
        </span>
        <span className="flex-1">
          <strong>{database ? '数据库' : 'API 服务'}</strong>
          <small>{database ? 'PostgreSQL 连接' : '进程存活检查'}</small>
        </span>
        <span className={'indicator ' + state}>
          <i />
          {labels[state]}
        </span>
        <ChevronRight className="arrow ml-1 sm:ml-7" size={20} />
      </summary>
      <div className="details">
        {state === 'disabled' ? (
          'API 未配置数据库连接。'
        ) : state === 'unknown' ? (
          '暂时无法获取数据库状态。'
        ) : (
          <>
            {database ? '就绪检查' : '存活检查'} · {time(s)}
          </>
        )}
        {s.id && <span>请求 ID　{s.id}</span>}
      </div>
    </details>
  );
}
const slots = Array.from({ length: 36 }, (_, i) => i - 35);
function History({ snapshot }: { snapshot: Snapshot }) {
  const [history, setHistory] = useState([snapshot]);
  useEffect(() => setHistory((h) => append(h, snapshot)), [snapshot]);
  return (
    <section className="check-history">
      <h3>检查记录</h3>
      <div className="bars">
        {slots.map((offset) => {
          const item = history.at(offset - 1);
          const title = item ? time(item) + ' ' + summary(item) : '未检查';
          return (
            <span
              key={offset}
              title={title}
              className={item ? (item.ready ? 'ok' : 'failed') : 'unknown'}
            >
              <span className="sr-only">{title}</span>
            </span>
          );
        })}
      </div>
      <div className="axis">
        <span>{history.length === 36 ? time(history[0]) : '最近 36 次'}</span>
        <span>{time(snapshot)}</span>
      </div>
      <div className="legend">
        <span>
          <i className="ok" />
          正常
        </span>
        <span>
          <i className="unknown" />
          未检查
        </span>
        <span>
          <i className="failed" />
          异常
        </span>
      </div>
    </section>
  );
}
export function Dashboard({
  open,
  close,
}: {
  open: boolean;
  close: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const {
    data: s,
    isFetching,
    refetch,
  } = useQuery({
    ...statusQuery,
    enabled: open && !paused,
    refetchInterval: 30000,
    refetchOnWindowFocus: false,
  });
  function refresh() {
    void refetch();
    if (s?.diagnostics)
      void fetch('/api/diagnostics', {
        method: 'POST',
        headers: { 'X-CthuTool-Event': 'refresh' },
      }).catch(() => undefined);
  }
  const Control = paused ? Play : Pause;
  const Status = s?.ready ? Check : TriangleAlert;
  if (!open && !s) return null;
  return (
    <section hidden={!open} className="health shell" aria-label="服务状态">
      <div className="health-tools">
        <h2>服务状态</h2>
        <span className={paused ? 'paused' : 'interval'}>
          {paused ? '已暂停' : '每 30 秒刷新'}
        </span>
        <button
          type="button"
          disabled={!hydrated}
          onClick={() => setPaused(!paused)}
          aria-label={paused ? '恢复自动刷新' : '暂停自动刷新'}
        >
          <Control size={17} />
        </button>
        <button
          type="button"
          disabled={!hydrated || isFetching}
          onClick={refresh}
        >
          <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
          {isFetching ? '检查中' : s?.ready ? '刷新' : '重试'}
        </button>
        <button type="button" onClick={close}>
          收起 <ChevronUp size={18} />
        </button>
      </div>
      {s ? (
        <div className="health-body">
          <div>
            <div
              className={'health-summary ' + (s.ready ? 'ok' : 'failed')}
              role="status"
            >
              <Status size={21} />
              {summary(s)}
            </div>
            <p>
              北京时间 {time(s)}
              {s.id ? ' · ' + s.latency + ' ms' : ''}
            </p>
          </div>
          <div>
            <Row s={s} />
            <Row database s={s} />
          </div>
          <History snapshot={s} />
        </div>
      ) : (
        <p role="status">正在检查服务…</p>
      )}
    </section>
  );
}
