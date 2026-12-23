# 豆包 Seedream 深度配置指南

本文根据用户提供的火山方舟 `POST /api/v3/images/generations` 参数文档实现，覆盖 Seedream 5.0 Pro、5.0 Lite、4.5 与 4.0。接口地址默认为：

```text
https://ark.cn-beijing.volces.com/api/v3/images/generations
```

## 1. 模型与能力矩阵

| 能力 | 5.0 Pro | 5.0 Lite | 4.5 | 4.0 |
| --- | --- | --- | --- | --- |
| 文生单图 | 支持 | 支持 | 支持 | 支持 |
| 单/多参考图生单图 | 最多 10 张 | 最多 14 张 | 最多 14 张 | 最多 14 张 |
| 组图 | 不支持 | 支持 | 支持 | 支持 |
| 流式返回 | 不支持 | 支持 | 支持 | 支持 |
| 联网搜索 | 不支持 | 支持 | 不支持 | 不支持 |
| `output_format` | PNG/JPEG | PNG/JPEG | 不配置 | 不配置 |

界面选择模型系列后会自动禁用不支持的控件，但真正发送给 API 的 `model` 仍必须填写火山方舟控制台提供的 Model ID 或 Endpoint ID。

## 2. 提示词与参考图

Seedream 没有独立的 `negative_prompt` 字段，因此项目把负面提示拼接到 `prompt` 末尾。官方建议不超过 300 个汉字或 600 个英文单词。

- 人物主参考图和辅助参考图按顺序写入 `image`。
- 单张时发送字符串，多张时发送字符串数组。
- 支持 URL 或 `data:image/<format>;base64,...`。
- 本项目把单张本地上传限制为 5MB，比供应商 30MB 上限更严格。
- 为同时兼容 5.0 Pro，界面限制为 1 张主图 + 9 张辅助图。

组图模式会校验：`参考图数量 + max_images <= 15`。

## 3. 尺寸

| 系列 | 分辨率档位 |
| --- | --- |
| 5.0 Pro | `1K`、`1.5K`、`2K` |
| 5.0 Lite | `2K`、`3K`、`4K` |
| 4.5 | `2K`、`4K` |
| 4.0 | `1K`、`2K`、`4K` |

选择“自定义像素”时项目校验 `宽x高` 格式；具体总像素与宽高比范围仍由服务端最终校验。

## 4. 高级参数映射

| 界面字段 | API 字段 |
| --- | --- |
| 提示词优化 | `optimize_prompt_options.mode` |
| 返回 URL / Base64 | `response_format` |
| PNG / JPEG | `output_format` |
| 组图模式 | `sequential_image_generation` |
| 最大组图数量 | `sequential_image_generation_options.max_images` |
| 流式返回 | `stream` |
| 联网搜索 | `tools: [{ "type": "web_search" }]` |
| AI 生成水印 | `watermark` |

`fast` 优化模式在 5.0 Lite 与 4.5 中禁用。5.0 Pro 会强制关闭组图、流式和联网搜索。

## 5. 返回结果

非流式响应读取 `data[].url` 或 `data[].b64_json`。组图结果全部进入 `imageUrls`，记录页用 2×2 缩略图展示前四张。

URL 在生成后 24 小时内有效，生产环境必须及时转存。流式响应按 SSE `data:` 事件解析；当前会等待请求结束后统一展示，后续可升级为逐张增量展示。

## 6. 鉴权与上线建议

```http
Authorization: Bearer <ARK_API_KEY>
Content-Type: application/json
```

浏览器直连会暴露长效 Key。正式部署请使用后端 BFF：前端只发送模型配置 ID、提示词和参考素材 ID，BFF 从密钥库取 Key 并代理请求。
