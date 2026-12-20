/**
 * The card's visual editor: the layout, the title, the icon and its colour, the warnings sensor, the timeline, the warnings that
 * have ended and the list's greatest height. The line leaves out the title, the timeline and the list's height. `rows`, `height` and
 * `hide_scrollbar` are set in YAML only.
 */
import { LitElement, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { dropdown, helperOf, layoutField, listRowsField } from "./editor-parts";
import type { HomeAssistant } from "./hass";
import { DEFAULT_LIST_ROWS, heightStyle } from "./list-size";
import { browserLanguage, translate } from "./localize/localize";
import { ICON_MODES, LAYOUTS, iconModeOf } from "./types";
import type { FmiWarningsCardConfig } from "./types";
import { warningsSensors } from "./warnings";

interface SchemaEntry {
    name: string;
}

const DEFAULTS: Record<string, unknown> = {
    layout: LAYOUTS[0],
    icon_mode: ICON_MODES[0],
    icon_color: true,
    show_timeline: true,
    show_past: true,
    list_rows: DEFAULT_LIST_ROWS,
};

function schema(sensors: string[], config: FmiWarningsCardConfig, text: (key: string) => string) {
    // The line has no title, timeline or list. It names the latest warning that has ended while none is in force.
    const line = config.layout === "line";
    const customIcon = iconModeOf(config) === "custom";
    return [
        layoutField(LAYOUTS, text),
        ...(line ? [] : [{ name: "title", selector: { text: {} } }]),
        dropdown("icon_mode", ICON_MODES, text),
        ...(customIcon ? [{ name: "icon", selector: { icon: {} } }] : []),
        // Without an icon there is nothing to colour.
        ...(customIcon && !config.icon ? [] : [{ name: "icon_color", selector: { boolean: {} } }]),
        { name: "entity", required: true, selector: { entity: { include_entities: sensors } } },
        ...(line ? [] : [{ name: "show_timeline", selector: { boolean: {} } }]),
        { name: "show_past", selector: { boolean: {} } },
        ...(line ? [] : listRowsField(heightStyle(config, "grid") !== "")),
    ];
}

export class FmiWarningsCardEditor extends LitElement {
    @property({ attribute: false }) public hass?: HomeAssistant;
    @state() private config: FmiWarningsCardConfig = { type: "custom:fmi-warnings-card", entity: "" };
    private sensors?: { registry: HomeAssistant["entities"]; list: string[] };

    public setConfig(config: FmiWarningsCardConfig): void {
        this.config = { ...config };
    }

    protected render(): TemplateResult | typeof nothing {
        if (!this.hass) {
            return nothing;
        }
        return html`
            <ha-form
                .hass=${this.hass}
                .data=${{ ...DEFAULTS, ...this.config, icon_mode: iconModeOf(this.config) }}
                .schema=${schema(this.sensorList(this.hass), this.config, (key) => this.text(key))}
                .computeLabel=${(entry: SchemaEntry) => this.text(`editor.${entry.name}`)}
                .computeHelper=${(entry: SchemaEntry) => this.helper(entry.name)}
                @value-changed=${this.valueChanged}
            ></ha-form>
        `;
    }

    /** The warnings sensors, looked up again only when the entity registry changes, as finding them reads every state. */
    private sensorList(hass: HomeAssistant): string[] {
        if (!this.sensors || this.sensors.registry !== hass.entities) {
            this.sensors = { registry: hass.entities, list: warningsSensors(hass) };
        }
        return this.sensors.list;
    }

    private valueChanged(event: CustomEvent<{ value: FmiWarningsCardConfig }>): void {
        const config: FmiWarningsCardConfig = { ...event.detail.value };
        // A title of a space stays, as it is how the card is set to have none. Home Assistant leaves out one cleared in the form.
        if (config.title == null) {
            delete config.title;
        }
        // The automatic icon has no icon of its own, and one kept in the YAML would turn the mode back.
        if (!config.icon || config.icon_mode === ICON_MODES[0]) {
            delete config.icon;
        }
        // The defaults are shown in the form but left out of the configuration.
        for (const [key, value] of Object.entries(DEFAULTS)) {
            if (config[key] === value || config[key] === undefined || config[key] === null) {
                delete config[key];
            }
        }
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
    }

    private text(key: string): string {
        return translate(this.language(), key);
    }

    private helper(name: string): string | undefined {
        return helperOf((key) => this.text(key), name, this.text("common.title"));
    }

    private language(): string {
        return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
    }
}

if (!customElements.get("fmi-warnings-card-editor")) {
    customElements.define("fmi-warnings-card-editor", FmiWarningsCardEditor);
}

declare global {
    interface HTMLElementTagNameMap {
        "fmi-warnings-card-editor": FmiWarningsCardEditor;
    }
}
