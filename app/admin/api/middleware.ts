import { rateLimit } from '@webjsdev/server';

export default rateLimit({ window: '1m', max: 120, key: 'admin:', trustProxy: true });
