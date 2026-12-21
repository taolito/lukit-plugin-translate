import React, { useState } from "react";
import type { LukitClient } from "@taolito/lukit-plugin-sdk";
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { LANGUAGES, type LanguageCode } from "../services/language";
import {
  PROVIDERS,
  isProviderConfigured,
  translateWithProvider,
  type ProviderCategory,
  type ProviderMeta,
} from "../services/providers";
import type { ProviderId, TranslateSettings } from "../services/storage";

interface SettingsPanelProps {
  lukit: LukitClient;
  settings: TranslateSettings;
  onChange: (next: TranslateSettings) => void;
  onBack?: () => void;
  standalone?: boolean;
}

type FilterTab = "all" | ProviderCategory;

interface TestState {
  loading: boolean;
  ok?: boolean;
  message?: string;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  lukit,
  settings,
  onChange,
  onBack,
  standalone = false,
}) => {
  const [filter, setFilter] = useState<FilterTab>("all");
  const [expandedId, setExpandedId] = useState<ProviderId | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState<Record<string, boolean>>({});
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [testStates, setTestStates] = useState<Record<string, TestState>>({});

  const filteredProviders = PROVIDERS.filter(
    (p) => filter === "all" || p.category === filter
  );

  const handleToggleProvider = (id: ProviderId) => {
    const enabled = settings.enabledProviders.includes(id);
    if (enabled) {
      if (settings.enabledProviders.length <= 1) {
        lukit.ui.notify("至少需要保留一个启用的翻译引擎").catch(() => {});
        return;
      }
      onChange({
        ...settings,
        enabledProviders: settings.enabledProviders.filter((x) => x !== id),
      });
    } else {
      const nextEnabled = [...settings.enabledProviders, id];
      onChange({
        ...settings,
        enabledProviders: nextEnabled,
      });
      if (!isProviderConfigured(id, settings.credentials)) {
        setExpandedId(id);
        setTutorialOpen((prev) => ({ ...prev, [id]: true }));
      }
    }
  };

  const handleFieldChange = (
    providerId: ProviderId,
    fieldKey: string,
    value: string
  ) => {
    const prevCred = (settings.credentials[providerId] || {}) as Record<
      string,
      string | undefined
    >;
    onChange({
      ...settings,
      credentials: {
        ...settings.credentials,
        [providerId]: {
          ...prevCred,
          [fieldKey]: value,
        },
      },
    });
  };

  const handleSwapLanguages = () => {
    onChange({
      ...settings,
      nativeLang: settings.targetLang,
      targetLang: settings.nativeLang,
    });
  };

  const handleOpenExternal = async (url: string) => {
    try {
      await lukit.shell.openExternal(url);
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const handleTestProvider = async (provider: ProviderMeta) => {
    setTestStates((prev) => ({
      ...prev,
      [provider.id]: { loading: true },
    }));
    try {
      const sample = settings.nativeLang.startsWith("zh")
        ? "你好，世界"
        : "Hello, world";
      const target: LanguageCode =
        settings.nativeLang === settings.targetLang ? "en" : settings.targetLang;
      const result = await translateWithProvider(
        lukit,
        provider.id,
        sample,
        settings.nativeLang,
        target,
        settings.credentials
      );
      setTestStates((prev) => ({
        ...prev,
        [provider.id]: {
          loading: false,
          ok: true,
          message: `连接成功 (${result.elapsedMs}ms) → 「${result.text}」`,
        },
      }));
    } catch (err) {
      setTestStates((prev) => ({
        ...prev,
        [provider.id]: {
          loading: false,
          ok: false,
          message: err instanceof Error ? err.message : String(err),
        },
      }));
    }
  };

  const nativeLabel =
    LANGUAGES.find((l) => l.code === settings.nativeLang)?.label ??
    settings.nativeLang;
  const targetLabel =
    LANGUAGES.find((l) => l.code === settings.targetLang)?.label ??
    settings.targetLang;

  return (
    <div className={`settings-shell ${standalone ? "is-standalone" : ""}`}>
      <header className="settings-header">
        <div className="settings-header-left">
          {onBack && (
            <button
              type="button"
              className="icon-btn"
              onClick={onBack}
              title="返回翻译"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div>
            <h2>翻译设置</h2>
            <p className="settings-sub">
              配置母语与目标语言、启用翻译引擎及 AK / SK 密钥（自动 AES-256-GCM 加密存储）
            </p>
          </div>
        </div>
        <span className="security-pill" title="敏感密钥通过 Lukit 宿主加密存储">
          <ShieldCheck size={13} />
          <span>本地加密</span>
        </span>
      </header>

      <div className="settings-scroll">
        {/* 1. 语言与交互设置 */}
        <section className="settings-card">
          <div className="section-title">
            <Sparkles size={14} />
            <span>语言与互译规则</span>
          </div>

          <div className="lang-grid">
            <div className="field-group">
              <label htmlFor="native-lang">母语（常用语言）</label>
              <select
                id="native-lang"
                value={settings.nativeLang}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    nativeLang: e.target.value as LanguageCode,
                  })
                }
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.nativeLabel})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="swap-btn"
              onClick={handleSwapLanguages}
              title="互换母语与目标语言"
            >
              <ArrowLeftRight size={15} />
            </button>

            <div className="field-group">
              <label htmlFor="target-lang">目标语言</label>
              <select
                id="target-lang"
                value={settings.targetLang}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    targetLang: e.target.value as LanguageCode,
                  })
                }
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.nativeLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rule-banner">
            输入 <strong>{nativeLabel}</strong> 自动翻译为{" "}
            <strong>{targetLabel}</strong>；输入{" "}
            <strong>其他任意语言</strong> 自动翻译为{" "}
            <strong>{nativeLabel}</strong>。
          </div>

          <div className="prefs-row">
            <label className="pref-inline">
              <span>自动翻译防抖</span>
              <select
                value={settings.debounceMs}
                onChange={(e) =>
                  onChange({ ...settings, debounceMs: Number(e.target.value) })
                }
              >
                <option value={250}>极速 (250 ms)</option>
                <option value={480}>标准 (480 ms，推荐防限流)</option>
                <option value={700}>省流 (700 ms)</option>
                <option value={1000}>稳健 (1000 ms)</option>
              </select>
            </label>

            <label className="pref-check">
              <input
                type="checkbox"
                checked={settings.autoCopyFirst}
                onChange={(e) =>
                  onChange({ ...settings, autoCopyFirst: e.target.checked })
                }
              />
              <span>翻译完成后自动复制首条译文</span>
            </label>
          </div>
        </section>

        {/* 2. 翻译 API 引擎配置 */}
        <section className="settings-card">
          <div className="section-head-row">
            <div className="section-title">
              <KeyRound size={14} />
              <span>
                翻译引擎与 API 密钥（已启用 {settings.enabledProviders.length} 个）
              </span>
            </div>
            <div className="filter-pills">
              {(
                [
                  ["all", "全部"],
                  ["free", "免费免密"],
                  ["domestic", "国内 API"],
                  ["international", "国外 / AI"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-pill ${filter === key ? "is-active" : ""}`}
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="provider-list">
            {filteredProviders.map((provider) => {
              const enabled = settings.enabledProviders.includes(provider.id);
              const configured = isProviderConfigured(
                provider.id,
                settings.credentials
              );
              const isExpanded = expandedId === provider.id;
              const isTutOpen = Boolean(tutorialOpen[provider.id]);
              const test = testStates[provider.id];
              const credEntry = (settings.credentials[provider.id] ||
                {}) as Record<string, string | undefined>;

              return (
                <div
                  key={provider.id}
                  className={`provider-item ${enabled ? "is-enabled" : ""}`}
                >
                  <div className="provider-row">
                    <div
                      className="provider-info"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : provider.id)
                      }
                    >
                      <div className="provider-title-line">
                        <span className="provider-name">{provider.name}</span>
                        <span className={`badge badge-${provider.category}`}>
                          {provider.badge}
                        </span>
                        {provider.requiresKey && (
                          <span
                            className={`status-dot ${configured ? "is-ready" : "is-missing"}`}
                          >
                            {configured ? "已配置密钥" : "待填密钥"}
                          </span>
                        )}
                      </div>
                      <p className="provider-summary">{provider.summary}</p>
                    </div>

                    <div className="provider-controls">
                      {(provider.fields.length > 0 || provider.tutorial) && (
                        <button
                          type="button"
                          className="ghost-btn"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : provider.id)
                          }
                        >
                          <span>{provider.requiresKey ? "配置" : "选项"}</span>
                          {isExpanded ? (
                            <ChevronUp size={13} />
                          ) : (
                            <ChevronDown size={13} />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        className={`fluent-switch ${enabled ? "is-on" : ""}`}
                        onClick={() => handleToggleProvider(provider.id)}
                        title={enabled ? "停用该引擎" : "启用该引擎"}
                      >
                        <span className="fluent-switch-thumb" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="provider-drawer">
                      {provider.tutorial && (
                        <div className="tutorial-box">
                          <div className="tutorial-head">
                            <button
                              type="button"
                              className="tutorial-toggle"
                              onClick={() =>
                                setTutorialOpen((prev) => ({
                                  ...prev,
                                  [provider.id]: !isTutOpen,
                                }))
                              }
                            >
                              <BookOpen size={13} />
                              <span>密钥获取与开通教程</span>
                              {isTutOpen ? (
                                <ChevronUp size={13} />
                              ) : (
                                <ChevronDown size={13} />
                              )}
                            </button>
                            <button
                              type="button"
                              className="link-btn"
                              onClick={() =>
                                handleOpenExternal(provider.tutorial!.consoleUrl)
                              }
                            >
                              <span>{provider.tutorial.consoleLabel}</span>
                              <ExternalLink size={12} />
                            </button>
                          </div>

                          <div className="quota-tip">
                            <strong>额度说明：</strong>
                            {provider.tutorial.freeQuota}
                          </div>

                          {isTutOpen && (
                            <ol className="tutorial-steps">
                              {provider.tutorial.steps.map((step, idx) => (
                                <li key={idx}>{step}</li>
                              ))}
                            </ol>
                          )}
                        </div>
                      )}

                      {provider.fields.length > 0 && (
                        <div className="cred-fields">
                          {provider.fields.map((field) => {
                            const secretKey = `${provider.id}.${field.key}`;
                            const visible = Boolean(showSecrets[secretKey]);
                            return (
                              <div key={field.key} className="field-group">
                                <label htmlFor={secretKey}>
                                  {field.label}
                                  {field.optional && (
                                    <span className="opt-tag">可选</span>
                                  )}
                                </label>
                                <div className="input-wrap">
                                  <input
                                    id={secretKey}
                                    type={
                                      field.secret && !visible
                                        ? "password"
                                        : "text"
                                    }
                                    value={credEntry[field.key] ?? ""}
                                    placeholder={field.placeholder}
                                    autoComplete="off"
                                    spellCheck={false}
                                    onChange={(e) =>
                                      handleFieldChange(
                                        provider.id,
                                        field.key,
                                        e.target.value
                                      )
                                    }
                                  />
                                  {field.secret && (
                                    <button
                                      type="button"
                                      className="eye-btn"
                                      onClick={() =>
                                        setShowSecrets((prev) => ({
                                          ...prev,
                                          [secretKey]: !visible,
                                        }))
                                      }
                                      title={visible ? "隐藏密钥" : "显示密钥"}
                                    >
                                      {visible ? (
                                        <EyeOff size={14} />
                                      ) : (
                                        <Eye size={14} />
                                      )}
                                    </button>
                                  )}
                                </div>
                                {field.hint && (
                                  <span className="field-hint">{field.hint}</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="drawer-footer">
                        <button
                          type="button"
                          className="test-btn"
                          disabled={test?.loading}
                          onClick={() => handleTestProvider(provider)}
                        >
                          {test?.loading ? (
                            <Loader2 size={13} className="spin" />
                          ) : (
                            <Zap size={13} />
                          )}
                          <span>测试连通性</span>
                        </button>
                        {test?.message && (
                          <span
                            className={`test-msg ${test.ok ? "is-ok" : "is-err"}`}
                          >
                            {test.ok && <Check size={13} />}
                            {test.message}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
