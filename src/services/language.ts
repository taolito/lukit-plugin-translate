export type LanguageCode =
  | "zh-CN"
  | "zh-TW"
  | "en"
  | "ja"
  | "ko"
  | "fr"
  | "de"
  | "es"
  | "ru"
  | "pt"
  | "it"
  | "ar"
  | "th"
  | "vi";

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  speechLang: string;
  englishName: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "zh-CN", label: "简体中文", nativeLabel: "简体中文", speechLang: "zh-CN", englishName: "Simplified Chinese" },
  { code: "zh-TW", label: "繁體中文", nativeLabel: "繁體中文", speechLang: "zh-TW", englishName: "Traditional Chinese" },
  { code: "en", label: "英语", nativeLabel: "English", speechLang: "en-US", englishName: "English" },
  { code: "ja", label: "日语", nativeLabel: "日本語", speechLang: "ja-JP", englishName: "Japanese" },
  { code: "ko", label: "韩语", nativeLabel: "한국어", speechLang: "ko-KR", englishName: "Korean" },
  { code: "fr", label: "法语", nativeLabel: "Français", speechLang: "fr-FR", englishName: "French" },
  { code: "de", label: "德语", nativeLabel: "Deutsch", speechLang: "de-DE", englishName: "German" },
  { code: "es", label: "西班牙语", nativeLabel: "Español", speechLang: "es-ES", englishName: "Spanish" },
  { code: "ru", label: "俄语", nativeLabel: "Русский", speechLang: "ru-RU", englishName: "Russian" },
  { code: "pt", label: "葡萄牙语", nativeLabel: "Português", speechLang: "pt-PT", englishName: "Portuguese" },
  { code: "it", label: "意大利语", nativeLabel: "Italiano", speechLang: "it-IT", englishName: "Italian" },
  { code: "ar", label: "阿拉伯语", nativeLabel: "العربية", speechLang: "ar-SA", englishName: "Arabic" },
  { code: "th", label: "泰语", nativeLabel: "ไทย", speechLang: "th-TH", englishName: "Thai" },
  { code: "vi", label: "越南语", nativeLabel: "Tiếng Việt", speechLang: "vi-VN", englishName: "Vietnamese" },
];

export function getLanguageOption(code: string): LanguageOption {
  return (
    LANGUAGES.find((l) => l.code === code) ?? {
      code: "en",
      label: code.toUpperCase(),
      nativeLabel: code,
      speechLang: code,
      englishName: code,
    }
  );
}

// 常见繁体独有字用于区分简繁中文
const TRADITIONAL_HINT_RE = /[繁體臺灣國語學時會來說這為與經從對點進開關過還實電氣車書畫機愛無當發後見長門問間題頭動運]/g;
const SIMPLIFIED_HINT_RE = /[简体台湾国语学时会来说这为与经从对点进开关过还实电气车书画机爱无当发后见长门问题头动运]/g;

/**
 * 本地快速语言检测，用于决定双向自动互译方向：
 * 输入母语 -> 翻译为目标语言；输入其他语言 -> 翻译为母语。
 */
export function detectTextLanguage(
  rawText: string,
  nativeLang: LanguageCode
): LanguageCode {
  const text = rawText.trim();
  if (!text) return nativeLang;

  const kanaCount = (text.match(/[\u3040-\u30ff\u31f0-\u31ff]/g) || []).length;
  const hangulCount = (text.match(/[\uac00-\ud7af\u1100-\u11ff]/g) || []).length;
  const cjkCount = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  const cyrillicCount = (text.match(/[\u0400-\u04ff]/g) || []).length;
  const arabicCount = (text.match(/[\u0600-\u06ff]/g) || []).length;
  const thaiCount = (text.match(/[\u0e00-\u0e7f]/g) || []).length;
  const vietnameseCount = (text.match(/[ăâđêôơưĂÂĐÊÔƠƯàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/g) || []).length;
  const latinCount = (text.match(/[A-Za-z]/g) || []).length;

  if (kanaCount >= 1) return "ja";
  if (hangulCount >= 1) return "ko";
  if (cyrillicCount >= 2 && cyrillicCount >= latinCount) return "ru";
  if (arabicCount >= 2) return "ar";
  if (thaiCount >= 2) return "th";

  if (cjkCount >= 1 && cjkCount * 2 >= latinCount) {
    if (nativeLang === "ja" && latinCount === 0) {
      // 若母语是日语且仅输入汉字，按母语处理
      return "ja";
    }
    const tradHits = (text.match(TRADITIONAL_HINT_RE) || []).length;
    const simpHits = (text.match(SIMPLIFIED_HINT_RE) || []).length;
    if (tradHits > simpHits) return "zh-TW";
    if (simpHits > tradHits) return "zh-CN";
    return nativeLang === "zh-TW" ? "zh-TW" : "zh-CN";
  }

  if (vietnameseCount >= 2) return "vi";

  // 拉丁语系简单区分（法/德/西/葡/意/英）
  if (latinCount > 0) {
    if (/[äöüßÄÖÜ]/.test(text)) return "de";
    if (/[ñ¿¡]/.test(text)) return "es";
    if (/[ãõçÃÕ]/.test(text) && /\b(não|você|para|com|que)\b/i.test(text)) return "pt";
    if (/[éèêëàâùûçœæ]/i.test(text) && /\b(le|la|les|des|est|avec|pour|vous|bonjour)\b/i.test(text)) return "fr";
    if (/\b(che|non|per|con|sono|ciao|grazie)\b/i.test(text)) return "it";
    if (["en", "fr", "de", "es", "pt", "it", "vi"].includes(nativeLang)) {
      return nativeLang;
    }
    return "en";
  }

  return nativeLang;
}

export type DirectionMode = "auto" | "native-to-target" | "target-to-native";

export interface ResolvedDirection {
  detectedLang: LanguageCode;
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  isNativeInput: boolean;
}

/**
 * 核心双向路由逻辑：
 * - auto 模式：检测到输入为母语（简繁中文若母语为简体且输入简体则视为母语）→ 翻译成目标语言；否则 → 翻译成母语。
 * - 支持手动强制覆盖方向。
 */
export function resolveTranslationDirection(
  text: string,
  nativeLang: LanguageCode,
  targetLang: LanguageCode,
  mode: DirectionMode = "auto"
): ResolvedDirection {
  const detectedLang = detectTextLanguage(text, nativeLang);

  if (mode === "native-to-target") {
    return {
      detectedLang,
      sourceLang: nativeLang,
      targetLang,
      isNativeInput: true,
    };
  }

  if (mode === "target-to-native") {
    return {
      detectedLang,
      sourceLang: targetLang,
      targetLang: nativeLang,
      isNativeInput: false,
    };
  }

  const isNativeInput =
    detectedLang === nativeLang ||
    (nativeLang === "zh-CN" && detectedLang === "zh-TW" && targetLang !== "zh-TW") ||
    (nativeLang === "zh-TW" && detectedLang === "zh-CN" && targetLang !== "zh-CN");

  if (isNativeInput) {
    return {
      detectedLang,
      sourceLang: detectedLang,
      targetLang,
      isNativeInput: true,
    };
  }

  return {
    detectedLang,
    sourceLang: detectedLang,
    targetLang: nativeLang,
    isNativeInput: false,
  };
}

/** 各翻译 API 的语言代码映射 */
export function mapLangCode(
  providerId: string,
  lang: LanguageCode
): string {
  switch (providerId) {
    case "google_free":
      return lang;
    case "bing_free":
    case "azure":
      if (lang === "zh-CN") return "zh-Hans";
      if (lang === "zh-TW") return "zh-Hant";
      return lang;
    case "baidu": {
      const m: Record<LanguageCode, string> = {
        "zh-CN": "zh",
        "zh-TW": "cht",
        en: "en",
        ja: "jp",
        ko: "kor",
        fr: "fra",
        de: "de",
        es: "spa",
        ru: "ru",
        pt: "pt",
        it: "it",
        ar: "ara",
        th: "th",
        vi: "vie",
      };
      return m[lang] ?? "en";
    }
    case "youdao": {
      const m: Record<LanguageCode, string> = {
        "zh-CN": "zh-CHS",
        "zh-TW": "zh-CHT",
        en: "en",
        ja: "ja",
        ko: "ko",
        fr: "fr",
        de: "de",
        es: "es",
        ru: "ru",
        pt: "pt",
        it: "it",
        ar: "ar",
        th: "th",
        vi: "vi",
      };
      return m[lang] ?? "en";
    }
    case "tencent": {
      const m: Record<LanguageCode, string> = {
        "zh-CN": "zh",
        "zh-TW": "zh-TW",
        en: "en",
        ja: "ja",
        ko: "ko",
        fr: "fr",
        de: "de",
        es: "es",
        ru: "ru",
        pt: "pt",
        it: "it",
        ar: "ar",
        th: "th",
        vi: "vi",
      };
      return m[lang] ?? "en";
    }
    case "aliyun": {
      const m: Record<LanguageCode, string> = {
        "zh-CN": "zh",
        "zh-TW": "zh-tw",
        en: "en",
        ja: "ja",
        ko: "ko",
        fr: "fr",
        de: "de",
        es: "es",
        ru: "ru",
        pt: "pt",
        it: "it",
        ar: "ar",
        th: "th",
        vi: "vi",
      };
      return m[lang] ?? "en";
    }
    case "volcengine": {
      const m: Record<LanguageCode, string> = {
        "zh-CN": "zh",
        "zh-TW": "zh-Hant",
        en: "en",
        ja: "ja",
        ko: "ko",
        fr: "fr",
        de: "de",
        es: "es",
        ru: "ru",
        pt: "pt",
        it: "it",
        ar: "ar",
        th: "th",
        vi: "vi",
      };
      return m[lang] ?? "en";
    }
    case "caiyun": {
      if (lang === "zh-CN" || lang === "zh-TW") return "zh";
      if (lang === "ja") return "ja";
      return "en";
    }
    case "deepl": {
      const m: Record<LanguageCode, string> = {
        "zh-CN": "ZH-HANS",
        "zh-TW": "ZH-HANT",
        en: "EN-US",
        ja: "JA",
        ko: "KO",
        fr: "FR",
        de: "DE",
        es: "ES",
        ru: "RU",
        pt: "PT-PT",
        it: "IT",
        ar: "AR",
        th: "EN-US",
        vi: "EN-US",
      };
      return m[lang] ?? "EN-US";
    }
    case "mymemory_free":
      return lang;
    default:
      return lang;
  }
}
