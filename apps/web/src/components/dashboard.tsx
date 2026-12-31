import {
  Check,
  ChevronRight,
  CodeXml,
  Database,
  Layers,
  Moon,
  Pause,
  Play,
  RefreshCw,
  Sun,
  TriangleAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { append, type Snapshot, type State, summary } from '../lib/status';
import { Button } from './ui/button';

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

function Contours() {
  return (
    <svg
      className="contours"
      aria-hidden="true"
      viewBox="0 0 640 150"
      preserveAspectRatio="none"
    >
      {Array.from({ length: 34 }, (_, i) => {
        const y = 162 + i * 5;
        const d = [
          'M',
          -30,
          y,
          'C',
          104,
          y - 78,
          104,
          y - 9,
          184,
          y - 61,
          'S',
          290,
          y - 31,
          393,
          y - 97 + Math.sin(i / 6) * 14,
          'S',
          480,
          y - 56,
          559,
          y - 142 + Math.sin(i / 5) * 9,
          'S',
          652,
          y - 143,
          711,
          y - 180,
        ].join(' ');
        return <path key={d} d={d} />;
      })}
    </svg>
  );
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
    <section>
      <h2>检查记录</h2>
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
type Props = {
  snapshot: Snapshot;
  busy: boolean;
  paused: boolean;
  refresh: () => void;
  toggle: () => void;
};
export function Dashboard({
  snapshot: s,
  busy,
  paused,
  refresh,
  toggle,
}: Props) {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const [dark, setDark] = useState(false);
  const Mode = dark ? Moon : Sun;
  const Control = paused ? Play : Pause;
  const Status = s.ready ? Check : TriangleAlert;
  return (
    <div className="page" data-dark={dark}>
      <header>
        <div className="logo">
          <Layers size={32} strokeWidth={2.4} />
          CthuTool
        </div>
        <span className={'indicator ml-auto ' + (paused ? 'unknown' : 'ok')}>
          <i />
          {paused ? '已暂停' : '每 30 秒刷新'}
        </span>
        <Button
          size="icon"
          disabled={!hydrated}
          onClick={toggle}
          aria-label={paused ? '恢复自动刷新' : '暂停自动刷新'}
        >
          <Control size={16} fill="currentColor" />
        </Button>
        <Button
          size="icon"
          disabled={!hydrated}
          onClick={() => setDark(!dark)}
          aria-label={dark ? '切换浅色模式' : '切换深色模式'}
        >
          <Mode size={20} />
        </Button>
      </header>
      <main>
        <div className="heading">
          <h1>服务状态</h1>
          <Button onClick={refresh} disabled={!hydrated || busy}>
            <RefreshCw size={18} className={busy ? 'animate-spin' : ''} />
            {busy ? '检查中' : s.ready ? '刷新' : '重试'}
          </Button>
        </div>
        <div className={s.ready ? 'banner' : 'banner error'} role="status">
          <Contours />
          <div className="badge">
            <Status size={26} strokeWidth={s.ready ? 3 : 2} />
          </div>
          <div className="relative">
            <h2>{summary(s)}</h2>
            <p>最近检查　{time(s)}</p>
          </div>
        </div>
        <section>
          <h2>服务检查</h2>
          <Row s={s} />
          <Row database s={s} />
        </section>
        <History snapshot={s} />
      </main>
      <footer>
        <span>CthuTool · 服务状态监控</span>
        <span>{s.id ? '检查耗时 ' + s.latency + ' ms　·　' : ''}北京时间</span>
      </footer>
    </div>
  );
}
