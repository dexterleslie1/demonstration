import http from 'k6/http';
import { check } from 'k6';
import { Rate } from 'k6/metrics';

/**
 * 基准压测（bm）：持续 POST 随机 JSON，用于观察 syslog driver → ELK 写入延迟。
 *
 * 测延迟示例（压测结束后在 ES 对比）：
 *   - request_body 里的 client_sent_at_ms（客户端发出时间）
 *   - 文档 @timestamp（进入 ES 的时间）
 *   延迟 ≈ @timestamp - client_sent_at_ms
 *
 * 运行：
 *   k6 run k6-bm-access-log.js
 *   BASE_URL=http://localhost VUS=4 DURATION=15s k6 run k6-bm-access-log.js
 */

const BASE_URL = __ENV.BASE_URL || 'http://localhost';
const errorRate = new Rate('errors');

export const options = {
  discardResponseBodies: true,
  scenarios: {
    bm: {
      executor: 'constant-vus',
      vus: Number(__ENV.VUS || 16),
      duration: __ENV.DURATION || '15s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
    errors: ['rate<0.05'],
  },
};

function randomJson() {
  const now = Date.now();
  return JSON.stringify({
    type: 'k6-bm',
    // 毫秒时间戳：用于和 ES @timestamp 对比端到端延迟
    client_sent_at_ms: now,
    client_sent_at: new Date(now).toISOString(),
    vu: __VU,
    iter: __ITER,
    req_id: `bm-${__VU}-${__ITER}-${now}`,
    n: Math.floor(Math.random() * 1e9),
    msg: `bm-random-${Math.random().toString(36).slice(2, 10)}`,
    payload: {
      a: Math.random(),
      b: Math.floor(Math.random() * 10000),
      tags: ['bm', 'syslog-stdout', 'elk'],
    },
  });
}

export default function () {
  const body = randomJson();
  const res = http.post(`${BASE_URL}/bm?from=k6&suite=bm`, body, {
    headers: {
      'Content-Type': 'application/json',
      'X-Request-Source': 'k6-bm',
      'X-Trace-Id': `bm-${__VU}-${__ITER}`,
    },
    tags: { name: 'bm-post-json' },
    timeout: '10s',
    responseType: 'none',
  });

  const ok = check(res, {
    'bm status 200': (r) => r.status === 200,
  });
  errorRate.add(!ok);
}
