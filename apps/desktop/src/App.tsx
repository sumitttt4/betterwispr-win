import { useEffect, useState } from "react";
import { api, listenEvent } from "./tauriApi";
import { applyAppTheme } from "./theme";
import type { AppSettings, ModelDescriptor } from "./types";
import { Capsule } from "./components/Capsule";
import { Dashboard } from "./components/Dashboard";
import { Onboarding } from "./components/Onboarding";

export function App() {
  const params = new URLSearchParams(window.location.search);
  const isCapsule = params.get("view") === "capsule";

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [models, setModels] = useState<ModelDescriptor[]>([]);

  useEffect(() => {
    if (isCapsule) return;
    Promise.all([api.getSettings(), api.listModels()]).then(([s, m]) => {
      setSettings(s);
      setModels(m);
    });
  }, [isCapsule]);

  useEffect(() => {
    if (isCapsule || !settings) return;
    return applyAppTheme(settings.appTheme ?? "system");
  }, [isCapsule, settings?.appTheme]);

  // Keep in sync when settings change elsewhere (e.g. tray menu).
  useEffect(() => {
    if (isCapsule) return;
    let unlisten: (() => void) | undefined;
    listenEvent<AppSettings>("settings://updated", (s) => setSettings(s)).then((fn) => (unlisten = fn));
    return () => unlisten?.();
  }, [isCapsule]);

  if (isCapsule) {
    return <Capsule />;
  }

  if (!settings) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-canvas text-muted text-[13px]">
        Loading BetterWispr...
      </div>
    );
  }

  if (!settings.onboardingCompleted) {
    return (
      <Onboarding
        settings={settings}
        models={models}
        onComplete={(updated) => setSettings(updated)}
        onModelsChanged={(updated) => setModels(updated)}
      />
    );
  }

  return (
    <Dashboard
      settings={settings}
      models={models}
      onSettingsChanged={(updated) => setSettings(updated)}
      onModelsChanged={(updated) => setModels(updated)}
      onRestartOnboarding={async () => {
        const next = await api.updateSettings({ ...settings, onboardingCompleted: false });
        setSettings(next);
      }}
    />
  );
}

export default App;
