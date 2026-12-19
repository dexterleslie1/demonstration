import http from 'k6/http';
import { check, group } from 'k6';
import { Rate } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost';
const errorRate = new Rate('errors');
// open() 必须在 init 阶段；二进制读入上传样例文件
const uploadFile = open('./fixtures/upload-sample.txt', 'b');
// 约 1MB 内容（init 阶段生成，避免提交大文件到仓库）
const ONE_MB = 1024 * 1024;
const oneMbContent = 'x'.repeat(ONE_MB);
const ONE_MB_FILE = 'big-1mb.bin';
// 约 512KB JSON（init 阶段拼好，保证整包接近目标大小）
const JSON_512KB = 512 * 1024;
const json512kbPayload = (() => {
  const prefix = '{"type":"k6-json-512kb","data":"';
  const suffix = '"}';
  const fill = Math.max(0, JSON_512KB - prefix.length - suffix.length);
  return `${prefix}${'y'.repeat(fill)}${suffix}`;
})();

export const options = {
  // 每个接口只打 1 次，避免刷爆 access 日志
  scenarios: {
    access_log: {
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

function assertOk(res, name) {
  const ok = check(res, {
    [`${name} status 200`]: (r) => r.status === 200,
    [`${name} body not empty`]: (r) => !!r.body && String(r.body).length > 0,
  });
  errorRate.add(!ok);
}

export default function () {
  group('GET with headers + query', () => {
    const res = http.get(`${BASE_URL}/?page=1&user=alice&tag=k6`, {
      headers: {
        'X-Demo-Header': 'hello',
        'X-Trace-Id': 'trace-get-1',
        'X-Custom': 'k6-access-log',
        Accept: 'text/plain',
      },
      tags: { name: 'get-query-headers' },
    });
    assertOk(res, 'GET');
  });

  group('POST form body + query + headers', () => {
    const res = http.post(
      `${BASE_URL}/login?from=k6&channel=demo`,
      {
        user: 'alice',
        role: 'admin',
      },
      {
        headers: {
          'X-Trace-Id': 'trace-form-1',
          'X-Request-Source': 'k6-form',
        },
        tags: { name: 'post-form' },
      }
    );
    assertOk(res, 'POST form');
  });

  group('POST JSON body + headers', () => {
    const payload = JSON.stringify({
      orderId: 'ORD-1',
      amount: 99.5,
      items: ['sku-a', 'sku-b'],
    });
    const res = http.post(`${BASE_URL}/api/order?source=k6`, payload, {
      headers: {
        'Content-Type': 'application/json',
        'X-Trace-Id': 'trace-json-1',
        'X-Request-Source': 'k6-json',
      },
      tags: { name: 'post-json' },
    });
    assertOk(res, 'POST json');
  });

  group('POST 512KB JSON', () => {
    const res = http.post(`${BASE_URL}/api/order?source=k6&size=${JSON_512KB}`, json512kbPayload, {
      headers: {
        'Content-Type': 'application/json',
        'X-Trace-Id': 'trace-json-512kb',
        'X-Request-Source': 'k6-json-512kb',
        'X-Body-Size': String(json512kbPayload.length),
      },
      tags: { name: 'post-json-512kb' },
      timeout: '30s',
    });
    assertOk(res, 'POST json 512kb');
  });

  group('POST multipart file upload', () => {
    const res = http.post(
      `${BASE_URL}/upload?from=k6&type=file`,
      {
        title: 'demo-upload',
        note: 'access-log-multipart',
        file: http.file(uploadFile, 'upload-sample.txt', 'text/plain'),
      },
      {
        headers: {
          'X-Trace-Id': 'trace-upload-1',
          'X-Request-Source': 'k6-upload',
        },
        tags: { name: 'post-upload' },
      }
    );
    assertOk(res, 'POST upload');
  });

  group('POST upload 1MB file', () => {
    const res = http.post(
      `${BASE_URL}/upload?from=k6&type=file&size=${ONE_MB}`,
      {
        title: 'demo-1mb',
        file: http.file(oneMbContent, ONE_MB_FILE, 'application/octet-stream'),
      },
      {
        headers: {
          'X-Trace-Id': 'trace-upload-1mb',
          'X-Request-Source': 'k6-upload-1mb',
          'X-File-Size': String(ONE_MB),
        },
        tags: { name: 'post-upload-1mb' },
        timeout: '30s',
      }
    );
    assertOk(res, 'POST upload 1mb');
  });
}
