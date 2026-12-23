import React, { useCallback, useEffect, useMemo, useState } from "react";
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
    const offEnter = lukit.onEnter((ev) =>
      applyTheme(ev.theme.resolvedTheme, ev.theme.accent)
    );
    const offTheme = lukit.onThemeChange((t) =>
      applyTheme(t.resolvedTheme, t.accent)
    );
    const offLifecycle = lukit.onLifecycle((ev) => {
      if (ev.state === "shown") {
        reloadSettings();
      }
    });
    lukit.theme
      .get()
      .then((t) => applyTheme(t.resolvedTheme, t.accent))
      .catch(() => {});

    reloadSettings();

    const onStorage = (event: StorageEvent) => {
      if (event.key === LOCAL_STORAGE_KEY) {
        reloadSettings();
      }
    };
    const onFocus = () => reloadSettings();

    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      offEnter();
      offLifecycle();
      offTheme();
      lukit.dispose();
    };
  }, [lukit, reloadSettings]);

  const handleChange = useCallback(
    (next: TranslateSettings) => {
      setSettings(next);
      // 立即持久化，避免用户开启开关后立刻关闭设置页导致防抖写入丢失
      saveSettings(lukit, next).catch(() => {});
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
