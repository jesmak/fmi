import { expect, test, vi } from "vitest";

// A file of its own, as the first copy has to be loaded into a page that has none.
test("the sea ice card registers itself and its editor once, however many times its file is loaded", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    await import("../src/fmi-sea-ice-card");
    const card = customElements.get("fmi-sea-ice-card");
    const editor = customElements.get("fmi-sea-ice-card-editor");
    vi.resetModules();
    await import("../src/fmi-sea-ice-card");

    expect(card).toBeDefined();
    expect(editor).toBeDefined();
    expect(customElements.get("fmi-sea-ice-card")).toBe(card);
    expect(customElements.get("fmi-sea-ice-card-editor")).toBe(editor);
    expect((window as unknown as { customCards: unknown[] }).customCards).toEqual([
        {
            type: "fmi-sea-ice-card",
            name: "FMI sea ice",
            description: expect.any(String),
            documentationURL: "https://github.com/jesmak/fmi#sea-ice-card",
            preview: true,
        },
    ]);
    expect(info).toHaveBeenCalledTimes(1);
    expect(info.mock.calls[0]?.[0]).toContain("FMI-SEA-ICE-CARD");
});
