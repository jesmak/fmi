/** The sea ice card's visual editor, in the order the card is read: the header, the station, the port and the earlier winters. */
import { LitElement, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { Typing, helperOf, typedOnly } from "./editor-parts";
import type { HomeAssistant } from "./hass";
import { browserLanguage, translate } from "./localize/localize";
import { DEFAULT_ICON, iceSensors, restrictionSensors } from "./sea-ice";
import type { FmiSeaIceCardConfig } from "./sea-ice";

type FormData = Record<string, unknown>;

const DEFAULTS: FormData = { icon: DEFAULT_ICON, show_earlier_winters: true };

export class FmiSeaIceCardEditor extends LitElement {
    @property({ attribute: false }) public hass?: HomeAssistant;
    @state() private config: FmiSeaIceCardConfig = { type: "custom:fmi-sea-ice-card", entity: "" };
    private fields?: { registry: HomeAssistant["entities"]; schema: object[] };
    private readonly typing = new Typing(this, () => this.send());

    public setConfig(config: FmiSeaIceCardConfig): void {
        this.config = { ...config };
    }

    protected render(): TemplateResult | typeof nothing {
        const { hass } = this;
        if (!hass) {
            return nothing;
        }
        const text = (key: string) => this.text(key);
        return html`<ha-form
            .hass=${hass}
            .data=${{ ...DEFAULTS, ...this.config }}
            .schema=${this.schema(hass)}
            .computeLabel=${(entry: { name: string }) => text(`editor.${entry.name}`)}
            .computeHelper=${(entry: { name: string }) => helperOf(text, entry.name, text("title"))}
            @value-changed=${this.valueChanged}
        ></ha-form>`;
    }

    /** The fields, made again only when the entity registry changes, as finding the sensors reads every state. */
    private schema(hass: HomeAssistant): object[] {
        if (!this.fields || this.fields.registry !== hass.entities) {
            const schema = [
                { name: "title", selector: { text: {} } },
                { name: "icon", selector: { icon: {} } },
                { name: "entity", required: true, selector: { entity: { include_entities: iceSensors(hass) } } },
                { name: "name", selector: { text: {} } },
                { name: "restriction_entity", selector: { entity: { include_entities: restrictionSensors(hass) } } },
                { name: "show_earlier_winters", selector: { boolean: {} } },
            ];
            this.fields = { registry: hass.entities, schema };
        }
        return this.fields.schema;
    }

    private valueChanged(event: CustomEvent<{ value: FormData }>): void {
        event.stopPropagation();
        const { value } = event.detail;
        // The form's values with the configuration's keys in their order, so the YAML doesn't reshuffle at every change.
        const order = [...Object.keys(this.config).filter((key) => key in value), ...Object.keys(value)];
        const config = Object.fromEntries(order.map((key) => [key, value[key]])) as FmiSeaIceCardConfig;
        // An emptied icon is none, as one left out is the default.
        config.icon ??= "";
        // The defaults are shown in the form but left out of the configuration.
        for (const [key, set] of Object.entries(config)) {
            if (set === undefined || set === null || (set === "" && key !== "icon") || set === DEFAULTS[key]) {
                delete config[key];
            }
        }
        const waits = typedOnly(config, this.config, ["title", "name"]);
        this.config = config;
        this.typing.changed(waits);
    }

    private send(): void {
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this.config }, bubbles: true, composed: true }));
    }

    private text(key: string): string {
        const own = `sea_ice.${key}`;
        const text = translate(this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage(), own);
        // A text there is none of comes back as its key, which is how helperOf knows a field without a helper.
        return text === own ? key : text;
    }
}

if (!customElements.get("fmi-sea-ice-card-editor")) {
    customElements.define("fmi-sea-ice-card-editor", FmiSeaIceCardEditor);
}

declare global {
    interface HTMLElementTagNameMap {
        "fmi-sea-ice-card-editor": FmiSeaIceCardEditor;
    }
}
