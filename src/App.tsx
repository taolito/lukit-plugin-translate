import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createLukitClient } from "@taolito/lukit-plugin-sdk";
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Clipboard,
  Copy,
  CornerDownLeft,
  Languages,
  Loader2,
  RefreshCw,
  Settings,
  Volume2,
} from "lucide-react";
import { SettingsPanel } from "./components/SettingsPanel";
import {
  getLanguageOption,
  resolveTranslationDirection,
  type DirectionMode,
} from "./services/language";
import {
  getProviderMeta,
  translateWithProvider,
  type TranslateResult,
} from "./services/providers";
import {
  DEFAULT_SETTINGS,
  LOCAL_STORAGE_KEY,
  loadSettings,
  saveSettings,
  type ProviderId,
  type TranslateSettings,
} from "./services/storage";

const TRIGGER_PREFIX_RE = /^(?:翻译|fanyi|fy|tr)\s+/i;

function stripTriggerPrefix(raw: string): string {
  return raw.replace(TRIGGER_PREFIX_RE, "");
}

interface ProviderRunState {
  providerId: ProviderId;
  status: "loading" | "success" | "error";
  result?: TranslateResult;
  error?: string;
}

export const App: React.FC = () => {
  const lukit = useMemo(() => createLukitClient(), []);
  const inLukitHost = typeof window !== "undefined" && window.parent !== window;

  const [view, setView] = useState<"translate" | "settings">("translate");
  const [settings, setSettings] = useState<TranslateSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [query, setQuery] = useState("");
  const [directionMode, setDirectionMode] = useState<DirectionMode>("auto");
  const [runs, setRuns] = useState<ProviderRunState[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const seqRef = useRef(0);
  const topBarRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const lastReportedHeightRef = useRef<number>(0);

  // 初始化主题、设置与宿主事件订阅
  useEffect(() => {
    const applyTheme = (resolved: "dark" | "light", accent?: string) => {
      document.documentElement.dataset.theme = resolved;
      if (accent) {
        document.documentElement.style.setProperty("--accent", accent);
      }
    };

    const offEnter = lukit.onEnter((ev) => {
      applyTheme(ev.theme.resolvedTheme, ev.theme.accent);
      if (ev.route === "/settings" || ev.route === "settings") {
        setView("settings");
      } else {
        setView("translate");
      }
      const att =
        ev.attachment && typeof ev.attachment === "object"
          ? (ev.attachment as { kind?: unknown; text?: unknown })
          : null;
      const attText =
        att && att.kind === "text" && typeof att.text === "string"
          ? att.text.trim()
          : "";
      const raw = ev.input.value.trim() || attText;
      if (raw) {
        const cleaned = stripTriggerPrefix(raw);
        setQuery(cleaned);
        if (cleaned.trim()) {
          setView("translate");
        }
      }
    });
    const offTheme = lukit.onThemeChange((t) =>
      applyTheme(t.resolvedTheme, t.accent)
    );
    const offInput = lukit.onInput((val, _meta) => {
      const cleaned = stripTriggerPrefix(val);
      setQuery(cleaned);
      if (cleaned.trim()) {
        setView("translate");
      }
    });
    const offRoute = lukit.onRouteChange((evt) => {
      if (evt.route === "/settings" || evt.pageId === "settings") {
        setView("settings");
      } else {
        setView("translate");
      }
    });

    lukit.theme
      .get()
      .then((t) => applyTheme(t.resolvedTheme, t.accent))
      .catch(() => {
        const prefersLight =
          window.matchMedia?.("(prefers-color-scheme: light)").matches;
        applyTheme(prefersLight ? "light" : "dark");
      });

    // 支持预览 URL 参数（?theme=light&view=settings&q=...）
    const params = new URLSearchParams(window.location.search);
    const paramTheme = params.get("theme");
    if (paramTheme === "light" || paramTheme === "dark") {
      applyTheme(paramTheme);
    }
    if (params.get("view") === "settings") {
      setView("settings");
    }
    const paramQ = params.get("q");
    if (paramQ) {
      setQuery(paramQ);
    }

    const refreshSettings = () => {
      loadSettings(lukit)
        .then((loaded) => {
          setSettings(loaded);
          setSettingsLoaded(true);
        })
        .catch(() => {
          setSettingsLoaded(true);
        });
    };

    refreshSettings();

    // 当从插件详情独立设置页修改配置后切回主插件（LRU 保活实例唤醒），立即重新同步最新配置
    const offLifecycle = lukit.onLifecycle((ev) => {
      if (ev.state === "shown") {
        refreshSettings();
      }
    });
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOCAL_STORAGE_KEY) {
        refreshSettings();
      }
    };
    const onFocus = () => refreshSettings();

    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      offEnter();
      offLifecycle();
      offTheme();
      offInput();
      offRoute();
      lukit.dispose();
    };
  }, [lukit]);

  // 每次切换到设置视图时同步一次最新配置，避免显示保活缓存旧状态
  useEffect(() => {
    if (view === "settings") {
      loadSettings(lukit).then(setSettings).catch(() => {});
    }
  }, [view, lukit]);

  const handleSettingsChange = useCallback(
    (next: TranslateSettings) => {
      setSettings(next);
      saveSettings(lukit, next).catch(() => {});
    },
    [lukit]
  );

  const resolvedDirection = useMemo(
    () =>
      resolveTranslationDirection(
        query,
        settings.nativeLang,
        settings.targetLang,
        directionMode
      ),
    [query, settings.nativeLang, settings.targetLang, directionMode]
  );

  // 自适应上报内容高度给宿主（兼容未来宿主 lukit:resize 协议，无副作用）
  useEffect(() => {
    if (!inLukitHost || typeof ResizeObserver === "undefined") return;
    let rafId = 0;

    const reportHeight = () => {
      rafId = 0;
      let targetHeight = 430;
      if (view === "translate") {
        const topH = topBarRef.current?.getBoundingClientRect().height ?? 49;
        const contentH = contentRef.current?.scrollHeight ?? 180;
        // 顶部栏 + 内容区 + 上下内边距 (14 + 18)
        targetHeight = Math.ceil(topH + contentH + 34);
      } else {
        targetHeight = 430;
      }
      const clamped = Math.max(180, Math.min(560, targetHeight));
      if (clamped !== lastReportedHeightRef.current) {
        lastReportedHeightRef.current = clamped;
        window.parent.postMessage({ type: "lukit:resize", height: clamped }, "*");
      }
    };

    const scheduleReport = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(reportHeight);
    };

    scheduleReport();
    const ro = new ResizeObserver(scheduleReport);
    if (contentRef.current) ro.observe(contentRef.current);
    if (topBarRef.current) ro.observe(topBarRef.current);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [inLukitHost, view, query, runs]);

  // 实时防抖自动翻译
  useEffect(() => {
    if (!settingsLoaded || view !== "translate") return;
    const trimmed = query.trim();
    if (!trimmed) {
      seqRef.current += 1;
      setRuns([]);
      return;
    }

    const currentSeq = ++seqRef.current;
    const activeProviders = settings.enabledProviders;

    const timer = window.setTimeout(() => {
      setRuns(
        activeProviders.map((providerId) => ({
          providerId,
          status: "loading",
        }))
      );

      let firstCopied = false;

      activeProviders.forEach((providerId, idx) => {
        translateWithProvider(
          lukit,
          providerId,
          trimmed,
          resolvedDirection.sourceLang,
          resolvedDirection.targetLang,
          settings.credentials
        )
          .then((result) => {
            if (seqRef.current !== currentSeq) return;
            setRuns((prev) =>
              prev.map((item) =>
                item.providerId === providerId
                  ? { providerId, status: "success", result }
                  : item
              )
            );
            if (settings.autoCopyFirst && idx === 0 && !firstCopied) {
              firstCopied = true;
              lukit.clipboard.write(result.text).catch(() => {});
            }
          })
          .catch((err) => {
            if (seqRef.current !== currentSeq) return;
            setRuns((prev) =>
              prev.map((item) =>
                item.providerId === providerId
                  ? {
                      providerId,
                      status: "error",
                      error: err instanceof Error ? err.message : String(err),
                    }
                  : item
              )
            );
          });
      });
    }, settings.debounceMs);

    return () => window.clearTimeout(timer);
  }, [
    query,
    settingsLoaded,
    settings.enabledProviders,
    settings.credentials,
    settings.debounceMs,
    settings.autoCopyFirst,
    resolvedDirection.sourceLang,
    resolvedDirection.targetLang,
    view,
    refreshNonce,
    lukit,
  ]);

  const handleCopy = async (text: string, id: string) => {
    try {
      await lukit.clipboard.write(text);
    } catch {
      await navigator.clipboard?.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1400);
  };

  const handlePasteToActive = async (text: string) => {
    try {
      await lukit.window.hideAndPaste({ text });
    } catch {
      await handleCopy(text, "paste");
    }
  };

  const handleSpeak = (text: string, langCode: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = getLanguageOption(langCode).speechLang;
    window.speechSynthesis.speak(utter);
  };

  const handleTranslateClipboard = async () => {
    try {
      const { text } = await lukit.clipboard.read();
      if (text?.trim()) {
        setQuery(text.trim());
      }
    } catch {
      const text = await navigator.clipboard?.readText().catch(() => "");
      if (text?.trim()) setQuery(text.trim());
    }
  };

  const handleCycleDirection = () => {
    setDirectionMode((cur) =>
      cur === "auto"
        ? "native-to-target"
        : cur === "native-to-target"
          ? "target-to-native"
          : "auto"
    );
  };

  const handleSwapLangPair = () => {
    handleSettingsChange({
      ...settings,
      nativeLang: settings.targetLang,
      targetLang: settings.nativeLang,
    });
  };

  if (view === "settings") {
    return (
      <SettingsPanel
        lukit={lukit}
        settings={settings}
        onChange={handleSettingsChange}
        onBack={() => setView("translate")}
      />
    );
  }

  const sourceOpt = getLanguageOption(resolvedDirection.sourceLang);
  const targetOpt = getLanguageOption(resolvedDirection.targetLang);
  const nativeOpt = getLanguageOption(settings.nativeLang);
  const configTargetOpt = getLanguageOption(settings.targetLang);

  return (
    <main className="app-shell">
      {/* 极简顶部状态栏 */}
      <header ref={topBarRef} className="top-bar">
        <div className="top-bar-left">
          <button
            type="button"
            className="direction-pill"
            onClick={handleCycleDirection}
            title="点击切换：自动识别 / 固定方向"
          >
            <span className="dir-mode-tag">
              {directionMode === "auto" ? "自动" : "固定"}
            </span>
            <span>{query.trim() ? sourceOpt.label : nativeOpt.label}</span>
            <ArrowRight size={13} className="dir-arrow" />
            <span className="dir-target">
              {query.trim() ? targetOpt.label : configTargetOpt.label}
            </span>
          </button>

          <button
            type="button"
            className="icon-btn subtle"
            onClick={handleSwapLangPair}
            title="互换母语与目标语言"
          >
            <ArrowLeftRight size={14} />
          </button>
        </div>

        <div className="top-bar-right">
          <div className="active-engines">
            {settings.enabledProviders.slice(0, 3).map((id) => (
              <span key={id} className="engine-chip">
                {getProviderMeta(id).shortName}
              </span>
            ))}
            {settings.enabledProviders.length > 3 && (
              <span className="engine-chip">
                +{settings.enabledProviders.length - 3}
              </span>
            )}
          </div>

          {query.trim() && (
            <button
              type="button"
              className="icon-btn subtle"
              onClick={() => setRefreshNonce((n) => n + 1)}
              title="重新翻译"
            >
              <RefreshCw size={14} />
            </button>
          )}

          <button
            type="button"
            className="settings-trigger"
            onClick={() => setView("settings")}
            title="打开翻译设置与 API 密钥配置"
          >
            <Settings size={14} />
            <span>设置</span>
          </button>
        </div>
      </header>

      {/* 仅在独立浏览器预览时提供本地输入框（在 Lukit 宿主内直接使用顶部宿主搜索框） */}
      {!inLukitHost && (
        <div className="preview-input-bar">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="预览模式：在此模拟 Lukit 宿主输入框输入要翻译的文字..."
          />
        </div>
      )}

      {/* 翻译结果主体 */}
      <section className="result-stage">
        <div ref={contentRef}>
        {!query.trim() ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Languages size={24} />
            </div>
            <h3>在上方输入框输入文字，即刻自动翻译</h3>
            <p>
              输入 <strong>{nativeOpt.label}</strong> → 自动译为{" "}
              <strong>{configTargetOpt.label}</strong>；输入其他语言 → 自动译为{" "}
              <strong>{nativeOpt.label}</strong>
            </p>
            <div className="empty-actions">
              <button
                type="button"
                className="pill-action"
                onClick={handleTranslateClipboard}
              >
                <Clipboard size={13} />
                <span>翻译剪贴板</span>
              </button>
              <button
                type="button"
                className="pill-action"
                onClick={() => setView("settings")}
              >
                <Settings size={13} />
                <span>配置翻译 API（13 款引擎）</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="results-list">
            {runs.map((run) => {
              const meta = getProviderMeta(run.providerId);
              return (
                <article
                  key={run.providerId}
                  className={`result-card ${runs.length === 1 ? "is-single" : ""}`}
                >
                  <div className="result-card-head">
                    <div className="result-meta">
                      <span className="result-provider">{meta.name}</span>
                      {run.status === "success" && run.result?.fallbackNotice && (
                        <span className="result-fallback">
                          {run.result.fallbackNotice}
                        </span>
                      )}
                      {run.status === "success" && run.result && (
                        <span className="result-latency">
                          {run.result.elapsedMs} ms
                        </span>
                      )}
                    </div>

                    {run.status === "success" && run.result && (
                      <div className="result-actions">
                        <button
                          type="button"
                          className="card-btn"
                          onClick={() =>
                            handleSpeak(
                              run.result!.text,
                              resolvedDirection.targetLang
                            )
                          }
                          title="朗读译文"
                        >
                          <Volume2 size={13} />
                        </button>
                        <button
                          type="button"
                          className="card-btn"
                          onClick={() =>
                            handleCopy(run.result!.text, run.providerId)
                          }
                          title="复制译文"
                        >
                          {copiedId === run.providerId ? (
                            <Check size={13} />
                          ) : (
                            <Copy size={13} />
                          )}
                          <span>
                            {copiedId === run.providerId ? "已复制" : "复制"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="card-btn primary"
                          onClick={() => handlePasteToActive(run.result!.text)}
                          title="关闭窗口并粘贴到当前应用"
                        >
                          <CornerDownLeft size={13} />
                          <span>粘贴</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {run.status === "loading" && (
                    <div className="result-loading">
                      <Loader2 size={15} className="spin" />
                      <span>正在翻译为{targetOpt.label}...</span>
                    </div>
                  )}

                  {run.status === "success" && run.result && (
                    <div className="result-text">{run.result.text}</div>
                  )}

                  {run.status === "error" && (
                    <div className="result-error">
                      <AlertCircle size={15} />
                      <span>{run.error}</span>
                      <button
                        type="button"
                        className="err-fix-btn"
                        onClick={() => setView("settings")}
                      >
                        去配置
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        </div>
      </section>
    </main>
  );
};
