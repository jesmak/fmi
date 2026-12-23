import { describe, expect, it, vi } from "vitest";

import type { HomeAssistant } from "../src/hass";
import type { FmiSeaIceCardConfig } from "../src/sea-ice";
import "../src/sea-ice-editor";

const CONFIG: FmiSeaIceCardConfig = { type: "custom:fmi-sea-ice-card", entity: "sensor.b_ice" };
const measurement = (parameter: string, query_id = "fmi::observations::seaice::manual::timevaluepair") => ({
    attributes: { parameter, query_id },
});
const HASS = {
    language: "en",
    states: {
        "sensor.b_ice": measurement("ICE_PT1S_INSTANT"),
        "sensor.a_ice": measurement("ICE_PT1S_INSTANT"),
        "sensor.a_snow_on_ice": measurement("SNDICE_PT1M_AVG"),
        "sensor.a_temperature": measurement("t2m", "fmi::observations::weather::timevaluepair"),
        "sun.sun": { attributes: {} },
    },
    entities: {
        "sensor.port_restriction": {
            entity_id: "sensor.port_restriction",
            platform: "digitraffic_live",
            translation_key: "port_restriction",
        },
        "sensor.port_arrivals": { entity_id: "sensor.port_arrivals", platform: "digitraffic_live", translation_key: "port_arrivals" },
    },
} as unknown as HomeAssistant;

type Form = HTMLElement & {
    data: Record<string, unknown>;
    schema: { name: string; selector: { entity?: { include_entities: string[] } } }[];
    computeLabel: (entry: { name: string }) => string;
    computeHelper: (entry: { name: string }) => string | undefined;
};

async function open(config = CONFIG) {
    const editor = document.createElement("fmi-sea-ice-card-editor");
    editor.setConfig(config);
    editor.hass = HASS;
    document.body.append(editor);
    await editor.updateComplete;
    const form = editor.shadowRoot!.querySelector<Form>("ha-form")!;
    const saved = vi.fn();
    editor.addEventListener("config-changed", (event) => saved((event as CustomEvent).detail.config));
    const update = async (hass: Partial<HomeAssistant>) => {
        editor.hass = { ...HASS, ...hass };
        await editor.updateComplete;
    };
    const change = (value: Record<string, unknown>) =>
        form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, ...value } } }));
    return { form, saved, change, update };
}

describe("the sea ice card's editor", () => {
    it("offers the ice thickness sensors and the ports' restriction sensors only", async () => {
        const { form, update } = await open();
        const offered = (name: string) => form.schema.find((entry) => entry.name === name)!.selector.entity!.include_entities;
        expect(offered("entity")).toEqual(["sensor.a_ice", "sensor.b_ice"]);
        expect(offered("restriction_entity")).toEqual(["sensor.port_restriction"]);
        // They are looked up again when the registry changes, not for every state.
        const { schema } = form;
        await update({ states: { ...HASS.states } });
        expect(form.schema).toBe(schema);
        await update({ entities: {} });
        expect(offered("restriction_entity")).toEqual([]);
    });

    it("has a label for every field, and the title's helper names the card's own title", async () => {
        const { form } = await open();
        for (const entry of form.schema) {
            expect(form.computeLabel(entry)).not.toContain("editor.");
        }
        expect(form.computeHelper({ name: "title" })).toContain("Sea ice");
        expect(form.computeHelper({ name: "no_such_field" })).toBeUndefined();
    });

    it("shows the defaults and leaves them out of the configuration", async () => {
        const { form, saved, change } = await open();
        expect(form.data).toMatchObject({ icon: "mdi:snowflake", show_earlier_winters: true });
        change({ show_earlier_winters: false });
        expect(saved).toHaveBeenLastCalledWith({ ...CONFIG, show_earlier_winters: false });
        change({ show_earlier_winters: true, restriction_entity: "sensor.port_restriction" });
        expect(saved).toHaveBeenLastCalledWith({ ...CONFIG, restriction_entity: "sensor.port_restriction" });
    });

    it("keeps a cleared icon as none, and drops a cleared port", async () => {
        const { saved, change } = await open({ ...CONFIG, restriction_entity: "sensor.port_restriction" });
        change({ icon: undefined, restriction_entity: undefined });
        expect(saved).toHaveBeenLastCalledWith({ ...CONFIG, icon: "" });
    });
});
