# 图像模型 API 配置指南

## 支持的快捷方案

| 方案 | 调用模式 | 说明 |
| --- | --- | --- |
| 豆包 Seedream | 原生同步 / SSE | 模型系列、组图、尺寸、搜索与水印 |
| 阿里云百炼 Wan | 原生异步 | 提交任务后自动轮询 `/tasks/{task_id}` |
| Google Gemini Image | 原生 `generateContent` | Base64 参考图、画幅、分辨率与 Search |
| 百度千帆 | v2 通用生图 | 模型名由千帆控制台提供 |
| 腾讯混元 | OpenAI 兼容入口 | 适合 TokenHub 兼容配置 |
| OpenAI-compatible | 同步通用 JSON | 企业网关与聚合服务 |
| 自定义 HTTP | 同步通用 JSON | 原始请求头和请求体覆写 |

供应商端点与默认模型可能随官方更新；所有预设都允许修改。豆包详细说明见 `DOUBAO_CONFIGURATION.md`。

官方参考：

- 火山方舟图片生成 API：<https://www.volcengine.com/docs/82379/1541523>
- 阿里云百炼万相图像生成：<https://help.aliyun.com/zh/model-studio/wan-image-generation-api-reference>
- Google Gemini 图像生成：<https://ai.google.dev/gemini-api/docs/image-generation>
- 百度千帆通用图像生成：<https://cloud.baidu.com/doc/qianfan-api/s/8m7u6un8a>
- 腾讯混元 OpenAI 兼容接口：<https://cloud.tencent.com/document/product/1668/129429>

## 1. 配置字段

| 字段 | 说明 | 示例 |
| --- | --- | --- |
| 配置名称 | 面向操作者的别名 | 企业图像网关 |
| 适配类型 | 配置分类标签 | `openai-compatible` / `gemini` / `custom` |
| POST 请求地址 | 完整生成端点，而非仅域名 | `https://gateway.example.com/v1/images/generations` |
| 模型名称 | 由供应商或网关定义 | `your-image-model` |
| API Key | Bearer 凭据 | 仅在本地输入 |
| 自定义请求头 | JSON 对象，可覆盖默认 `Authorization` | `{"X-Tenant":"demo"}` |
| 请求体覆写 | JSON 对象，同名字段覆盖默认值 | `{"quality":"high"}` |

## 1.1 使用配置文件

复制示例文件：

```bash
cp public/config/providers.example.json public/config/providers.json
```

应用启动时若浏览器中还没有模型配置，会读取 `/config/providers.json` 的 `providers` 数组。该文件已被 `.gitignore` 忽略。

注意：前端公开目录里的 JSON 会被访问者下载，不能作为企业密钥库。只有完全离线、单人、受控电脑上的本地开发才能临时把 Key 写入其中；生产配置文件必须让 `apiKey` 保持为空，并把 `baseUrl` 指向服务端代理。

## 2. 默认请求

```http
POST {baseUrl}
Content-Type: application/json
Authorization: Bearer {apiKey}
```

```json
{
  "model": "your-image-model",
  "prompt": "完整正向提示词",
  "negative_prompt": "负面提示词",
  "size": "4:3",
  "n": 1,
  "reference_image": "可选 URL 或 data URL"
}
```

`reference_image` 在人物不上镜时为 `undefined`，JSON 序列化后不会发送。

## 3. 响应识别

适配层按顺序识别：

1. `url`
2. `imageUrl`
3. `data[0].url`
4. `data[0].b64_json`

请求成功但未识别到图片时，任务仍标记为成功，并提示需要补充响应映射。企业版建议将每家供应商适配器放在后端，前端只消费统一的 `{ jobId, status, images[] }`。

## 4. 配置示例

### 自定义请求头

某些网关不使用 Bearer，可在自定义请求头覆盖：

```json
{
  "Authorization": "",
  "X-API-Key": "由临时网关注入或本地测试值"
}
```

不要把真实 Key 提交到 Git、截图、报错日志或团队群。

### 请求体字段覆盖

```json
{
  "size": "1024x1024",
  "quality": "high",
  "response_format": "url"
}
```

## 5. 参考图注意事项

- 本地上传会转换为 Data URL；大图会增加请求体体积，当前限制 5MB。
- 远程 URL 可能受防盗链、CORS、时效签名和供应商域名白名单影响。
- 不同模型对参考图字段、数量、权重和格式要求不同，使用请求体覆写或后端适配器处理。
- 发送人物图片前必须取得对目标模型供应商的数据处理授权。

## 6. 生产代理契约建议

前端请求：

```json
{
  "providerConfigId": "cfg_123",
  "prompt": { "positive": "...", "negative": "..." },
  "aspectRatio": "4:3",
  "referenceAssetIds": ["asset_456"],
  "authorizationRecordId": "auth_789"
}
```

后端响应：

```json
{
  "jobId": "job_123",
  "status": "queued",
  "pollAfterMs": 1500
}
```
