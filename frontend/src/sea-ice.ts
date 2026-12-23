/** The sea ice card's settings, and finding its sensors and their names in Home Assistant. */
import type { HomeAssistant, LovelaceCardConfig } from "./hass";

export interface FmiSeaIceCardConfig extends LovelaceCardConfig {
    /** A station's ice thickness sensor. */
    entity: string;
    /** Left out, the card's own title. Only spaces is none. */
    title?: string;
    /** Left out, a snowflake. An empty one is none. */
    icon?: string;
    /** The station's name. Left out, the name of the sensor's device. */
    name?: string;
    /** A port's restriction sensor of the digitraffic_live integration. */
    restriction_entity?: string;
    /** On unless false. */
    show_earlier_winters?: boolean;
}

export const DEFAULT_ICON = "mdi:snowflake";
/** The winters before this one, each on a lane of its own. */
export const EARLIER_WINTERS = 5;

export function showsEarlier(config: FmiSeaIceCardConfig): boolean {
    return config.show_earlier_winters !== false;
}

/** The card's height in rows of a sections view, of which the earlier winters take two. */
export function rowsOf(config: FmiSeaIceCardConfig): number {
    return showsEarlier(config) ? 7 : 5;
}

/** The ice thickness sensors, by the attributes the integration gives a measurement. */
export function iceSensors(hass: HomeAssistant): string[] {
    return Object.keys(hass.states)
        .filter((id) => {
            const { query_id: query, parameter } = hass.states[id]?.attributes ?? {};
            return typeof query === "string" && query.startsWith("fmi::observations::seaice::manual") && parameter === "ICE_PT1S_INSTANT";
        })
        .sort();
}

/** The ports' restriction sensors, which the registry knows even while they have no data. */
export function restrictionSensors(hass: HomeAssistant): string[] {
    return Object.values(hass.entities ?? {})
        .filter((entry) => entry?.platform === "digitraffic_live" && entry.translation_key === "port_restriction")
        .map((entry) => entry!.entity_id)
        .sort();
}

/** The name of the entity's device, which is a station or a port, or the entity's own when it has no device. */
export function deviceName(hass: HomeAssistant, entityId: string): string {
    const device = hass.devices?.[hass.entities?.[entityId]?.device_id ?? ""];
    return device?.name_by_user || device?.name || String(hass.states[entityId]?.attributes.friendly_name ?? "");
}
