import { ChevronUp, Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { kind } from '../lib/catalog';
import type { Options, Report, Sample } from '../lib/home';

export function ratio(used?: number, total?: number) {
  return used != null && total ? (100 * used) / total : undefined;
}
export function percent(value?: number) {
  return value == null ? '—' : Math.round(value) + '%';
}
function size(bytes?: number) {
  if (bytes == null) return '—';
  const i = Math.min(4, Math.max(0, Math.floor(Math.log2(bytes) / 10)));
  return (
    +(bytes / 1024 ** i).toFixed(1) + ' ' + ['B', 'KiB', 'MiB', 'GiB', 'TiB'][i]
  );
}
function rate(bytes?: number) {
  return bytes == null ? '—' : size(bytes) + '/s';
}
function time(timestamp: number) {
  return new Date(timestamp * 1000).toTimeString().slice(0, 8);
}
export function Meter({ value }: { value?: number }) {
  return (
    <span aria-hidden="true" className="meter">
      <span style={{ width: Math.min(100, Math.max(value ?? 0, 0)) + '%' }} />
    </span>
  );
}

type Period = NonNullable<Options['minutes']>;
const windows = [5, 15, 60, 1440] as const;
type Props = {
  report?: Report | null;
  minutes: Period;
  setMinutes: (m: Period) => void;
  paused: boolean;
  toggle: () => void;
  isFetching: boolean;
  id?: string;
  retry: () => void;
  selectHost: (host: string) => void;
  pause: () => void;
};
function Chart({
  history,
  minutes,
  field,
  secondary,
}: {
  history: Sample[];
  minutes: number;
  field: 'cpu' | 'memoryUsed' | 'read' | 'rx';
  secondary?: 'write' | 'tx';
}) {
  const now = history.at(-1)?.time ?? 0;
  const width = Math.max(
    3,
    Math.min(
      14,
      ((1000 *
        (history.length > 1
          ? (now - history[0].time) / (history.length - 1)
          : 5)) /
        (minutes * 60)) *
        0.8,
    ),
  );
  const values = history.map((s) => ({
    t: s.time,
    a: field === 'memoryUsed' ? ratio(s.memoryUsed, s.memoryTotal) : s[field],
    b: secondary ? s[secondary] : undefined,
  }));
  const peak = secondary
    ? Math.max(1, ...values.flatMap(({ a, b }) => [a ?? 0, b ?? 0]))
    : 100;
  const base = secondary ? 50 : 100;
  const format = secondary ? rate : percent;
  return (
    <div className={'chart ' + field}>
      {values.some((p) => p.a != null || p.b != null) ? (
        <svg
          role="img"
          aria-label={
            {
              cpu: '处理器历史',
              memoryUsed: '内存历史',
              read: '磁盘读写历史',
              rx: '网络收发历史',
            }[field]
          }
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
        >
          {values.map(({ t, a, b }) => (
            <g
              key={t}
              transform={
                'translate(' +
                (1000 - width - ((now - t) / (60 * minutes)) * (1000 - width)) +
                ' 0)'
              }
            >
              <title>
                {time(t) +
                  ' · ' +
                  format(a) +
                  (secondary ? ' / ' + format(b) : '')}
              </title>
              {a != null && (
                <rect
                  y={base - (base * a) / peak}
                  width={width}
                  height={Math.max(0.5, (base * a) / peak)}
                  fill={secondary ? 'var(--mint)' : 'var(--gold)'}
                />
              )}
              {b != null && (
                <rect
                  y="50"
                  width={width}
                  height={Math.max(0.5, (50 * b) / peak)}
                  fill="var(--gold)"
                />
              )}
            </g>
          ))}
        </svg>
      ) : (
        <span>暂无采样</span>
      )}
      {field === 'cpu' && now > 0 && (
        <div className="ticks">
          {[4, 3, 2, 1, 0].map((i) => (
            <span key={i}>{time(now - 15 * minutes * i).slice(0, 5)}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function Trend({
  points,
  end,
  minutes,
  order,
}: {
  points: Report['pods'][number]['history'];
  end: number;
  minutes: Period;
  order: 'milliCores' | 'memoryBytes';
}) {
  if (!points?.some((p) => p[order] != null)) return <>—</>;
  const max = Math.max(1, ...points.map((p) => p[order] ?? 0));
  return (
    <svg
      role="img"
      aria-label="Pod 历史"
      viewBox="0 0 540 40"
      preserveAspectRatio="none"
    >
      {points.map((p) => {
        const v = p[order];
        if (v == null) return null;
        const height = Math.max(1, (v / max) * 38);
        return (
          <rect
            key={p.time}
            x={537 - (537 * (end - p.time)) / (minutes * 60)}
            y={40 - height}
            width={Math.max(2, 120 / minutes)}
            height={height}
            fill="var(--gold)"
          >
            <title>
              {time(p.time) +
                ' · ' +
                (order === 'milliCores' ? Math.round(v) + 'm' : size(v))}
            </title>
          </rect>
        );
      })}
    </svg>
  );
}
function Pods({
  pods,
  minutes,
  end,
}: {
  pods: Report['pods'];
  minutes: Period;
  end: number;
}) {
  const [order, setOrder] = useState<'milliCores' | 'memoryBytes'>(
    'milliCores',
  );
  const sorted = [...pods]
    .sort((a, b) => (b[order] ?? -1) - (a[order] ?? -1))
    .slice(0, 10);
  return (
    <section className="pods">
      <h2>Pod 资源排行</h2>
      {pods.length ? (
        <table>
          <thead>
            <tr>
              <th>Pod</th>
              <th>命名空间</th>
              {(['milliCores', 'memoryBytes'] as const).map((key) => (
                <th key={key} aria-sort={order === key ? 'descending' : 'none'}>
                  <button type="button" onClick={() => setOrder(key)}>
                    {key === 'milliCores' ? 'CPU' : '内存'}{' '}
                    {key === order ? '↓' : ''}
                  </button>
                </th>
              ))}
              <th className="trend">
                近 {minutes < 60 ? minutes + ' 分钟' : minutes / 60 + ' 小时'}
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.namespace + '/' + p.name}>
                <td>{p.name}</td>
                <td>{p.namespace}</td>
                <td>
                  {p.milliCores == null ? '—' : Math.round(p.milliCores) + 'm'}
                </td>
                <td>{size(p.memoryBytes)}</td>
                <td className="trend">
                  <Trend
                    points={p.history}
                    end={end}
                    minutes={minutes}
                    order={order}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>未采集到 Pod 指标</p>
      )}
    </section>
  );
}
export function Monitor({
  report,
  minutes,
  setMinutes,
  paused,
  toggle,
  isFetching,
  id,
  retry,
  selectHost,
  pause,
}: Props) {
  const current = report?.current;
  const memory = ratio(current?.memoryUsed, current?.memoryTotal);
  const disk = ratio(current?.diskUsed, current?.diskTotal);
  const alerts = [
    ['CPU', current?.cpu],
    ['内存', memory],
    ['磁盘', disk],
  ] as const;
  const chart = { history: report?.history ?? [], minutes };
  return (
    <section className="monitor shell" aria-label="资源监控">
      <div className="monitor-controls">
        {report?.host && (
          <select
            aria-label="主机"
            value={report.host}
            onChange={(e) => selectHost(e.target.value)}
          >
            {report.hosts.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        )}
        <span>{kind(report?.host ?? '')}</span>
        <span>{paused ? '已暂停' : current && time(current.time)}</span>
        <div className="windows">
          {windows.map((m) => (
            <button
              type="button"
              key={m}
              aria-pressed={m === minutes}
              onClick={() => {
                if (paused) pause();
                setMinutes(m);
              }}
            >
              {m < 60 ? m + ' 分钟' : m / 60 + ' 小时'}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={!report?.host || (isFetching && !paused)}
          onClick={pause}
          aria-label={paused ? '继续刷新' : '暂停刷新'}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button type="button" onClick={toggle}>
          收起 <ChevronUp />
        </button>
      </div>
      {!report?.host ? (
        <div className="home-notice" role="status">
          {report
            ? '尚未配置监控主机'
            : isFetching
              ? '正在读取指标…'
              : '监控服务暂不可用'}
          {!report && id && <small>请求 ID {id}</small>}
          <button type="button" onClick={retry} disabled={isFetching}>
            重试
          </button>
        </div>
      ) : (
        <>
          {(!current ||
            [current.cpu, memory, disk, current.rx, current.read].every(
              (v) => v == null,
            )) && (
            <p className="home-notice" role="status">
              当前没有可用采样，等待采集器更新
            </p>
          )}
          {alerts.map(
            ([name, v]) =>
              v != null &&
              v >= 90 && (
                <p className="warning" key={name} role="alert">
                  {name} 占用过高 · {percent(v)}
                </p>
              ),
          )}
          <section className="processor">
            <h2>
              处理器 <b>{percent(current?.cpu)}</b>
              {report.cores.length > 0 && <em>{report.cores.length} 核</em>}
            </h2>
            <div className="cpu-grid">
              <div className="plot">
                <div className="vertical-scale">
                  <span>100%</span>
                  <span>50%</span>
                  <span>0%</span>
                </div>
                <Chart {...chart} field="cpu" />
              </div>
              <div className="cores">
                {report.cores.length
                  ? Object.entries(report.cores).map(([i, v]) => (
                      <div key={'C' + i}>
                        <span>C{i}</span>
                        <Meter value={v} />
                        <span>{percent(v)}</span>
                      </div>
                    ))
                  : '暂无分核数据'}
              </div>
            </div>
          </section>
          <div className="devices">
            <section>
              <h2>内存</h2>
              <p>
                {size(current?.memoryUsed)} / {size(current?.memoryTotal)}
                {'　'}
                {percent(memory)}
              </p>
              <Meter value={memory} />
              <Chart {...chart} field="memoryUsed" />
            </section>
            <section>
              <h2>磁盘</h2>
              <p>
                {size(current?.diskUsed)} / {size(current?.diskTotal)}
                {'　'}
                {percent(disk)}
              </p>
              <Meter value={disk} />
              <p className="speeds">
                <span>读 {rate(current?.read)}</span>
                <span>写 {rate(current?.write)}</span>
              </p>
              <Chart {...chart} field="read" secondary="write" />
            </section>
            <section>
              <h2>网络</h2>
              <p className="speeds">
                <span>↓ {rate(current?.rx)}</span>
                <span>↑ {rate(current?.tx)}</span>
              </p>
              <Chart {...chart} field="rx" secondary="tx" />
            </section>
          </div>
          {(report.host !== 'LOCAL' || report.pods.length > 0) && (
            <Pods
              pods={report.pods}
              minutes={minutes}
              end={current?.time ?? 0}
            />
          )}
        </>
      )}
    </section>
  );
}
