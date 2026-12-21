import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import { createLukitClient } from "@taolito/lukit-plugin-sdk";
import { SettingsPanel } from "./components/SettingsPanel";
import {
  DEFAULT_SETTINGS,
  LOCAL_STORAGE_KEY,
  loadSettings,
  saveSettings,
  type TranslateSettings,
} from "./services/storage";
import "./style.css";

const StandaloneSettings: React.FC = () => {
  const lukit = useMemo(() => createLukitClient(), []);
  const [settings, setSettings] = useState<TranslateSettings>(DEFAULT_SETTINGS);
  const notifyTimerRef = useRef<number | null>(null);

  const reloadSettings = useCallback(() => {
    loadSettings(lukit).then(setSettings).catch(() => {});
  }, [lukit]);

  useEffect(() => {
    const applyTheme = (resolved: "dark" | "light", accent?: string) => {
      document.documentElement.dataset.theme = resolved;
      if (accent) {
        document.documentElement.style.setProperty("--accent", accent);
      }
    };
    const offTheme = lukit.onThemeChange((t) =>
      applyTheme(t.resolvedTheme, t.accent)
    );
    lukit.theme
      .get()
      .then((t) => applyTheme(t.resolvedTheme, t.accent))
      .catch(() => {});

    reloadSettings();

    const onMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (msg && typeof msg === "object" && msg.type === "lukit:lifecycle" && msg.state === "shown") {
        reloadSettings();
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOCAL_STORAGE_KEY) {
        reloadSettings();
      }
    };
    const onFocus = () => reloadSettings();

    window.addEventListener("message", onMessage);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);

    return () => {
      if (notifyTimerRef.current) window.clearTimeout(notifyTimerRef.current);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      offTheme();
      lukit.dispose();
    };
  }, [lukit, reloadSettings]);

  const handleChange = useCallback(
    (next: TranslateSettings) => {
      setSettings(next);
      // 立即持久化，避免用户开启开关后立刻关闭设置页导致防抖写入丢失
      saveSettings(lukit, next)
        .then(() => {
          if (notifyTimerRef.current) window.clearTimeout(notifyTimerRef.current);
          notifyTimerRef.current = window.setTimeout(() => {
            lukit.ui.notify("翻译设置已保存").catch(() => {});
          }, 350);
        })
        .catch(() => {});
    },
    [lukit]
  );

  return (
    <SettingsPanel
      lukit={lukit}
      settings={settings}
      onChange={handleChange}
      standalone
    />
  );
};

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <StandaloneSettings />
  </React.StrictMode>
);
