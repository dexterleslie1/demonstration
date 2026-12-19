import http from 'k6/http';
import { check, group } from 'k6';
import { Rate } from 'k6/metrics';

/**
 * NAXSI 触发测试：XSS 请求应被拦截并返回 403。
 *
 * 运行：
 *   k6 run k6-test-naxsi.js
 *   BASE_URL=http://localhost k6 run k6-test-naxsi.js
 */

const BASE_URL = __ENV.BASE_URL || 'http://localhost';
const errorRate = new Rate('errors');
// 403 是 NAXSI 拦截的预期结果，不能算作 http_req_failed
const EXPECTED_STATUS = http.expectedStatuses(403);
const DENIED_MARK = '"errorCode":600';

export const options = {
  scenarios: {
    naxsi: {
      executor: 'shared-iterations',
      vus: 1,
      iterations: 1,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
    errors: ['rate<0.05'],
  },
};

function requestParams(traceId, name) {
  return {
    headers: {
      'X-Trace-Id': traceId,
      'X-Request-Source': 'k6-naxsi',
    },
    tags: { name: name },
    responseCallback: EXPECTED_STATUS,
  };
}

function assertBlocked(res, name) {
  const ok = check(res, {
    [`${name} status 403`]: (r) => r.status === 403,
    [`${name} denied body`]: (r) => !!r.body && String(r.body).indexOf(DENIED_MARK) !== -1,
  });
  errorRate.add(!ok);
}

export default function () {
  group('block XSS', () => {
    const q = encodeURIComponent('<script>alert(1)</script>');
    assertBlocked(
      http.get(`${BASE_URL}/?q=${q}`, requestParams('naxsi-xss-get-1', 'block-xss-get')),
      'block XSS GET'
    );
  });
}
