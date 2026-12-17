import type { LovelaceCardConfig } from "./hass";
import type { SizeConfig } from "./list-size";

/** One warning in the `warnings` attribute of the fmi integration's warning level sensor. */
export interface Warning {
    /** Not used by the card: FMI changes it on every reissue. */
    id?: string;
    type: string;
    level: "yellow" | "orange" | "red";
    event: string;
    severity?: string;
    /** ISO 8601. Null when FMI gives none: in force from the start. */
    onset: string | null;
    /** ISO 8601. Null when FMI gives none: in force until further notice. */
    expires: string | null;
    headline?: string;
    description?: string;
    impacts?: string;
    probability?: number | null;
    areas?: string[];
    parameters?: Record<string, unknown>;
}

export interface FmiWarningsCardConfig extends LovelaceCardConfig, SizeConfig {
    entity: string;
    /** Left out, the card's own title. Only spaces is none. */
    title?: string;
    /** `auto` is the icon of the warning that matters most, `custom` the one in `icon`, or none without one. An `icon` without a mode is `custom`. */
    icon_mode?: IconMode | null;
    icon?: string;
    /** Whether the icon takes the colour of the warning that matters most. On unless false. */
    icon_color?: boolean | null;
    show_timeline?: boolean;
    /** The last few warnings that have ended or were cancelled, under those in force. On unless false. */
    show_past?: boolean;
    /** Hides the list's scrollbar, its edge still fading where there is more. */
    hide_scrollbar?: boolean;
    /** The whole card, or a single row with the warning that matters most. */
    layout?: Layout;
}

export const ICON_MODES = ["auto", "custom"] as const;
type IconMode = (typeof ICON_MODES)[number];

export function iconModeOf(config: Pick<FmiWarningsCardConfig, "icon_mode" | "icon">): IconMode {
    return config.icon_mode ?? (config.icon ? "custom" : "auto");
}

export type Layout = "full" | "line";

/** The first is the default. */
export const LAYOUTS: Layout[] = ["full", "line"];
