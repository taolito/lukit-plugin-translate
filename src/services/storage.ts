import type { LukitClient } from "@taolito/lukit-plugin-sdk";
import type { LanguageCode } from "./language";

export type ProviderId =
  | "google_free"
  | "bing_free"
  | "mymemory_free"
  | "baidu"
  | "youdao"
  | "tencent"
  | "aliyun"
  | "volcengine"
  | "caiyun"
  | "deepl"
  | "azure"
  | "deepseek"
  | "openai";

export interface ProviderCredentials {
  google_free?: Record<string, never>;
  bing_free?: Record<string, never>;
  mymemory_free?: {
    email?: string;
  };
  baidu?: {
    appId?: string;
    secretKey?: string;
  };
  youdao?: {
    appKey?: string;
    appSecret?: string;
  };
  tencent?: {
    secretId?: string;
    secretKey?: string;
    region?: string;
  };
  aliyun?: {
    accessKeyId?: string;
    accessKeySecret?: string;
  };
  volcengine?: {
    accessKeyId?: string;
    secretAccessKey?: string;
  };
  caiyun?: {
    token?: string;
  };
  deepl?: {
    apiKey?: string;
  };
  azure?: {
    apiKey?: string;
    region?: string;
  };
  deepseek?: {
    apiKey?: string;
    model?: string;
  };
  openai?: {
    apiKey?: string;
    baseUrl?: string;
    model?: string;
  };
}

export interface TranslateSettings {
  nativeLang: LanguageCode;
  targetLang: LanguageCode;
  enabledProviders: ProviderId[];
  debounceMs: number;
  autoCopyFirst: boolean;
  credentials: ProviderCredentials;
}

export const DEFAULT_SETTINGS: TranslateSettings = {
  nativeLang: "zh-CN",
  targetLang: "en",
  enabledProviders: ["google_free"],
  debounceMs: 480,
  autoCopyFirst: false,
  credentials: {
    tencent: { region: "ap-beijing" },
    azure: { region: "eastasia" },
    deepseek: { model: "deepseek-chat" },
    openai: {
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
    },
  },
};

export const LOCAL_STORAGE_KEY = "lukit-plugin-translate:settings:v1";

/** 参与宿主 AES-256-GCM 同步加密的敏感密钥字段路径 */
const SECRET_FIELDS = [
  "credentials.baidu.secretKey",
  "credentials.youdao.appSecret",
  "credentials.tencent.secretKey",
  "credentials.aliyun.accessKeySecret",
  "credentials.volcengine.secretAccessKey",
  "credentials.caiyun.token",
  "credentials.deepl.apiKey",
  "credentials.azure.apiKey",
  "credentials.deepseek.apiKey",
  "credentials.openai.apiKey",
];

function mergeSettings(raw: Partial<TranslateSettings> | null | undefined): TranslateSettings {
  if (!raw || typeof raw !== "object") {
    return structuredClone(DEFAULT_SETTINGS);
  }
  const enabled = Array.isArray(raw.enabledProviders) && raw.enabledProviders.length > 0
    ? (raw.enabledProviders as ProviderId[])
    : DEFAULT_SETTINGS.enabledProviders;

  return {
    nativeLang: (raw.nativeLang as LanguageCode) || DEFAULT_SETTINGS.nativeLang,
    targetLang: (raw.targetLang as LanguageCode) || DEFAULT_SETTINGS.targetLang,
    enabledProviders: enabled,
    debounceMs:
      typeof raw.debounceMs === "number" && raw.debounceMs >= 100 && raw.debounceMs <= 2000
        ? raw.debounceMs
        : DEFAULT_SETTINGS.debounceMs,
    autoCopyFirst: Boolean(raw.autoCopyFirst),
    credentials: {
      ...DEFAULT_SETTINGS.credentials,
      ...(raw.credentials || {}),
      tencent: {
        ...DEFAULT_SETTINGS.credentials.tencent,
        ...(raw.credentials?.tencent || {}),
      },
      azure: {
        ...DEFAULT_SETTINGS.credentials.azure,
        ...(raw.credentials?.azure || {}),
      },
      deepseek: {
        ...DEFAULT_SETTINGS.credentials.deepseek,
        ...(raw.credentials?.deepseek || {}),
      },
      openai: {
        ...DEFAULT_SETTINGS.credentials.openai,
        ...(raw.credentials?.openai || {}),
      },
    },
  };
}

export async function loadSettings(lukit: LukitClient): Promise<TranslateSettings> {
  // 优先读取宿主同步加密存储（sync-data.json）
  try {
    const syncData = await lukit.sync.read();
    if (syncData && Object.keys(syncData).length > 0) {
      const merged = mergeSettings(syncData as Partial<TranslateSettings>);
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // ignore storage quota errors
      }
      return merged;
    }
  } catch {
    // 降级到 fs.read
  }

  try {
    const fsData = await lukit.fs.read();
    if (fsData && Object.keys(fsData).length > 0) {
      return mergeSettings(fsData as Partial<TranslateSettings>);
    }
  } catch {
    // 降级到 localStorage（浏览器预览模式）
  }

  try {
    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (cached) {
      return mergeSettings(JSON.parse(cached) as Partial<TranslateSettings>);
    }
  } catch {
    // ignore
  }

  return structuredClone(DEFAULT_SETTINGS);
}

let saveChain: Promise<void> = Promise.resolve();

export function saveSettings(
  lukit: LukitClient,
  settings: TranslateSettings
): Promise<void> {
  const snapshot = structuredClone(settings);
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore
  }

  const run = async () => {
    const payload = snapshot as unknown as Record<string, unknown>;
    try {
      await lukit.sync.write(payload, SECRET_FIELDS);
    } catch {
      // ignore and still write fs fallback
    }
    try {
      await lukit.fs.write(payload);
    } catch {
      // ignore in standalone web preview
    }
  };

  saveChain = saveChain.then(run, run);
  return saveChain;
}
