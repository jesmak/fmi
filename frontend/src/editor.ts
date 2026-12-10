/**
 * The card's visual editor: the warnings sensor, the layout, the title and its icon, the timeline, the warnings that have ended and
 * the list's greatest height. The line leaves out the title, the icon, the timeline and the list's height. `rows`, `height` and
 * `hide_scrollbar` are set in YAML only.
 */
import { LitElement, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import type { HomeAssistant } from "./hass";
import { DEFAULT_LIST_ROWS, heightStyle } from "./list-size";
import { browserLanguage, translate } from "./localize/localize";
import { LAYOUTS } from "./types";
import type { FmiWarningsCardConfig } from "./types";
import { warningsSensors } from "./warnings";

interface SchemaEntry {
    name: string;
}

const DEFAULTS: Record<string, unknown> = {
    layout: LAYOUTS[0],
    show_timeline: true,
    show_past: true,
    list_rows: DEFAULT_LIST_ROWS,
};

function schema(hass: HomeAssistant, config: FmiWarningsCardConfig, text: (key: string) => string) {
    // The line has no title, timeline or list. It names the latest warning that has ended while none is in force.
    const line = config.layout === "line";
    return [
        { name: "entity", required: true, selector: { entity: { include_entities: warningsSensors(hass) } } },
        {
            name: "layout",
            required: true,
            selector: { select: { mode: "dropdown", options: LAYOUTS.map((value) => ({ value, label: text(`editor.layout_${value}`) })) } },
        },
        ...(line
            ? []
            : [
                  { name: "title", selector: { text: {} } },
                  { name: "icon", selector: { icon: {} } },
                  { name: "show_timeline", selector: { boolean: {} } },
              ]),
        { name: "show_past", selector: { boolean: {} } },
        // Held to a height, by the layout tab's rows or its own, the card gives its list the room there is.
        ...(line || heightStyle(config, "grid") ? [] : [{ name: "list_rows", selector: { number: { min: 1, max: 20, mode: "box" } } }]),
    ];
}

export class FmiWarningsCardEditor extends LitElement {
    @property({ attribute: false }) public hass?: HomeAssistant;
    @state() private config: FmiWarningsCardConfig = { type: "custom:fmi-warnings-card", entity: "" };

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
                .data=${{ ...DEFAULTS, ...this.config }}
                .schema=${schema(this.hass, this.config, (key) => this.text(key))}
                .computeLabel=${(entry: SchemaEntry) => this.text(`editor.${entry.name}`)}
                .computeHelper=${(entry: SchemaEntry) => this.helper(entry.name)}
                @value-changed=${this.valueChanged}
            ></ha-form>
        `;
    }

    private valueChanged(event: CustomEvent<{ value: FmiWarningsCardConfig }>): void {
        const config: FmiWarningsCardConfig = { ...event.detail.value };
        if (!config.title?.trim()) {
            delete config.title;
        }
        if (!config.icon) {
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
        const key = `editor.${name}_helper`;
        const helper = translate(this.language(), key);
        return helper === key ? undefined : helper;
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
