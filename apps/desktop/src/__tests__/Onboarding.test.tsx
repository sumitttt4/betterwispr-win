import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Onboarding } from "../components/Onboarding";
import { api } from "../tauriApi";

afterEach(cleanup);

async function setup(installed: boolean) {
  const settings = await api.getSettings();
  const models = (await api.listModels()).map((m) => ({ ...m, installed: installed && m.recommended }));
  const onModelsChanged = vi.fn();
  render(<Onboarding settings={settings} models={models} onComplete={vi.fn()} onModelsChanged={onModelsChanged} />);
  return { onModelsChanged };
}

describe("Onboarding", () => {
  it("has seven steps and Enter moves forward", async () => {
    await setup(true);
    expect(screen.getByText(/01 \/ 07/)).toBeTruthy();
    await act(async () => {
      fireEvent.keyDown(window, { key: "Enter" });
    });
    expect(await screen.findByText(/02 \/ 07/)).toBeTruthy();
  });

  it("starts downloading the recommended engine when none is installed", async () => {
    const spy = vi.spyOn(api, "downloadModel");
    await setup(false);
    const next = () => fireEvent.click(screen.getByRole("button", { name: /Let's set it up|Continue/ }));
    await act(async () => next());
    await act(async () => next());
    expect(await screen.findByText(/03 \/ 07/)).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toBe("parakeet-tdt-v3");
    spy.mockRestore();
  });
});
