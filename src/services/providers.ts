import type { HttpFetchOptions, HttpFetchResult, LukitClient } from "@taolito/lukit-plugin-sdk";
import { hmacSha256Bytes, hmacSha256Hex, md5Hex, sha256Hex } from "./crypto";
import { getLanguageOption, mapLangCode, type LanguageCode } from "./language";
import type { ProviderCredentials, ProviderId } from "./storage";

export type ProviderCategory = "free" | "domestic" | "international";

export interface ProviderFieldSpec {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
  optional?: boolean;
  hint?: string;
}

export interface ProviderTutorial {
  freeQuota: string;
  consoleUrl: string;
  consoleLabel: string;
  steps: string[];
}

export interface ProviderMeta {
  id: ProviderId;
  name: string;
  shortName: string;
  category: ProviderCategory;
  badge: string;
  summary: string;
  requiresKey: boolean;
  fields: ProviderFieldSpec[];
  tutorial?: ProviderTutorial;
}

export interface TranslateResult {
  providerId: ProviderId;
  providerName: string;
  text: string;
  detectedSource?: string;
  elapsedMs: number;
  fallbackNotice?: string;
}

export const PROVIDERS: ProviderMeta[] = [
  // ==================== 免费免密钥 ====================
  {
    id: "google_free",
    name: "Google 翻译（免费）",
    shortName: "Google",
    category: "free",
    badge: "免密钥 · 免费",
    summary: "免配置开箱即用，支持 100+ 语种，译文流畅稳定（需可访问 Google 网络环境）。",
    requiresKey: false,
    fields: [],
  },
  {
    id: "bing_free",
    name: "微软 Bing 翻译（免费）",
    shortName: "Bing",
    category: "free",
    badge: "免密钥 · 国内直连",
    summary: "通过微软 Edge 内置免鉴权翻译接口直连调用，支持自动回退，国内直连可用。",
    requiresKey: false,
    fields: [],
  },
  {
    id: "mymemory_free",
    name: "MyMemory 翻译（免费）",
    shortName: "MyMemory",
    category: "free",
    badge: "免密钥 · 全球直连",
    summary: "欧盟支持的开源翻译记忆库，免密钥每日 5,000 字符；填写邮箱可免费提升至 50,000 字符/天。",
    requiresKey: false,
    fields: [
      {
        key: "email",
        label: "联系邮箱（可选）",
        placeholder: "example@domain.com（选填，提升每日免费额度）",
        optional: true,
      },
    ],
  },

  // ==================== 国内大厂 API ====================
  {
    id: "baidu",
    name: "百度翻译开放平台",
    shortName: "百度翻译",
    category: "domestic",
    badge: "国内 · 免费额度/付费",
    summary: "中文语境理解优秀，个人标准版每月享免费字符额度，需配置 APP ID 与密钥。",
    requiresKey: true,
    fields: [
      { key: "appId", label: "APP ID", placeholder: "在开发者控制台获取的 APP ID" },
      { key: "secretKey", label: "密钥 (Secret Key)", placeholder: "输入百度翻译密钥", secret: true },
    ],
    tutorial: {
      freeQuota: "个人实名认证后标准版每月免费 5 万字符，高级版每月免费 100 万字符。",
      consoleUrl: "https://fanyi-api.baidu.com/manage/developer",
      consoleLabel: "打开百度翻译开放平台",
      steps: [
        "点击上方按钮进入「百度翻译开放平台」，使用百度账号登录并完成个人实名认证。",
        "在「产品服务」中开通「通用文本翻译 API」（标准版或高级版均可）。",
        "进入「管理控制台 → 开发者信息」，即可看到您的 APP ID 和 密钥（Secret Key）。",
        "将 APP ID 与密钥粘贴到下方输入框并保存，点击「测试连通性」验证即可使用。",
      ],
    },
  },
  {
    id: "youdao",
    name: "有道智云翻译",
    shortName: "有道翻译",
    category: "domestic",
    badge: "国内 · 体验金/付费",
    summary: "词典与学术词汇精准度高，支持 v3 SHA-256 安全签名，新用户注册赠送体验金。",
    requiresKey: true,
    fields: [
      { key: "appKey", label: "应用 ID (AppKey)", placeholder: "输入有道智云应用 ID" },
      { key: "appSecret", label: "应用密钥 (AppSecret)", placeholder: "输入有道智云应用密钥", secret: true },
    ],
    tutorial: {
      freeQuota: "新注册开发者赠送 50 元体验金，之后按字符计费（约 48 元 / 百万字符）。",
      consoleUrl: "https://ai.youdao.com/console/",
      consoleLabel: "打开有道智云控制台",
      steps: [
        "打开「有道智云 AI 开放平台」并注册登录（首次登录可领取免费体验金）。",
        "在左侧菜单点击「业务指南 → 文本翻译」，开通「文本翻译服务」。",
        "进入「应用总览 → 创建应用」，接入方式选择「API」，并勾选绑定「文本翻译」服务。",
        "创建完成后在应用详情页复制「应用 ID (AppKey)」与「应用密钥 (AppSecret)」填入下方。",
      ],
    },
  },
  {
    id: "tencent",
    name: "腾讯云机器翻译（TMT）",
    shortName: "腾讯云 TMT",
    category: "domestic",
    badge: "国内 · 500万字/月免费",
    summary: "每月 500 万字符高额免费额度，采用官方 TC3-HMAC-SHA256 签名，稳定高速。",
    requiresKey: true,
    fields: [
      { key: "secretId", label: "SecretId (AK)", placeholder: "AKIDxxxxxxxxxxxxxxxx" },
      { key: "secretKey", label: "SecretKey (SK)", placeholder: "输入腾讯云 SecretKey", secret: true },
      { key: "region", label: "地域 Region", placeholder: "ap-beijing（默认）", optional: true },
    ],
    tutorial: {
      freeQuota: "每月赠送 500 万字符免费额度（超出后 58 元 / 百万字符，可在控制台关闭后付费防超额）。",
      consoleUrl: "https://console.cloud.tencent.com/cam/capi",
      consoleLabel: "打开腾讯云 API 密钥管理",
      steps: [
        "登录腾讯云控制台，搜索并进入「机器翻译 TMT」服务页面，点击「立即开通」。",
        "前往「访问管理 CAM → API 密钥管理」（建议新建子账号并仅授予 QcloudTMTFullAccess 权限）。",
        "点击「新建密钥」，妥善保存生成的 SecretId（AK）与 SecretKey（SK）。",
        "将 SecretId、SecretKey 填入下方（地域默认 ap-beijing 即可）并测试连通性。",
      ],
    },
  },
  {
    id: "aliyun",
    name: "阿里云机器翻译（通用版）",
    shortName: "阿里云翻译",
    category: "domestic",
    badge: "国内 · 100万字/月免费",
    summary: "阿里云官方通用版机器翻译，覆盖 200+ 语种，每月 100 万字符免费额度，采用官方 ACS3-HMAC-SHA256 签名。",
    requiresKey: true,
    fields: [
      { key: "accessKeyId", label: "AccessKey ID (AK)", placeholder: "LTAIxxxxxxxxxxxxxxxx" },
      { key: "accessKeySecret", label: "AccessKey Secret (SK)", placeholder: "输入阿里云 AccessKey Secret", secret: true },
    ],
    tutorial: {
      freeQuota: "通用版每月赠送 100 万字符免费额度（主账号与 RAM 子账号共享），超出后按 50 元 / 百万字符计费。",
      consoleUrl: "https://ram.console.aliyun.com/manage/ak",
      consoleLabel: "打开阿里云 AccessKey 管理",
      steps: [
        "登录阿里云控制台，搜索并进入「机器翻译」产品页，点击开通「通用版机器翻译」。",
        "前往「RAM 访问控制 → AccessKey 管理」（建议创建 RAM 子账号并授予 AliyunMTFullAccess 或 alimt:TranslateGeneral 权限）。",
        "点击「创建 AccessKey」，立即复制保存 AccessKey ID 与 AccessKey Secret。",
        "将 AK 与 SK 填入下方保存，点击「测试连通性」即可开始使用（插件已内置 OpenAPI V3 签名）。",
      ],
    },
  },
  {
    id: "volcengine",
    name: "火山翻译（字节跳动）",
    shortName: "火山翻译",
    category: "domestic",
    badge: "国内 · 200万字/月免费",
    summary: "字节跳动自研神经机器翻译，口语与互联网表达自然，每月 200 万字符免费额度。",
    requiresKey: true,
    fields: [
      { key: "accessKeyId", label: "AccessKey ID (AK)", placeholder: "AKLTxxxxxxxxxxxxxxxx" },
      { key: "secretAccessKey", label: "SecretAccessKey (SK)", placeholder: "输入火山引擎 SecretAccessKey", secret: true },
    ],
    tutorial: {
      freeQuota: "每月赠送 200 万字符免费额度，超出按量计费。",
      consoleUrl: "https://console.volcengine.com/iam/keymanage/",
      consoleLabel: "打开火山引擎密钥管理",
      steps: [
        "登录「火山引擎控制台」，搜索并开通「机器翻译」服务。",
        "进入「访问控制 IAM → API 访问密钥」，点击「新建密钥」。",
        "复制生成的 AccessKey ID（AK）和 SecretAccessKey（SK）。",
        "填入下方配置框保存即可（插件已内置火山 V4 HMAC-SHA256 签名）。",
      ],
    },
  },
  {
    id: "caiyun",
    name: "彩云小译 API",
    shortName: "彩云小译",
    category: "domestic",
    badge: "国内 · 免费额度/付费",
    summary: "专注中/英/日互译，文学与长句润色表现突出，仅需单个 Token 即可接入。",
    requiresKey: true,
    fields: [
      { key: "token", label: "API Token", placeholder: "输入彩云科技开放平台 Token", secret: true },
    ],
    tutorial: {
      freeQuota: "注册彩云科技开放平台创建「翻译」应用，可享基础免费额度或按量付费。",
      consoleUrl: "https://dashboard.caiyunapp.com/",
      consoleLabel: "打开彩云科技开放平台",
      steps: [
        "访问「彩云科技开放平台」并注册登录。",
        "在控制台点击「创建应用」，应用类型选择「翻译」。",
        "进入应用详情页复制专属「令牌 (Token)」。",
        "将 Token 粘贴至下方输入框保存（支持中、英、日自动互译）。",
      ],
    },
  },

  // ==================== 国外专业 & AI 大模型 ====================
  {
    id: "deepl",
    name: "DeepL 翻译（Free / Pro）",
    shortName: "DeepL",
    category: "international",
    badge: "国外 · 50万字/月免费",
    summary: "公认译文最地道自然，自动识别 Free（以 :fx 结尾）与 Pro 密钥端点。",
    requiresKey: true,
    fields: [
      { key: "apiKey", label: "Authentication Key", placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx:fx", secret: true },
    ],
    tutorial: {
      freeQuota: "DeepL API Free 套餐每月免费 50 万字符（需绑定外币卡做防滥用验证，不扣费）。",
      consoleUrl: "https://www.deepl.com/pro-api",
      consoleLabel: "打开 DeepL API 官网",
      steps: [
        "访问 DeepL API 官网，注册并选择「DeepL API Free」（免费）或「Pro」计划。",
        "登录账户后进入「Account → API Keys」页面。",
        "复制您的 Authentication Key（免费版密钥以 :fx 结尾，插件会自动匹配 Free 端点）。",
        "粘贴密钥到下方保存并测试即可。",
      ],
    },
  },
  {
    id: "azure",
    name: "微软 Azure 翻译（官方）",
    shortName: "Azure 翻译",
    category: "international",
    badge: "全球直连 · 200万字/月免费",
    summary: "企业级稳定 SLA，国内直连无需代理，F0 免费层每月 200 万字符。",
    requiresKey: true,
    fields: [
      { key: "apiKey", label: "订阅密钥 (Key 1 / Key 2)", placeholder: "输入 Azure Translator 密钥", secret: true },
      { key: "region", label: "资源位置 (Region)", placeholder: "eastasia / global", optional: true },
    ],
    tutorial: {
      freeQuota: "Azure Translator F0 定价层永久免费 200 万字符/月。",
      consoleUrl: "https://portal.azure.com/",
      consoleLabel: "打开 Azure Portal",
      steps: [
        "登录 Microsoft Azure Portal，搜索「翻译工具 / Translator」并点击「创建」。",
        "选择资源组与区域（如 eastasia），定价层选择「免费 F0（每月 200 万字符）」。",
        "部署完成后进入该资源，点击左侧「密钥和终结点」。",
        "复制「密钥 1」与「位置/区域」填入下方即可。",
      ],
    },
  },
  {
    id: "deepseek",
    name: "DeepSeek AI 翻译",
    shortName: "DeepSeek",
    category: "domestic",
    badge: "国内 AI · 极低按量付费",
    summary: "国产大模型语境理解极强，擅长技术文档、俚语与长句意译，国内直连。",
    requiresKey: true,
    fields: [
      { key: "apiKey", label: "API Key", placeholder: "sk-xxxxxxxxxxxxxxxx", secret: true },
      { key: "model", label: "模型名称", placeholder: "deepseek-chat（默认）", optional: true },
    ],
    tutorial: {
      freeQuota: "按 Token 计费，价格极低（约 1~2 元 / 百万 Token），支持微信/支付宝充值。",
      consoleUrl: "https://platform.deepseek.com/api_keys",
      consoleLabel: "打开 DeepSeek 开放平台",
      steps: [
        "访问「DeepSeek 开放平台」，使用手机号或微信登录。",
        "在左侧「充值」页少量充值（如 10 元即可使用极长时间）。",
        "进入「API keys」页面，点击「创建 API key」并立即复制保存。",
        "将 sk- 开头的密钥粘贴到下方，默认使用 deepseek-chat 模型。",
      ],
    },
  },
  {
    id: "openai",
    name: "OpenAI / 兼容大模型",
    shortName: "OpenAI / LLM",
    category: "international",
    badge: "AI 通用 · 支持中转/国产",
    summary: "支持 OpenAI、通义千问 DashScope、硅基流动、Kimi、OpenRouter 等兼容接口。",
    requiresKey: true,
    fields: [
      { key: "apiKey", label: "API Key", placeholder: "sk-xxxxxxxxxxxxxxxx", secret: true },
      {
        key: "baseUrl",
        label: "API Base URL",
        placeholder: "https://api.openai.com/v1",
        optional: true,
        hint: "支持 api.openai.com / dashscope.aliyuncs.com / api.siliconflow.cn / api.moonshot.cn / openrouter.ai",
      },
      { key: "model", label: "模型名称", placeholder: "gpt-4o-mini", optional: true },
    ],
    tutorial: {
      freeQuota: "支持 OpenAI 官方或兼容协议的国内平台（如硅基流动、通义千问、Moonshot 等，部分平台注册即送免费额度）。",
      consoleUrl: "https://platform.openai.com/api-keys",
      consoleLabel: "打开 OpenAI API Keys",
      steps: [
        "若使用 OpenAI 官方：登录 platform.openai.com，在 API Keys 页面生成新密钥。",
        "若使用国内兼容平台（无需代理）：如通义千问填写 https://dashscope.aliyuncs.com/compatible-mode/v1（模型 qwen-turbo），硅基流动填写 https://api.siliconflow.cn/v1（模型 Qwen/Qwen2.5-7B-Instruct）。",
        "将对应平台的 API Key、Base URL 与模型名填入下方保存。",
        "点击「测试连通性」确认返回译文即可。",
      ],
    },
  },
];

export function getProviderMeta(id: ProviderId): ProviderMeta {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];
}

export function isProviderConfigured(
  id: ProviderId,
  creds: ProviderCredentials
): boolean {
  const meta = getProviderMeta(id);
  if (!meta.requiresKey) return true;
  const entry = (creds[id] || {}) as Record<string, string | undefined>;
  return meta.fields
    .filter((f) => !f.optional)
    .every((f) => Boolean(entry[f.key]?.trim()));
}

/** 统一走 Lukit Rust 网关 http.fetch（无 CORS 限制），浏览器单独预览时降级到 window.fetch */
async function httpRequest(
  lukit: LukitClient,
  opts: HttpFetchOptions
): Promise<HttpFetchResult> {
  const inIframe = typeof window !== "undefined" && window.parent !== window;
  if (inIframe) {
    return lukit.http.fetch({
      timeoutMs: 15000,
      responseType: "text",
      ...opts,
    });
  }

  const res = await fetch(opts.url, {
    method: opts.method ?? "GET",
    headers: opts.headers,
    body:
      typeof opts.body === "string"
        ? opts.body
        : opts.body
          ? JSON.stringify(opts.body)
          : undefined,
  });
  const body = await res.text();
  const headers: Record<string, string> = {};
  res.headers.forEach((v, k) => {
    headers[k] = v;
  });
  return { ok: res.ok, status: res.status, headers, body, isBase64: false };
}

function parseJsonSafe<T>(body: string, providerName: string): T {
  const trimmed = body.trim();
  if (!trimmed) {
    throw new Error(`${providerName} 返回了空响应`);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(`${providerName} 返回了非 JSON 响应：${trimmed.slice(0, 120)}`);
  }
}

const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
};

// 缓存微软必应网页翻译鉴权上下文（IG / IID / key / token / Cookie，约 25 分钟有效）
interface BingWebAuth {
  baseUrl: string;
  ig: string;
  iid: string;
  key: string;
  token: string;
  cookie?: string;
  count: number;
  expiresAt: number;
}
let bingAuthCache: BingWebAuth | null = null;

// Google 端点限流冷却表（命中 429/403 后冷却 90 秒，自动切换其他端点）
const googleEndpointCooldown = new Map<string, number>();
const GOOGLE_COOLDOWN_MS = 90_000;

// 内存 LRU 翻译缓存（避免重复打字、回删或重开窗口重复请求触发限流）
interface CacheEntry {
  result: TranslateResult;
  expiresAt: number;
}
const translationCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_MAX_SIZE = 200;

function getCachedTranslation(key: string): TranslateResult | null {
  const hit = translationCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    translationCache.delete(key);
    return null;
  }
  translationCache.delete(key);
  translationCache.set(key, hit);
  return { ...hit.result, elapsedMs: 1 };
}

function setCachedTranslation(key: string, result: TranslateResult): void {
  if (translationCache.size >= CACHE_MAX_SIZE) {
    const oldestKey = translationCache.keys().next().value;
    if (oldestKey) translationCache.delete(oldestKey);
  }
  translationCache.set(key, { result, expiresAt: Date.now() + CACHE_TTL_MS });
}

function parseGoogleChromeResponse(body: string): { text: string; detectedSource?: string } | null {
  const data = parseJsonSafe<unknown>(body, "Google 翻译");
  if (!Array.isArray(data) || data.length === 0) return null;
  const first = data[0];
  if (typeof first === "string" && first.trim()) {
    return { text: first };
  }
  if (Array.isArray(first)) {
    const parts: string[] = [];
    let detectedSource: string | undefined;
    for (const item of data) {
      if (Array.isArray(item) && typeof item[0] === "string") {
        parts.push(item[0]);
        if (!detectedSource && typeof item[1] === "string") {
          detectedSource = item[1];
        }
      }
    }
    const merged = parts.join("");
    if (merged) return { text: merged, detectedSource };
  }
  return null;
}

function parseGoogleSingleResponse(body: string): { text: string; detectedSource?: string } | null {
  const data = parseJsonSafe<unknown[]>(body, "Google 翻译");
  const segments = Array.isArray(data[0]) ? (data[0] as unknown[][]) : [];
  const translated = segments
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
    .join("");
  if (!translated) return null;
  const detectedSource = typeof data[2] === "string" ? data[2] : undefined;
  return { text: translated, detectedSource };
}

async function translateGoogleFree(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode
): Promise<{ text: string; detectedSource?: string; fallbackNotice?: string }> {
  const tl = mapLangCode("google_free", targetLang);
  const q = encodeURIComponent(text);
  const tlEnc = encodeURIComponent(tl);

  const endpoints = [
    {
      id: "clients5_chrome",
      url: `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=${tlEnc}&q=${q}`,
      parse: parseGoogleChromeResponse,
    },
    {
      id: "googleapis_gtx",
      url: `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${tlEnc}&dt=t&q=${q}`,
      parse: parseGoogleSingleResponse,
    },
    {
      id: "google_com_gtx",
      url: `https://translate.google.com/translate_a/single?client=gtx&sl=auto&tl=${tlEnc}&dt=t&q=${q}`,
      parse: parseGoogleSingleResponse,
    },
    {
      id: "googleapis_chrome",
      url: `https://translate.googleapis.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=${tlEnc}&q=${q}`,
      parse: parseGoogleChromeResponse,
    },
  ];

  const now = Date.now();
  const ordered = [
    ...endpoints.filter((ep) => (googleEndpointCooldown.get(ep.id) ?? 0) <= now),
    ...endpoints.filter((ep) => (googleEndpointCooldown.get(ep.id) ?? 0) > now),
  ];

  let lastStatus = 0;
  let sawRateLimit = false;

  for (const ep of ordered) {
    try {
      const res = await httpRequest(lukit, {
        url: ep.url,
        method: "GET",
        headers: BROWSER_HEADERS,
        timeoutMs: 10000,
      });
      if (res.status === 429 || res.status === 403) {
        sawRateLimit = true;
        lastStatus = res.status;
        googleEndpointCooldown.set(ep.id, Date.now() + GOOGLE_COOLDOWN_MS);
        continue;
      }
      if (!res.ok) {
        lastStatus = res.status;
        continue;
      }
      const parsed = ep.parse(res.body);
      if (parsed?.text) {
        googleEndpointCooldown.delete(ep.id);
        return parsed;
      }
    } catch {
      // 单端点网络异常时继续尝试下一个端点
    }
  }

  if (sawRateLimit) {
    try {
      const fallback = await translateBingFree(lukit, text, targetLang);
      return {
        ...fallback,
        fallbackNotice: "Google 限流，已自动切换 Bing",
      };
    } catch {
      throw new Error(
        "Google 免费接口当前 IP 触发限流 (HTTP 429)，且备用接口暂不可用；请在设置中启用微软 Bing 或配置腾讯云/百度等 API 密钥"
      );
    }
  }

  throw new Error(
    lastStatus
      ? `Google 翻译请求失败 (HTTP ${lastStatus})`
      : "Google 翻译连接超时，请检查网络或切换国内直连引擎（如微软 Bing / 腾讯云）"
  );
}

function extractCookieHeader(headers: Record<string, string>): string | undefined {
  const raw = headers["set-cookie"] || headers["Set-Cookie"];
  if (!raw) return undefined;
  // 提取各 cookie 的 name=value 部分
  const pairs = raw
    .split(/,(?=\s*[A-Za-z0-9_.-]+=)/)
    .map((part) => part.split(";")[0]?.trim())
    .filter(Boolean);
  return pairs.length > 0 ? pairs.join("; ") : undefined;
}

async function fetchBingWebAuth(
  lukit: LukitClient,
  bases: string[]
): Promise<BingWebAuth> {
  let lastErr = "Bing 翻译获取网页鉴权失败";
  for (const baseUrl of bases) {
    try {
      const res = await httpRequest(lukit, {
        url: `${baseUrl}/translator`,
        method: "GET",
        headers: {
          ...BROWSER_HEADERS,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
        timeoutMs: 12000,
      });
      if (!res.ok || !res.body) {
        lastErr = `Bing 翻译页面请求失败 (HTTP ${res.status})`;
        continue;
      }
      const igMatch = res.body.match(/IG:"([A-Za-z0-9]+)"/);
      const iidMatch = res.body.match(/data-iid="([^"]+)"/);
      const abuseMatch = res.body.match(
        /params_AbusePreventionHelper\s*=\s*\[(\d+)\s*,\s*"([^"]+)"(?:\s*,\s*(\d+))?/
      );
      if (!igMatch || !abuseMatch) {
        lastErr = "Bing 翻译页面未解析到有效鉴权参数（可能触发了风控验证）";
        continue;
      }
      const ttlMs = abuseMatch[3] ? Math.min(Number(abuseMatch[3]) * 0.8, 25 * 60 * 1000) : 25 * 60 * 1000;
      return {
        baseUrl,
        ig: igMatch[1],
        iid: iidMatch?.[1] || "translator.5028",
        key: abuseMatch[1],
        token: abuseMatch[2],
        cookie: extractCookieHeader(res.headers),
        count: 0,
        expiresAt: Date.now() + Math.max(5 * 60 * 1000, ttlMs),
      };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  throw new Error(lastErr);
}

async function translateBingEdge(
  lukit: LukitClient,
  text: string,
  tl: string
): Promise<{ text: string; detectedSource?: string }> {
  const url = `https://edge.microsoft.com/translate/translatetext?from=&to=${encodeURIComponent(tl)}&isEnterpriseClient=false`;
  const payload = JSON.stringify([text]);

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await httpRequest(lukit, {
      url,
      method: "POST",
      headers: {
        ...BROWSER_HEADERS,
        "Content-Type": "application/json",
      },
      body: payload,
      timeoutMs: 12000,
    });

    if (res.status === 429 && attempt === 0) {
      await new Promise((r) => setTimeout(r, 600));
      continue;
    }
    if (!res.ok) {
      throw new Error(`Edge 翻译接口请求失败 (HTTP ${res.status})`);
    }
    const parsed = parseJsonSafe<
      Array<{
        detectedLanguage?: { language?: string };
        translations?: Array<{ text?: string }>;
      }>
    >(res.body, "Bing 翻译");

    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error("Bing 翻译返回格式异常");
    }
    const first = parsed[0];
    const translated = first?.translations?.[0]?.text;
    if (!translated) {
      throw new Error("Bing 翻译未返回有效译文");
    }
    return {
      text: translated,
      detectedSource: first?.detectedLanguage?.language,
    };
  }

  throw new Error("Bing 翻译请求限流，请稍后重试");
}

async function translateBingWebFallback(
  lukit: LukitClient,
  text: string,
  tl: string
): Promise<{ text: string; detectedSource?: string }> {
  const hostOrder = ["https://cn.bing.com", "https://www.bing.com"];

  for (let attempt = 0; attempt < 2; attempt++) {
    const now = Date.now();
    if (!bingAuthCache || bingAuthCache.expiresAt <= now) {
      const bases = attempt === 0 ? hostOrder : [...hostOrder].reverse();
      bingAuthCache = await fetchBingWebAuth(lukit, bases);
    }

    const auth = bingAuthCache;
    auth.count += 1;
    const url = `${auth.baseUrl}/ttranslatev3?isVertical=1&IG=${encodeURIComponent(auth.ig)}&IID=${encodeURIComponent(`${auth.iid}.${auth.count}`)}`;
    const body = new URLSearchParams({
      fromLang: "auto-detect",
      text,
      to: tl,
      token: auth.token,
      key: auth.key,
      tryFetchingGenderDebiasedTranslations: "true",
    }).toString();

    const headers: Record<string, string> = {
      ...BROWSER_HEADERS,
      "Content-Type": "application/x-www-form-urlencoded",
      Origin: auth.baseUrl,
      Referer: `${auth.baseUrl}/translator`,
    };
    if (auth.cookie) {
      headers.Cookie = auth.cookie;
    }

    const res = await httpRequest(lukit, {
      url,
      method: "POST",
      headers,
      body,
      timeoutMs: 12000,
    });

    if (res.status === 401 || res.status === 403 || res.status === 404) {
      bingAuthCache = null;
      if (attempt === 0) continue;
      throw new Error(`Bing 翻译请求失败 (HTTP ${res.status})`);
    }
    if (!res.ok || !res.body.trim()) {
      bingAuthCache = null;
      if (attempt === 0) continue;
      throw new Error(
        res.ok
          ? "Bing 翻译网页接口返回空响应（可能触发风控或区域跳转）"
          : `Bing 翻译请求失败 (HTTP ${res.status})`
      );
    }

    const parsed = parseJsonSafe<unknown>(res.body, "Bing 翻译");
    if (!Array.isArray(parsed)) {
      const errObj = parsed as { statusCode?: number; errorMessage?: string; ShowCaptcha?: boolean };
      bingAuthCache = null;
      if (attempt === 0) continue;
      if (errObj.ShowCaptcha) {
        throw new Error("Bing 翻译触发了人机验证，请稍后重试或切换其他翻译引擎");
      }
      throw new Error(
        errObj.errorMessage || `Bing 翻译返回异常状态 (${errObj.statusCode ?? "unknown"})`
      );
    }

    const first = parsed[0] as {
      detectedLanguage?: { language?: string };
      translations?: Array<{ text?: string }>;
    };
    const translated = first?.translations?.[0]?.text;
    if (!translated) {
      throw new Error("Bing 翻译未返回有效译文");
    }
    return {
      text: translated,
      detectedSource: first?.detectedLanguage?.language,
    };
  }

  throw new Error("Bing 翻译请求失败，请稍后重试");
}

async function translateBingFree(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode
): Promise<{ text: string; detectedSource?: string }> {
  const tl = mapLangCode("bing_free", targetLang);
  try {
    return await translateBingEdge(lukit, text, tl);
  } catch (edgeErr) {
    try {
      return await translateBingWebFallback(lukit, text, tl);
    } catch {
      throw edgeErr instanceof Error ? edgeErr : new Error(String(edgeErr));
    }
  }
}

async function translateMyMemory(
  lukit: LukitClient,
  text: string,
  sourceLang: LanguageCode,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<{ text: string; detectedSource?: string }> {
  const sl = mapLangCode("mymemory_free", sourceLang);
  const tl = mapLangCode("mymemory_free", targetLang);
  const email = creds.mymemory_free?.email?.trim();
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${sl}|${tl}`)}${email ? `&de=${encodeURIComponent(email)}` : ""}`;
  const res = await httpRequest(lukit, { url, method: "GET" });
  if (!res.ok) {
    throw new Error(`MyMemory 请求失败 (HTTP ${res.status})`);
  }
  const data = parseJsonSafe<{
    responseStatus?: number;
    responseDetails?: string;
    responseData?: { translatedText?: string };
  }>(res.body, "MyMemory");

  if (data.responseStatus && data.responseStatus !== 200) {
    throw new Error(data.responseDetails || `MyMemory 返回错误码 ${data.responseStatus}`);
  }
  const translated = data.responseData?.translatedText;
  if (!translated) {
    throw new Error("MyMemory 未返回有效译文");
  }
  return { text: translated, detectedSource: sl };
}

async function translateBaidu(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<{ text: string; detectedSource?: string }> {
  const appId = creds.baidu?.appId?.trim();
  const secretKey = creds.baidu?.secretKey?.trim();
  if (!appId || !secretKey) {
    throw new Error("请先在设置中配置百度翻译 APP ID 与密钥");
  }
  const salt = String(Date.now());
  const sign = md5Hex(appId + text + salt + secretKey);
  const to = mapLangCode("baidu", targetLang);
  const body = new URLSearchParams({
    q: text,
    from: "auto",
    to,
    appid: appId,
    salt,
    sign,
  }).toString();

  const res = await httpRequest(lukit, {
    url: "https://fanyi-api.baidu.com/api/trans/vip/translate",
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    throw new Error(`百度翻译请求失败 (HTTP ${res.status})`);
  }
  const data = parseJsonSafe<{
    error_code?: string;
    error_msg?: string;
    from?: string;
    trans_result?: Array<{ dst: string }>;
  }>(res.body, "百度翻译");

  if (data.error_code) {
    throw new Error(`百度翻译错误 (${data.error_code}): ${data.error_msg || "请检查密钥或额度"}`);
  }
  const translated = (data.trans_result || []).map((item) => item.dst).join("\n");
  if (!translated) {
    throw new Error("百度翻译未返回有效译文");
  }
  return { text: translated, detectedSource: data.from };
}

async function translateYoudao(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<{ text: string; detectedSource?: string }> {
  const appKey = creds.youdao?.appKey?.trim();
  const appSecret = creds.youdao?.appSecret?.trim();
  if (!appKey || !appSecret) {
    throw new Error("请先在设置中配置有道智云 AppKey 与 AppSecret");
  }
  const salt = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const curtime = String(Math.floor(Date.now() / 1000));
  const input =
    text.length <= 20
      ? text
      : `${text.slice(0, 10)}${text.length}${text.slice(-10)}`;
  const sign = await sha256Hex(`${appKey}${input}${salt}${curtime}${appSecret}`);
  const to = mapLangCode("youdao", targetLang);

  const body = new URLSearchParams({
    q: text,
    from: "auto",
    to,
    appKey,
    salt,
    sign,
    signType: "v3",
    curtime,
  }).toString();

  const res = await httpRequest(lukit, {
    url: "https://openapi.youdao.com/api",
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    throw new Error(`有道翻译请求失败 (HTTP ${res.status})`);
  }
  const data = parseJsonSafe<{
    errorCode?: string;
    translation?: string[];
    l?: string;
  }>(res.body, "有道翻译");

  if (data.errorCode && data.errorCode !== "0") {
    throw new Error(`有道翻译错误码 ${data.errorCode}，请检查 AppKey/AppSecret 或余额`);
  }
  const translated = (data.translation || []).join("\n");
  if (!translated) {
    throw new Error("有道翻译未返回有效译文");
  }
  const detectedSource = data.l?.split("2")[0];
  return { text: translated, detectedSource };
}

async function translateTencent(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<{ text: string; detectedSource?: string }> {
  const secretId = creds.tencent?.secretId?.trim();
  const secretKey = creds.tencent?.secretKey?.trim();
  const region = creds.tencent?.region?.trim() || "ap-beijing";
  if (!secretId || !secretKey) {
    throw new Error("请先在设置中配置腾讯云 SecretId 与 SecretKey");
  }

  const host = "tmt.tencentcloudapi.com";
  const service = "tmt";
  const action = "TextTranslate";
  const version = "2018-03-21";
  const timestamp = Math.floor(Date.now() / 1000);
  const date = new Date(timestamp * 1000).toISOString().slice(0, 10);

  const payloadObj = {
    SourceText: text,
    Source: "auto",
    Target: mapLangCode("tencent", targetLang),
    ProjectId: 0,
  };
  const payload = JSON.stringify(payloadObj);
  const hashedPayload = await sha256Hex(payload);

  const contentType = "application/json; charset=utf-8";
  const canonicalHeaders = `content-type:${contentType}\nhost:${host}\nx-tc-action:${action.toLowerCase()}\n`;
  const signedHeaders = "content-type;host;x-tc-action";
  const canonicalRequest = [
    "POST",
    "/",
    "",
    canonicalHeaders,
    signedHeaders,
    hashedPayload,
  ].join("\n");

  const credentialScope = `${date}/${service}/tc3_request`;
  const hashedCanonicalRequest = await sha256Hex(canonicalRequest);
  const stringToSign = [
    "TC3-HMAC-SHA256",
    String(timestamp),
    credentialScope,
    hashedCanonicalRequest,
  ].join("\n");

  const secretDate = await hmacSha256Bytes(`TC3${secretKey}`, date);
  const secretService = await hmacSha256Bytes(secretDate, service);
  const secretSigning = await hmacSha256Bytes(secretService, "tc3_request");
  const signature = await hmacSha256Hex(secretSigning, stringToSign);

  const authorization = `TC3-HMAC-SHA256 Credential=${secretId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await httpRequest(lukit, {
    url: `https://${host}/`,
    method: "POST",
    headers: {
      Authorization: authorization,
      "Content-Type": contentType,
      "X-TC-Action": action,
      "X-TC-Timestamp": String(timestamp),
      "X-TC-Version": version,
      "X-TC-Region": region,
    },
    body: payload,
  });

  if (!res.ok) {
    throw new Error(`腾讯云翻译请求失败 (HTTP ${res.status})`);
  }
  const data = parseJsonSafe<{
    Response?: {
      TargetText?: string;
      Source?: string;
      Error?: { Code?: string; Message?: string };
    };
  }>(res.body, "腾讯云翻译");

  if (data.Response?.Error) {
    throw new Error(
      `腾讯云错误 (${data.Response.Error.Code}): ${data.Response.Error.Message}`
    );
  }
  const translated = data.Response?.TargetText;
  if (!translated) {
    throw new Error("腾讯云翻译未返回有效译文");
  }
  return { text: translated, detectedSource: data.Response?.Source };
}

async function translateAliyun(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<{ text: string; detectedSource?: string }> {
  const accessKeyId = creds.aliyun?.accessKeyId?.trim();
  const accessKeySecret = creds.aliyun?.accessKeySecret?.trim();
  if (!accessKeyId || !accessKeySecret) {
    throw new Error("请先在设置中配置阿里云 AccessKey ID 与 AccessKey Secret");
  }

  const host = "mt.aliyuncs.com";
  const action = "TranslateGeneral";
  const version = "2018-10-12";
  const contentType = "application/x-www-form-urlencoded";
  const xAcsDate = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const nonce = `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}${Math.random().toString(16).slice(2)}`.slice(0, 32);

  const body = new URLSearchParams({
    FormatType: "text",
    SourceLanguage: "auto",
    TargetLanguage: mapLangCode("aliyun", targetLang),
    SourceText: text,
    Scene: "general",
  }).toString();

  const hashedPayload = await sha256Hex(body);
  const signedHeaders =
    "content-type;host;x-acs-action;x-acs-content-sha256;x-acs-date;x-acs-signature-nonce;x-acs-version";
  const canonicalHeaders = [
    `content-type:${contentType}`,
    `host:${host}`,
    `x-acs-action:${action}`,
    `x-acs-content-sha256:${hashedPayload}`,
    `x-acs-date:${xAcsDate}`,
    `x-acs-signature-nonce:${nonce}`,
    `x-acs-version:${version}`,
    "",
  ].join("\n");

  const canonicalRequest = [
    "POST",
    "/",
    "",
    canonicalHeaders,
    signedHeaders,
    hashedPayload,
  ].join("\n");

  const hashedCanonicalRequest = await sha256Hex(canonicalRequest);
  const stringToSign = `ACS3-HMAC-SHA256\n${hashedCanonicalRequest}`;
  const signature = await hmacSha256Hex(accessKeySecret, stringToSign);
  const authorization = `ACS3-HMAC-SHA256 Credential=${accessKeyId},SignedHeaders=${signedHeaders},Signature=${signature}`;

  const res = await httpRequest(lukit, {
    url: `https://${host}/`,
    method: "POST",
    headers: {
      "Content-Type": contentType,
      "x-acs-action": action,
      "x-acs-version": version,
      "x-acs-date": xAcsDate,
      "x-acs-signature-nonce": nonce,
      "x-acs-content-sha256": hashedPayload,
      Authorization: authorization,
    },
    body,
  });

  const data = parseJsonSafe<{
    Code?: string | number;
    Message?: string;
    Data?: {
      Translated?: string;
      DetectedLanguage?: string;
      WordCount?: string;
    };
  }>(res.body, "阿里云翻译");

  if (data.Code !== undefined && String(data.Code) !== "200") {
    throw new Error(
      `阿里云翻译错误 (${data.Code}): ${data.Message || "请检查 AccessKey 权限或服务开通状态"}`
    );
  }
  if (!res.ok) {
    throw new Error(`阿里云翻译请求失败 (HTTP ${res.status})`);
  }
  const translated = data.Data?.Translated;
  if (!translated) {
    throw new Error("阿里云翻译未返回有效译文");
  }
  return {
    text: translated,
    detectedSource: data.Data?.DetectedLanguage,
  };
}

async function translateVolcengine(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<{ text: string; detectedSource?: string }> {
  const accessKeyId = creds.volcengine?.accessKeyId?.trim();
  const secretAccessKey = creds.volcengine?.secretAccessKey?.trim();
  if (!accessKeyId || !secretAccessKey) {
    throw new Error("请先在设置中配置火山翻译 AccessKey ID 与 SecretAccessKey");
  }

  const host = "translate.volcengineapi.com";
  const region = "cn-north-1";
  const service = "translate";
  const query = "Action=TranslateText&Version=2020-06-01";
  const now = new Date();
  const xDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const shortDate = xDate.slice(0, 8);

  const payload = JSON.stringify({
    TargetLanguage: mapLangCode("volcengine", targetLang),
    TextList: [text],
  });
  const bodyHash = await sha256Hex(payload);

  const contentType = "application/json";
  const signedHeaders = "content-type;host;x-content-sha256;x-date";
  const canonicalHeaders = [
    `content-type:${contentType}`,
    `host:${host}`,
    `x-content-sha256:${bodyHash}`,
    `x-date:${xDate}`,
    "",
  ].join("\n");

  const canonicalRequest = [
    "POST",
    "/",
    query,
    canonicalHeaders,
    signedHeaders,
    bodyHash,
  ].join("\n");

  const credentialScope = `${shortDate}/${region}/${service}/request`;
  const canonicalHash = await sha256Hex(canonicalRequest);
  const stringToSign = [
    "HMAC-SHA256",
    xDate,
    credentialScope,
    canonicalHash,
  ].join("\n");

  const kDate = await hmacSha256Bytes(secretAccessKey, shortDate);
  const kRegion = await hmacSha256Bytes(kDate, region);
  const kService = await hmacSha256Bytes(kRegion, service);
  const kSigning = await hmacSha256Bytes(kService, "request");
  const signature = await hmacSha256Hex(kSigning, stringToSign);

  const authorization = `HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await httpRequest(lukit, {
    url: `https://${host}/?${query}`,
    method: "POST",
    headers: {
      "Content-Type": contentType,
      "X-Date": xDate,
      "X-Content-Sha256": bodyHash,
      Authorization: authorization,
    },
    body: payload,
  });

  const data = parseJsonSafe<{
    TranslationList?: Array<{
      Translation?: string;
      DetectedSourceLanguage?: string;
    }>;
    ResponseMetadata?: { Error?: { Code?: string; Message?: string } };
  }>(res.body, "火山翻译");

  if (data.ResponseMetadata?.Error) {
    throw new Error(
      `火山翻译错误 (${data.ResponseMetadata.Error.Code}): ${data.ResponseMetadata.Error.Message}`
    );
  }
  if (!res.ok) {
    throw new Error(`火山翻译请求失败 (HTTP ${res.status})`);
  }
  const item = data.TranslationList?.[0];
  if (!item?.Translation) {
    throw new Error("火山翻译未返回有效译文");
  }
  return {
    text: item.Translation,
    detectedSource: item.DetectedSourceLanguage,
  };
}

async function translateCaiyun(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<{ text: string; detectedSource?: string }> {
  const token = creds.caiyun?.token?.trim();
  if (!token) {
    throw new Error("请先在设置中配置彩云小译 Token");
  }
  const to = mapLangCode("caiyun", targetLang);
  const res = await httpRequest(lukit, {
    url: "https://api.interpreter.caiyunai.com/v1/translator",
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-authorization": `token ${token}`,
    },
    body: JSON.stringify({
      source: [text],
      trans_type: `auto2${to}`,
      request_id: "lukit-translate",
      detect: true,
    }),
  });
  const data = parseJsonSafe<{
    target?: string[];
    message?: string;
  }>(res.body, "彩云小译");
  if (!res.ok) {
    throw new Error(data.message ? `彩云小译错误 (HTTP ${res.status}): ${data.message}` : `彩云小译请求失败 (HTTP ${res.status})`);
  }

  if (!data.target?.[0]) {
    throw new Error(data.message || "彩云小译未返回有效译文");
  }
  return { text: data.target[0] };
}

async function translateDeepL(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<{ text: string; detectedSource?: string }> {
  const apiKey = creds.deepl?.apiKey?.trim();
  if (!apiKey) {
    throw new Error("请先在设置中配置 DeepL Authentication Key");
  }
  const endpoint = apiKey.endsWith(":fx")
    ? "https://api-free.deepl.com/v2/translate"
    : "https://api.deepl.com/v2/translate";
  const res = await httpRequest(lukit, {
    url: endpoint,
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: [text],
      target_lang: mapLangCode("deepl", targetLang),
    }),
  });
  if (!res.ok) {
    throw new Error(`DeepL 请求失败 (HTTP ${res.status})，请检查密钥与额度`);
  }
  const data = parseJsonSafe<{
    translations?: Array<{ text?: string; detected_source_language?: string }>;
  }>(res.body, "DeepL");

  const item = data.translations?.[0];
  if (!item?.text) {
    throw new Error("DeepL 未返回有效译文");
  }
  return {
    text: item.text,
    detectedSource: item.detected_source_language?.toLowerCase(),
  };
}

async function translateAzure(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<{ text: string; detectedSource?: string }> {
  const apiKey = creds.azure?.apiKey?.trim();
  const region = creds.azure?.region?.trim() || "eastasia";
  if (!apiKey) {
    throw new Error("请先在设置中配置 Azure 翻译订阅密钥");
  }
  const to = mapLangCode("azure", targetLang);
  const res = await httpRequest(lukit, {
    url: `https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=${encodeURIComponent(to)}`,
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": apiKey,
      "Ocp-Apim-Subscription-Region": region,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([{ Text: text }]),
  });
  if (!res.ok) {
    throw new Error(`Azure 翻译请求失败 (HTTP ${res.status})，请检查密钥与区域`);
  }
  const data = parseJsonSafe<
    Array<{
      detectedLanguage?: { language?: string };
      translations?: Array<{ text?: string }>;
    }>
  >(res.body, "Azure 翻译");

  const translated = data[0]?.translations?.[0]?.text;
  if (!translated) {
    throw new Error("Azure 翻译未返回有效译文");
  }
  return {
    text: translated,
    detectedSource: data[0]?.detectedLanguage?.language,
  };
}

async function translateOpenAICompatible(
  lukit: LukitClient,
  text: string,
  targetLang: LanguageCode,
  opts: { apiKey: string; baseUrl: string; model: string; label: string }
): Promise<{ text: string; detectedSource?: string }> {
  const langName = getLanguageOption(targetLang).englishName;
  const endpoint = `${opts.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const res = await httpRequest(lukit, {
    url: endpoint,
    method: "POST",
    headers: {
      Authorization: `Bearer ${opts.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: opts.model,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: `You are a professional translator. Translate the user's text naturally and accurately into ${langName}. Output ONLY the translated text without explanations, quotes, or prefixes.`,
        },
        {
          role: "user",
          content: text,
        },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`${opts.label} 请求失败 (HTTP ${res.status})`);
  }
  const data = parseJsonSafe<{
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  }>(res.body, opts.label);

  if (data.error?.message) {
    throw new Error(`${opts.label} 错误: ${data.error.message}`);
  }
  const translated = data.choices?.[0]?.message?.content?.trim();
  if (!translated) {
    throw new Error(`${opts.label} 未返回有效译文`);
  }
  return { text: translated };
}

export async function translateWithProvider(
  lukit: LukitClient,
  providerId: ProviderId,
  text: string,
  sourceLang: LanguageCode,
  targetLang: LanguageCode,
  creds: ProviderCredentials
): Promise<TranslateResult> {
  const cacheKey = `${providerId}|${sourceLang}|${targetLang}|${text}`;
  const cached = getCachedTranslation(cacheKey);
  if (cached) {
    return cached;
  }

  const start = performance.now();
  const meta = getProviderMeta(providerId);
  let out: { text: string; detectedSource?: string; fallbackNotice?: string };

  switch (providerId) {
    case "google_free":
      out = await translateGoogleFree(lukit, text, targetLang);
      break;
    case "bing_free":
      out = await translateBingFree(lukit, text, targetLang);
      break;
    case "mymemory_free":
      out = await translateMyMemory(lukit, text, sourceLang, targetLang, creds);
      break;
    case "baidu":
      out = await translateBaidu(lukit, text, targetLang, creds);
      break;
    case "youdao":
      out = await translateYoudao(lukit, text, targetLang, creds);
      break;
    case "tencent":
      out = await translateTencent(lukit, text, targetLang, creds);
      break;
    case "aliyun":
      out = await translateAliyun(lukit, text, targetLang, creds);
      break;
    case "volcengine":
      out = await translateVolcengine(lukit, text, targetLang, creds);
      break;
    case "caiyun":
      out = await translateCaiyun(lukit, text, targetLang, creds);
      break;
    case "deepl":
      out = await translateDeepL(lukit, text, targetLang, creds);
      break;
    case "azure":
      out = await translateAzure(lukit, text, targetLang, creds);
      break;
    case "deepseek": {
      const apiKey = creds.deepseek?.apiKey?.trim();
      if (!apiKey) {
        throw new Error("请先在设置中配置 DeepSeek API Key");
      }
      out = await translateOpenAICompatible(lukit, text, targetLang, {
        apiKey,
        baseUrl: "https://api.deepseek.com",
        model: creds.deepseek?.model?.trim() || "deepseek-chat",
        label: "DeepSeek",
      });
      break;
    }
    case "openai": {
      const apiKey = creds.openai?.apiKey?.trim();
      if (!apiKey) {
        throw new Error("请先在设置中配置 OpenAI / 兼容接口 API Key");
      }
      out = await translateOpenAICompatible(lukit, text, targetLang, {
        apiKey,
        baseUrl: creds.openai?.baseUrl?.trim() || "https://api.openai.com/v1",
        model: creds.openai?.model?.trim() || "gpt-4o-mini",
        label: "OpenAI",
      });
      break;
    }
    default:
      throw new Error(`未知翻译引擎：${String(providerId)}`);
  }

  const result: TranslateResult = {
    providerId,
    providerName: meta.shortName,
    text: out.text,
    detectedSource: out.detectedSource,
    elapsedMs: Math.max(1, Math.round(performance.now() - start)),
    fallbackNotice: out.fallbackNotice,
  };
  setCachedTranslation(cacheKey, result);
  return result;
}
