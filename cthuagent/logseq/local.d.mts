type GraphOptions = {
  graph: 'reading' | 'tech-learning';
  root: string;
  home?: string;
};
export function validateGraph(root: string): Promise<string>;
export function callLocal(
  options: GraphOptions,
  name: string,
  args?: unknown,
): Promise<unknown>;
export function serveLogseq(options: GraphOptions): Promise<void>;
export function graphTools(graph: GraphOptions['graph']): typeof localTools;
export const localTools: {
  name: string;
  description: string;
  inputSchema: object;
}[];
