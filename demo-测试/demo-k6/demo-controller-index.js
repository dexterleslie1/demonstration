import http, { expectedStatuses } from 'k6/http';
import { check, sleep, fail, group } from 'k6';
import exec from 'k6/execution';
import { get1, buildUrl } from './api.js';

// Base URL 用于指定被测服务地址。
// - 默认：`http://localhost:8080`
// - 建议在运行时通过环境变量覆盖：`--env BASE_URL=http://ip:port`
// - 去掉末尾的 `/`，避免拼接出 `//?param1=...` 这种多余路径
const BASE_URL = (__ENV.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
// k6 的执行参数（场景/并发/阈值等）。
// 这里我们只定义一个简单场景：持续固定 VU 并发压测该接口。
export const options = {
  scenarios: {
    demo_controller_index: {
      // executor: constant-vus 表示固定并发数运行
      executor: 'constant-vus',
      // VUS（并发用户数）
      // - 运行时可通过 `--env VUS=10` 覆盖
      // - 否则默认 10
      vus: (__ENV.VUS ? parseInt(__ENV.VUS, 10) : 10),
      // duration（持续时长）
      // - 运行时可通过 `--env DURATION=30s` 覆盖
      // - 否则默认 30s
      duration: (__ENV.DURATION || '30s'),

      // // 每个vu只迭代一次
      // executor: 'per-vu-iterations',
      // iterations: 1,
    },
  },
  thresholds: {
    // 失败率阈值：如果请求失败（DNS/连接/超时等导致的失败）过高，则让测试整体失败
    // rate<0.01 表示失败率需要 < 1%
    http_req_failed: ['rate<0.01'],
  },
};

// k6 初始化阶段：在 VU 开始前只执行一次
export function setup() {
  console.log('k6 初始化阶段：在 VU 开始前只执行一次');
  // 演示“初始化能力”：setup 阶段先访问一次接口，然后把结果传给 VU。
  const initValue = `init-${Date.now()}`;
  const initParam = 'param1-init';

  const res = get1(BASE_URL, initParam);
  const ok = check(res, { 'setup status is 200': (r) => r.status === 200 });
  if (!ok) {
    // setup 阶段失败直接中止整个测试
    fail(`setup request failed: expected 200, got ${res.status}`);
  }

  return {
    initValue
  };
}

// 等价于JMeter的Once Only Controller
let onceOnlyDone = false;
export default function (setupData) {
  // if (__ITER > 1) {
  //   console.log(`当前vu测试已迭代${__ITER}次，停止当前vu（不影响其他vu）`);
  //   sleep(5);
  //   return;
  // }

  if (!onceOnlyDone) {
    console.log(`${__VU}号vu执行onceOnlyDone`);
    onceOnlyDone = true;
  }

  // console.log(`setupData ${JSON.stringify(setupData)}`);

  group(`业务1`, () => {
    // param1 做成“每次请求不同”，用于：
    // 1) 避免缓存/复用导致的非预期结果
    // 2) 断言时验证响应里的 `data.param1` 确实回显了本次请求入参
    //
    // k6 内置变量：
    // - __VU：当前虚拟用户编号
    // - __ITER：当前虚拟用户的迭代次数（从 0 开始）
    // Use unique param per request to validate request/response consistency.
    const param1 = `param1-${__VU}-${__ITER}`;
    get1(BASE_URL, param1);
  })

  // Think time：模拟用户请求之间的“思考/间隔”
  // 这里给一个很小的 sleep（0.1s），避免完全打满导致更像“无限冲击”而不是压测+用户行为。
  // 若你希望更激进或更真实，可自行调大/调小。
  // sleep(0.1);
}

