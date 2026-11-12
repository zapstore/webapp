// Preloaded by the release launcher. webjs listens on every interface and has no host option, and
// the site must be reachable only through Caddy: a direct client could set its own X-Forwarded-For.
// On Bun, webjs serves through Bun.serve; the node:http patch covers the node listener.
import http from 'node:http';

const host = process.env.HOST || '127.0.0.1';

const serve = Bun.serve;
Bun.serve = ((options: Parameters<typeof Bun.serve>[0]) =>
  serve('hostname' in options || 'unix' in options ? options : { ...options, hostname: host })) as typeof Bun.serve;

const listen = http.Server.prototype.listen;
http.Server.prototype.listen = function (this: http.Server, ...args: unknown[]) {
  const [first] = args;
  if (first && typeof first === 'object' && !('host' in first) && !('path' in first)) {
    args[0] = { ...first, host };
  } else if (typeof first === 'number' && typeof args[1] !== 'string') {
    args.splice(1, 0, host);
  }
  return listen.apply(this, args as Parameters<typeof listen>);
} as typeof listen;
