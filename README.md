# 翻译（Lukit 官方生态插件）

为 [Lukit](https://github.com/taolito/lukit) 开发的极简双向自动翻译插件，基于最新 `@taolito/lukit-plugin-sdk`（v0.1.2）构建。

在 Lukit 顶部宿主搜索框中输入任意文字，下方即刻自动翻译为另一种语言；界面严格遵循 Fluent 2 / WinUI 3 设计语言，自动同步宿主深浅色模式与系统强调色。

## 界面预览

| 深色模式 · 输入即译 | 设置中心 · 引擎配置与开通教程 | 浅色模式 · 多引擎并行对比 |
| :---: | :---: | :---: |
| ![主界面深色模式](screenshots/preview-main-dark.png) | ![设置界面与密钥教程](screenshots/preview-settings.png) | ![浅色多引擎对比](screenshots/preview-multi-light.png) |

## 核心功能介绍

1. **极简宿主直输体验**：进入插件后直接在 Lukit 顶部输入框打字，防抖自动翻译；无多余弹窗干扰，支持一键复制、**隐藏并粘贴回原应用**（`window.hideAndPaste`）、语音朗读与「翻译剪贴板」。
2. **智能双向互译规则**：在设置中自由配置 **母语**（默认简体中文）与 **目标语言**（默认英语），支持 14 种常用语种。
   - 输入**母语** → 自动翻译为**目标语言**；
   - 输入**其他任意语言** → 自动翻译为**母语**；
   - 点击顶部方向胶囊可随时切换为固定方向，或一键互换母语与目标语言。
3. **13 款国内外翻译 API 全覆盖**：覆盖免密钥免费接口、国内大厂云翻译 API、国外专业翻译与 AI 大模型，支持单引擎极简显示或多引擎同时启用对比译文。
4. **内置 AK / SK 获取教程与一键连通性测试**：每一款需要密钥的 API 均在设置页内置分步开通教程、免费额度说明、官方控制台直达按钮与实时连通性测试。
5. **本地加密安全存储**：所有 AK / SK / API Key 均通过 Lukit 宿主 `sync.write` 自动使用 **AES-256-GCM** 加密保存，并支持随 WebDAV 配置同步。

## 支持的翻译 API 一览

| 分类 | 翻译引擎 | 费用与免费额度 | 所需配置 | 官方控制台 |
| :--- | :--- | :--- | :--- | :--- |
| **免费免密** | **Google 翻译（免费）** | 免费免密钥（默认启用） | 无需配置 | — |
| **免费免密** | **微软 Bing 翻译（免费）** | 免费免密钥、国内直连 | 无需配置 | — |
| **免费免密** | **MyMemory 翻译（免费）** | 5,000 字/天（填邮箱升至 5 万字/天） | 邮箱（可选） | — |
| **国内 API** | **百度翻译开放平台** | 个人标准版 5 万字/月、高级版 100 万字/月免费 | `APP ID` + `Secret Key` | [开发者控制台](https://fanyi-api.baidu.com/manage/developer) |
| **国内 API** | **有道智云翻译** | 新用户赠送 50 元体验金，按量付费 | `AppKey` + `AppSecret` | [有道智云控制台](https://ai.youdao.com/console/) |
| **国内 API** | **腾讯云机器翻译 TMT** | **500 万字符/月免费**，超出按量付费 | `SecretId (AK)` + `SecretKey (SK)` | [CAM 密钥管理](https://console.cloud.tencent.com/cam/capi) |
| **国内 API** | **阿里云机器翻译（通用版）** | **100 万字符/月免费**，超出 50 元/百万字 | `AccessKey ID (AK)` + `AccessKey Secret (SK)` | [RAM AccessKey 管理](https://ram.console.aliyun.com/manage/ak) |
| **国内 API** | **火山翻译（字节跳动）** | **200 万字符/月免费**，超出按量付费 | `AccessKey ID (AK)` + `SecretAccessKey (SK)` | [火山 IAM 密钥](https://console.volcengine.com/iam/keymanage/) |
| **国内 API** | **彩云小译** | 基础免费额度 / 按量付费（中英日） | `API Token` | [彩云开放平台](https://dashboard.caiyunapp.com/) |
| **国内 AI** | **DeepSeek AI 翻译** | 极低按量付费，国内直连 | `API Key` + 模型名 | [DeepSeek 开放平台](https://platform.deepseek.com/api_keys) |
| **国外专业** | **DeepL（Free / Pro）** | **50 万字符/月免费**，自动识别 `:fx` 密钥 | `Authentication Key` | [DeepL API](https://www.deepl.com/pro-api) |
| **国外专业** | **微软 Azure 翻译** | **F0 层永久 200 万字符/月免费**，国内直连 | `订阅密钥` + `Region` | [Azure Portal](https://portal.azure.com/) |
| **AI 通用** | **OpenAI / 兼容大模型** | 支持 OpenAI、通义千问、硅基流动、Kimi、OpenRouter 等 | `API Key` + `Base URL` + `Model` | [OpenAI API Keys](https://platform.openai.com/api-keys) |

## 开发与打包

```bash
# 安装依赖
npm install

# 本地开发并自动热重载注册到 Lukit
npm run dev

# 构建并打包可导入 Lukit 的 .zip 插件包（输出 SHA-256）
npm run pack
```

## 权限说明

- `clipboard.read` / `clipboard.write` / `window.hideAndPaste`：剪贴板翻译、一键复制译文与隐藏并粘贴回原窗口
- `sync.read` / `sync.write` / `fs.read` / `fs.write`：持久化语言偏好，并对敏感 AK/SK/API Key 自动执行 AES-256-GCM 加密
- `shell.openExternal`：在系统默认浏览器中打开各翻译服务商的官方密钥申请页面
- `http.fetch:<domain>`：仅允许访问已声明的 13 款翻译 API 与常见大模型兼容域名，由 Lukit Rust 网关代理请求，无跨域问题
