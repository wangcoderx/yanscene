# 谐影 YanScene

面向考研英语视觉记忆内容的 Vue 3 生图控制台。它把「英文单词 → 中文谐音 → 记忆桥 → 场景导演 → 人物/风格配置」编译为可追溯提示词，再通过用户配置的图像模型 API 发起生成。

默认示例：`clap` 的原义是「鼓掌欢迎」，谐音联想为「客来铺」，画面是一家店铺刚来客人、店员鼓掌欢迎的真实场景。

## 已实现

- 结构化单词、原义、谐音、记忆桥、场景和动作编辑；
- 真实摄影、漫画、黏土、教材版画四种视觉预设；
- 搞怪/写实强度、画幅比例、文字策略和负面提示词；
- 人物不上镜、本人上传、授权素材库三种模式；
- 肖像授权硬拦截与「头大身子小」友善夸张配置；
- 提示词配方追溯、原文预览、复制和 Dry Run；
- 豆包 Seedream 5.0 Pro/Lite、4.5、4.0 深度参数与能力约束；
- 豆包、通义万相、Gemini、百度千帆、腾讯混元、OpenAI-compatible 一键切换；
- 多模型端点、Key、自定义请求头和请求体覆写；
- 方案库、生成记录、工作区导出与本地持久化；
- 授权素材与合规说明；
- 单元测试、类型检查、生产构建和 1440/1024 浏览器验收。

## 快速开始

```bash
npm install
npm run dev
```

打开终端显示的本地地址。首次使用可以直接点击「Dry Run」，它不会向外部 API 发送数据。

```bash
npm test
npm run build
```

## 模型接入

在「模型接入」中可以创建多个供应商配置；也可以复制 `public/config/providers.example.json` 为 `public/config/providers.json`，一次性配置多个端点。真实 Key 不建议写进该文件，因为它会被浏览器下载；企业环境应只配置后端网关地址，Key 留在服务端。

应用会按厂商生成不同请求：豆包使用原生 `images/generations` 参数，Gemini 使用 `generateContent`，万相提交异步任务并轮询；兼容与自定义方案使用以下通用请求：

```json
{
  "model": "your-image-model",
  "prompt": "compiled prompt",
  "negative_prompt": "...",
  "size": "1152x864",
  "n": 1,
  "image": "optional URL, Data URL or array"
}
```

用「专家模式」中的请求头与请求体 JSON 覆写处理网关差异。响应会识别常见 URL、Base64、Gemini inlineData、万相异步结果和豆包组图。生产环境应把请求地址配置成自有后端网关，不应在浏览器保存长期密钥。

## 文档导航

- [产品需求文档](docs/PRD.md)
- [架构设计](docs/ARCHITECTURE.md)
- [API 配置指南](docs/API_CONFIGURATION.md)
- [豆包 Seedream 深度配置](docs/DOUBAO_CONFIGURATION.md)
- [安全与合规](docs/SECURITY.md)
- [产品事实与素材来源](docs/product-facts.md)
- [设计规格](docs/design-spec.md)
- [设计方向探索](design-demos/README.md)

## 目录

```text
src/
  components/       页面与业务组件
  data/             默认方案与素材元数据
  services/         提示词编译、校验与 API 适配
  stores/           Pinia 工作区状态与持久化
design-demos/       三套独立视觉探索
docs/               企业级产品、架构、安全和配置文档
```

## 安全提示

公开照片不等于可自由商用。人物参考图发送给第三方模型前，操作者必须确认已取得肖像与素材授权。公开版本不预置第三方人物照片或链接；详情见 [安全与合规](docs/SECURITY.md)。

## 当前边界

- 这是可运行的前端 MVP，未包含账号系统、服务端密钥托管、数据库、计费和真实供应商 SDK。
- 各模型供应商参数会变化，企业接入应通过后端网关做稳定字段映射。
- 浏览器 `localStorage` 不是密钥库；「持久化密钥」只供受控的本地开发环境使用。
