import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

type ResolvedAddress = { address: string; family: number };
export type DnsResolver = (hostname: string) => Promise<ResolvedAddress[]>;

function isPublicIp(rawAddress: string): boolean {
  const address = rawAddress.toLowerCase().split('%')[0];
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 0 || b === 168)) return false;
    if (a === 198 && (b === 18 || b === 19 || b === 51)) return false;
    if (a === 203 && b === 0) return false;
    return true;
  }
  if (net.isIPv6(address)) {
    const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicIp(mapped[1]);
    const first = Number.parseInt(address.split(':')[0] || '0', 16);
    // Only globally routable unicast 2000::/3 is accepted. This rejects
    // loopback, unspecified, ULA, link-local, multicast and documentation IPs.
    if (first < 0x2000 || first > 0x3fff) return false;
    if (address.startsWith('2001:db8:')) return false;
    return true;
  }
  return false;
}

const systemResolver: DnsResolver = async (hostname) => dns.lookup(hostname, { all: true, verbatim: true });

export async function validatePublicEndpoint(
  rawUrl: string,
  options: { allowHttp?: boolean; resolver?: DnsResolver } = {},
): Promise<{ url: URL; address: ResolvedAddress }> {
  const url = new URL(rawUrl);
  const allowedProtocols = options.allowHttp ? new Set(['https:', 'http:']) : new Set(['https:']);
  if (!allowedProtocols.has(url.protocol)) throw new Error('URL protocol is not allowed.');
  const port = url.port ? Number(url.port) : url.protocol === 'https:' ? 443 : 80;
  if ((url.protocol === 'https:' && port !== 443) || (url.protocol === 'http:' && port !== 80)) {
    throw new Error('URL port is not allowed.');
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) {
    throw new Error('Local hostname is not allowed.');
  }
  const literalFamily = net.isIP(hostname);
  const addresses = literalFamily
    ? [{ address: hostname, family: literalFamily }]
    : await (options.resolver || systemResolver)(hostname);
  if (addresses.length === 0 || addresses.some((entry) => !isPublicIp(entry.address))) {
    throw new Error('Endpoint resolves to a non-public address.');
  }
  return { url, address: addresses[0] };
}

export async function safeHttpRequest(input: {
  url: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  maxResponseBytes?: number;
  maxRedirects?: number;
  allowHttp?: boolean;
  resolver?: DnsResolver;
}): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer; finalUrl: string }> {
  const timeoutMs = Math.min(Math.max(input.timeoutMs || 8_000, 100), 15_000);
  const maxBytes = Math.min(Math.max(input.maxResponseBytes || 256_000, 1_024), 1_000_000);
  const maxRedirects = Math.min(Math.max(input.maxRedirects ?? 0, 0), 5);

  const execute = async (rawUrl: string, redirectsLeft: number): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer; finalUrl: string }> => {
    const validated = await validatePublicEndpoint(rawUrl, { allowHttp: input.allowHttp, resolver: input.resolver });
    const transport = validated.url.protocol === 'https:' ? https : http;
    const result = await new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }>((resolve, reject) => {
      const request = transport.request(validated.url, {
        method: input.method || 'GET',
        headers: input.headers,
        lookup: (_hostname, _options, callback) => callback(null, validated.address.address, validated.address.family),
      }, (response) => {
        const chunks: Buffer[] = [];
        let size = 0;
        response.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxBytes) {
            request.destroy(new Error('Response exceeded size limit.'));
            return;
          }
          chunks.push(Buffer.from(chunk));
        });
        response.on('end', () => resolve({ status: response.statusCode || 0, headers: response.headers, body: Buffer.concat(chunks) }));
        response.on('error', reject);
      });
      request.setTimeout(timeoutMs, () => request.destroy(new Error('Request timed out.')));
      request.on('error', reject);
      if (input.body) request.write(input.body);
      request.end();
    });

    if ([301, 302, 303, 307, 308].includes(result.status) && result.headers.location) {
      if (redirectsLeft <= 0) throw new Error('Redirect limit exceeded.');
      const nextUrl = new URL(result.headers.location, validated.url).toString();
      return execute(nextUrl, redirectsLeft - 1);
    }
    return { ...result, finalUrl: validated.url.toString() };
  };

  return execute(input.url, maxRedirects);
}
