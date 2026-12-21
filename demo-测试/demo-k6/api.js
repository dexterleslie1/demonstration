import http, { expectedStatuses } from 'k6/http';
import { check, sleep, fail } from 'k6';

export function get1(baseUrl, param1, setupData = null) {
    const url = buildUrl(baseUrl, param1);

    // 发起 GET 请求
    // Accept: application/json 提示服务返回 JSON（Spring 默认通常就会返回 JSON，但这里显式声明更稳）
    const res = http.get(url, {
        headers: {
            Accept: 'application/json',
            // 演示：setup() 返回的初始化数据在 VU 阶段如何被复用
            'X-Init-Value': (setupData && setupData.initValue) || 'unknown',
            'X-Init-Status': setupData && typeof setupData.initStatus === 'number' ? String(setupData.initStatus) : 'unknown',
        },
        tags: { my_tag: 'read' }
    });

    // 关键 HTTP 状态码断言
    check(res, {
        'status is 200': (r) => r.status === 200
    });

    // 解析 JSON 响应体。
    // 为了让脚本在服务端异常（比如非 JSON、返回 HTML 错误页）时也能继续执行 check，
    // 这里用 try/catch，解析失败时 json 保持 null。
    let json = null;
    try {
        json = res.json();
    } catch (e) {
        json = null;
    }

    // 根据接口返回结构抽取 data：
    // DemoController 返回的是：ObjectResponse<MyBean>
    // ObjectResponse 继承 BaseResponse，包含：
    // - errorCode: 0（默认值）
    // - data: MyBean
    const data = json && json.data ? json.data : null;

    // dataList 是 MyBean 中的字段（List<MyBeanInner>）
    const dataList = data && Array.isArray(data.dataList) ? data.dataList : [];

    // 业务字段断言：
    // - errorCode：应为数字（通常默认 0）
    // - data.field1：接口拼接了 `UUID:` + uuid，因此只要断言前缀即可（uuid 本身每次不同）
    // - data.field2：在服务端固定为 "field2 value"
    // - data.param1：应等于本次请求的入参
    // - data.dataList：应该是 2 条数据，并且每条的 field1 是固定值
    check(json, {
        // 返回结构存在性/类型检查
        'has errorCode': (j) => j && typeof j.errorCode === 'number',
        'has data': (j) => j && j.data,

        // field1 以 UUID: 开头（uuid 本身随机，无法精确比对）
        'data.field1 startsWith UUID:': () => !!data && typeof data.field1 === 'string' && data.field1.startsWith('UUID:'),

        // field2 为固定值
        'data.field2 is field2 value': () => !!data && data.field2 === 'field2 value',

        // param1 回显校验
        'data.param1 equals request param1': () => !!data && data.param1 === param1,

        // dataList 固定为 2 条（服务端写死了两条 MyBeanInner）
        'dataList length is 2': () => dataList.length === 2,

        // dataList[0]/[1] 的 field1 固定（field2 也固定但这里只断言 field1，减少脆弱性）
        'dataList[0].field1 is b1-f1': () => dataList[0] && dataList[0].field1 === 'b1-f1',
        'dataList[1].field1 is b2-f1': () => dataList[1] && dataList[1].field1 === 'b2-f1',
    });

    return res;
}

// 构造接口 URL
// 被测接口来自：DemoController
// - 类上：`@RequestMapping("/")`
// - 方法上：`@GetMapping("/")`
// 因此最终路径为：`GET /?param1=...`
export function buildUrl(baseUrl, param1) {
    return `${baseUrl}/?param1=${encodeURIComponent(param1)}`;
}