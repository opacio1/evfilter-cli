import type { LogFilter } from './filter.ts';

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: number;
  method: 'eth_getLogs';
  params: [LogFilter];
}

export interface RpcBatch {
  endpoint: string;
  requests: JsonRpcRequest[];
}

export function normalizeEndpoint(input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error('rpc endpoint must be a valid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('rpc endpoint must use http or https');
  }
  if (url.username !== '' || url.password !== '') {
    throw new Error('rpc endpoint must not include credentials');
  }
  url.hash = '';
  return url.toString().replace(/\/$/, '');
}

export function buildLogsRequest(filter: LogFilter, id = 1): JsonRpcRequest {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error('request id must be a positive integer');
  }
  return { jsonrpc: '2.0', id, method: 'eth_getLogs', params: [filter] };
}

export function buildRpcBatch(endpoint: string, filters: LogFilter[]): RpcBatch {
  if (filters.length === 0) {
    throw new Error('at least one filter is required');
  }
  return {
    endpoint: normalizeEndpoint(endpoint),
    requests: filters.map((filter, index) => buildLogsRequest(filter, index + 1)),
  };
}
