import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AppRulesSection, OutputSection, PrivacySection, WakeWordSection } from "../components/SettingsControls";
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

describe("WakeWordSection", () => {
  it("turns on and picks a suggested phrase", async () => {
    const save = vi.fn();
    const settings = await baseSettings();
    const { rerender } = render(<WakeWordSection settings={settings} save={save} />);
    fireEvent.click(screen.getByRole("switch", { name: "Wake word" }));
    expect(save).toHaveBeenCalledWith({ wakeWordEnabled: true });
    rerender(<WakeWordSection settings={{ ...settings, wakeWordEnabled: true }} save={save} />);
    fireEvent.click(screen.getByRole("button", { name: "Hey Computer" }));
    expect(save).toHaveBeenCalledWith({ wakeWord: "Hey Computer" });
  });

  it("saves a typed phrase on Enter, tidied", async () => {
    const save = vi.fn();
    render(<WakeWordSection settings={{ ...(await baseSettings()), wakeWordEnabled: true }} save={save} />);
    const input = screen.getByLabelText("Your wake phrase");
    fireEvent.change(input, { target: { value: "  ok   jarvis " } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);
    expect(save).toHaveBeenCalledWith({ wakeWord: "ok jarvis" });
  });
});
