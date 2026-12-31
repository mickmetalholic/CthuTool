export type State = 'ok' | 'failed' | 'unknown' | 'disabled';
export type Snapshot = {
  checkedAt: number;
  id: string;
  live: State;
  database: State;
  ready: boolean;
  latency: number;
  diagnostics: boolean;
};
export function unavailable(id = ''): Snapshot {
  return {
    checkedAt: Date.now(),
    id,
    live: 'failed',
    database: 'unknown',
    ready: false,
    latency: 0,
    diagnostics: false,
  };
}
export function summary(s: Snapshot) {
  if (s.live !== 'ok') return '无法连接 API 服务';
  if (s.database === 'failed') return '数据库不可用';
  if (!s.ready) return '服务尚未就绪';
  return s.database === 'disabled' ? 'API 服务运行正常' : '所有服务运行正常';
}
export function append(history: Snapshot[], s: Snapshot) {
  return history.at(-1)?.checkedAt === s.checkedAt
    ? history
    : [...history.slice(-35), s];
}
