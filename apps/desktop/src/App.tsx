import { useEffect, useState } from "react";
import { api } from "./tauriApi";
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

  if (isCapsule) {
    return <Capsule />;
  }

  if (!settings) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#FAFAFA] text-[#6B7280] text-[13px]">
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
