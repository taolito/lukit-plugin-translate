import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import { createLukitClient } from "@taolito/lukit-plugin-sdk";
import { SettingsPanel } from "./components/SettingsPanel";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type TranslateSettings,
} from "./services/storage";
import "./style.css";

const StandaloneSettings: React.FC = () => {
  const lukit = useMemo(() => createLukitClient(), []);
  const [settings, setSettings] = useState<TranslateSettings>(DEFAULT_SETTINGS);
  const timerRef = useRef<number | null>(null);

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

    loadSettings(lukit).then(setSettings);
    return () => {
      offTheme();
      lukit.dispose();
    };
  }, [lukit]);

  const handleChange = useCallback(
    (next: TranslateSettings) => {
      setSettings(next);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        saveSettings(lukit, next)
          .then(() => lukit.ui.notify("翻译设置已保存").catch(() => {}))
          .catch(() => {});
      }, 300);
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
