import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AppRulesSection, OutputSection, PrivacySection } from "../components/SettingsControls";
import { api } from "../tauriApi";
import type { AppSettings } from "../types";

afterEach(cleanup);

async function baseSettings(): Promise<AppSettings> {
  return { ...(await api.getSettings()), appBehaviors: [] };
}

describe("AppRulesSection", () => {
  it("adds a rule with .exe appended and Send Enter on", async () => {
    const save = vi.fn();
    render(<AppRulesSection settings={await baseSettings()} save={save} />);
    fireEvent.change(screen.getByPlaceholderText(/Program name/), { target: { value: "Slack" } });
    fireEvent.click(screen.getByRole("button", { name: /Add rule/ }));
    expect(save).toHaveBeenCalledWith({
      appBehaviors: [expect.objectContaining({ appExe: "slack.exe", pressEnter: true, language: "" })],
    });
  });

  it("changes a rule's language", async () => {
    const save = vi.fn();
    const settings = await baseSettings();
    settings.appBehaviors = [
      { appExe: "whatsapp.exe", disabled: false, pressEnter: true, typeText: false, skipHistory: false, language: "" },
    ];
    render(<AppRulesSection settings={settings} save={save} />);
    fireEvent.change(screen.getByLabelText("Language for whatsapp.exe"), { target: { value: "hi" } });
    expect(save).toHaveBeenCalledWith({ appBehaviors: [expect.objectContaining({ language: "hi" })] });
  });
});

describe("OutputSection", () => {
  it("locks language options on English-only models", async () => {
    const settings = { ...(await baseSettings()), activeModelId: "parakeet-tdt-v3" };
    render(<OutputSection settings={settings} save={vi.fn()} />);
    expect(screen.getByLabelText("Spoken language")).toHaveProperty("disabled", true);
  });

  it("saves toggles", async () => {
    const save = vi.fn();
    render(<OutputSection settings={{ ...(await baseSettings()), numbersAsDigits: false }} save={save} />);
    fireEvent.click(screen.getByRole("switch", { name: "Numbers as digits" }));
    expect(save).toHaveBeenCalledWith({ numbersAsDigits: true });
  });
});

describe("PrivacySection", () => {
  it("hides retention when history is off", async () => {
    render(<PrivacySection settings={{ ...(await baseSettings()), saveHistory: false }} save={vi.fn()} onImported={vi.fn()} />);
    expect(screen.queryByLabelText("History retention")).toBeNull();
    expect(screen.getByRole("switch", { name: "Check for updates" })).toBeTruthy();
  });
});
