# 架构设计

## 1. 当前 MVP

```mermaid
flowchart LR
  U["操作者"] --> UI["Vue 3 创作台"]
  UI --> S["Pinia 工作区状态"]
  S --> PC["Prompt Compiler"]
  PC --> V["校验与授权门"]
  V -->|"Dry Run"| H["生成记录"]
  V -->|"真实生成"| A["统一 HTTP 适配层"]
  A --> G["用户配置的图像模型 API"]
  G --> H
  S --> LS["localStorage\n非密钥默认持久化"]
```

### 模块职责

| 模块 | 文件 | 职责 |
| --- | --- | --- |
| 页面外壳 | `src/App.vue` | 导航与视图切换 |
| 创作台 | `src/components/StudioView.vue` | 采集输入、展示配方与触发操作 |
| 提示词编译 | `src/services/promptCompiler.ts` | 纯函数编译与业务校验 |
| 供应商预设 | `src/data/providerPresets.ts` | 豆包、万相、Gemini、千帆、混元等一键方案 |
| 生成适配 | `src/services/generation.ts` | 厂商请求映射、SSE、异步轮询与组图解析 |
| 状态与持久化 | `src/stores/studio.ts` | 草稿、方案、模型、队列与脱敏导出 |
| 默认数据 | `src/data/defaults.ts` | 示例、预设与公开素材来源元数据 |

## 2. 关键数据流

### 提示词编译

`StudioDraft` 是唯一输入源。编译器输出 `CompiledPrompt`，同时包含完整正/负提示词和 `PromptSection[]`。UI 不自行拼接模型提示词，因此可以独立测试、复用到未来后端与批处理任务。

### 人物授权

当 `personMode !== off` 时，校验器要求：

1. `referenceImage` 非空；
2. `portraitAuthorized === true`。

这个校验同时作用于 Dry Run 和真实生成，避免只在按钮样式上做软提醒。

### 配置持久化

Store 深度监听草稿、供应商、方案与任务。写入前调用 `sanitizeProviders`：只有 `persistSecret=true` 的配置才保留 Key；工作区导出则无条件清空所有 Key。

## 3. 企业生产建议

```mermaid
flowchart LR
  B["Vue SPA"] -->|"用户令牌 + 配置 ID"| BFF["Image Generation BFF"]
  BFF --> IAM["IAM / RBAC"]
  BFF --> VAULT["Secret Vault"]
  BFF --> POLICY["合规与内容策略"]
  BFF --> QUEUE["任务队列"]
  QUEUE --> ADAPTERS["供应商适配器"]
  ADAPTERS --> MODELS["图像模型供应商"]
  QUEUE --> DB["任务与素材元数据"]
  DB --> AUDIT["审计与成本分析"]
```

生产后端应负责：

- 使用配置 ID 取代前端 API Key；
- 为每家供应商维护版本化请求/响应映射；
- 对参考图做加密存储、短期签名 URL 和生命周期清理；
- 执行租户隔离、RBAC、限流、配额、内容审核和审计；
- 将长任务变成异步队列，通过轮询、SSE 或 WebSocket 返回进度；
- 记录 prompt hash、模型版本、种子、费用与授权凭据引用，而不是复制敏感原文。

## 4. 决策记录

### ADR-001：提示词由纯函数编译

原因：可测试、可追溯、可迁移到后端；避免不同页面产生不同提示词。

### ADR-002：供应商采用统一 HTTP 配置而非绑定 SDK

原因：MVP 需要覆盖多个模型、私有网关和代理。代价是高级能力需要通过自定义 JSON 手工映射；正式版本应升级为版本化适配器。

### ADR-003：默认不提交第三方人物图片二进制

原因：搜索到的公开素材主要用于核验，版权和肖像授权范围不明确。仓库仅保留来源元数据和默认禁用候选项。

### ADR-004：前端路由使用轻量视图状态

当前只有五个工作区且无深链接要求，Pinia `view` 足够。若进入团队版、详情页或分享链接，再引入 Vue Router。
