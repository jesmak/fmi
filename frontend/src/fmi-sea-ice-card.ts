/**
 * A dashboard card for the sea ice at one of FMI's stations: this winter's measurements on a chart, with a port's traffic
 * restrictions under them, and the earlier winters each on a lane of its own on the same time axis.
 *
 * The measurements come from the integration's `sea_ice` command, as the sensor has only what has been measured since it
 * was added. The restrictions are in the attributes of a port's sensor of the digitraffic_live integration.
 */
import { LitElement, css, html, nothing, svg } from "lit";
import type { CSSResultGroup, PropertyValues, SVGTemplateResult, TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { CARD_VERSION } from "./const";
import type { HomeAssistant } from "./hass";
import { browserLanguage, translate } from "./localize/localize";
import { idsInfo, lookHeader, lookMessage, lookPlot, lookTip, problem } from "./look";
import { DEFAULT_ICON, EARLIER_WINTERS, deviceName, iceSensors, rowsOf, showsEarlier } from "./sea-ice";
import type { FmiSeaIceCardConfig } from "./sea-ice";
import "./sea-ice-editor";
import { formatter } from "./warnings";
import {
    isFresh,
    lastDay,
    measurementsByWinter,
    monthsOf,
    nearest,
    periodAt,
    periodsIn,
    periodsOf,
    restrictionNow,
    shareOf,
    spanOf,
    thickest,
    winterName,
    winterOf,
} from "./winter";
import type { DrawnPeriod, Measurement, Period, Winters } from "./winter";

/**
 * What is pointed at: a measurement on a winter's chart, by its place among those drawn there, or a restriction. This
 * winter's chart can be drawing the last winter, which has a lane of its own too.
 */
type Pointed = { chart: number; index: number } | { period: DrawnPeriod };

/** Why the last read failed: the integration has no winters for the sensor, or they can't be read right now. */
type Failure = "not_ice" | "unavailable";

const REFRESH_MS = 60 * 60_000;
const RETRY_MS = 60_000;

/** FMI's ice chart of the Baltic Sea, always the newest. */
const ICE_CHART = "https://cdn.fmi.fi/marine-observations/products/ice-charts/latest-full-color-ice-chart.pdf";
/** The stations and the ports are in Finland, where a measurement's day and a restriction's start are counted. */
const TIME_ZONE = "Europe/Helsinki";

/** The height of the restrictions under this winter's ice, and of an earlier winter's lane. */
const BAND = 16;
const LANE = 22;
/** What the lines keep from the bottom of a chart without restrictions, so a point at no ice is whole. */
const FOOT = 4;
/** What they keep from the top of the big chart, where its legend is, and of a lane. */
const TOP = 26;
const LANE_TOP = 3;
/** The least the scales reach to, in centimetres, so a thin ice looks thin. */
const LEAST_TOP = 40;

/** The line through a winter's measurements. */
function path(measurements: Measurement[], x: (time: number) => number, y: (ice: number) => number): string {
    return measurements.map(({ time, ice }, index) => `${index ? "L" : "M"}${x(time).toFixed(1)},${y(ice).toFixed(1)}`).join("");
}

export class FmiSeaIceCard extends LitElement {
    @property({ attribute: false }) public hass?: HomeAssistant;
    /** Home Assistant sets "grid" in a sections view, where the card fills its rows. */
    @property({ attribute: false }) public layout?: string;

    @state() private config?: FmiSeaIceCardConfig;
    @state() private winters = new Map<number, Measurement[]>();
    @state() private failed?: Failure;
    @state() private size = { width: 0, height: 0 };
    @state() private pointed?: Pointed;
    @state() private now = Date.now();

    private timer?: ReturnType<typeof setTimeout>;
    private asked = 0;
    private readonly resizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => this.measure());

    public static getConfigElement(): HTMLElement {
        return document.createElement("fmi-sea-ice-card-editor");
    }

    /** Offers the first ice thickness sensor there is when the card is added from the picker. */
    public static getStubConfig(hass?: HomeAssistant): Record<string, unknown> {
        return { entity: hass ? (iceSensors(hass)[0] ?? "") : "" };
    }

    public setConfig(config: FmiSeaIceCardConfig): void {
        if (!config || [config.entity, config.restriction_entity].some((entity) => entity != null && typeof entity !== "string")) {
            throw new Error(translate(browserLanguage(), "sea_ice.invalid_configuration"));
        }
        if (config.show_earlier_winters != null && typeof config.show_earlier_winters !== "boolean") {
            throw new Error(translate(browserLanguage(), "sea_ice.invalid_show_earlier_winters"));
        }
        const before = this.config;
        this.config = {
            ...config,
            entity: config.entity ?? "",
            // YAML reads a title such as 2026 as a number.
            title: config.title == null ? undefined : String(config.title),
            name: config.name == null ? undefined : String(config.name),
            icon: typeof config.icon === "string" ? config.icon : undefined,
        };
        if (before && before.entity === this.config.entity && showsEarlier(before) === showsEarlier(this.config)) {
            return;
        }
        this.winters = new Map();
        this.failed = undefined;
        this.pointed = undefined;
        if (this.hasUpdated && this.isConnected) {
            void this.load();
        }
    }

    /** In units of 50 px, for a masonry view. */
    public getCardSize(): number {
        return Math.ceil((this.rows * 64 - 8) / 50);
    }

    /**
     * The height follows from what the card shows, so its rows can't be changed. Narrower than a section, the port's
     * restriction would be cut off. A wider card has a longer chart.
     */
    public getGridOptions(): Record<string, number> {
        return { columns: 12, min_columns: 12, rows: this.rows, min_rows: this.rows, max_rows: this.rows };
    }

    public connectedCallback(): void {
        super.connectedCallback();
        // The first time the winters are read once Home Assistant is there.
        if (this.hasUpdated) {
            void this.load();
        }
    }

    public disconnectedCallback(): void {
        super.disconnectedCallback();
        clearTimeout(this.timer);
        this.resizes?.disconnect();
        this.asked++;
    }

    protected shouldUpdate(changed: PropertyValues<this>): boolean {
        const before = changed.get("hass") as HomeAssistant | undefined;
        if (changed.size > 1 || !before || !this.hass || !this.config) {
            return true;
        }
        const { entity, restriction_entity: restriction } = this.config;
        return (
            before.locale !== this.hass.locale ||
            before.language !== this.hass.language ||
            before.entities !== this.hass.entities ||
            before.devices !== this.hass.devices ||
            before.states[entity] !== this.hass.states[entity] ||
            (restriction !== undefined && before.states[restriction] !== this.hass.states[restriction])
        );
    }

    protected willUpdate(changed: PropertyValues<this>): void {
        if (changed.has("hass")) {
            this.now = Date.now();
        }
    }

    protected updated(changed: PropertyValues<this>): void {
        if (changed.has("hass") && this.config && this.hass) {
            const before = changed.get("hass") as HomeAssistant | undefined;
            const { entity } = this.config;
            if (!before || before.states[entity] !== this.hass.states[entity]) {
                void this.load();
            }
        }
        const plot = this.renderRoot.querySelector(".now");
        if (plot) {
            this.resizes?.observe(plot);
            this.measure();
        }
    }

    private measure(): void {
        const plot = this.renderRoot.querySelector(".now");
        if (!plot) {
            return;
        }
        const { clientWidth: width, clientHeight: height } = plot;
        if (width !== this.size.width || height !== this.size.height) {
            this.size = { width, height };
        }
    }

    /** Reads the winters, and again in an hour. What the card has stays when a read fails. Off the page nothing is read. */
    private async load(): Promise<void> {
        clearTimeout(this.timer);
        const { config, hass } = this;
        if (!this.isConnected || !config?.entity || !hass?.callWS || !hass.states[config.entity]) {
            return;
        }
        const ask = ++this.asked;
        let failed: Failure | undefined;
        try {
            const answer = await hass.callWS<Winters>({
                type: "fmi_open_data/sea_ice",
                entity_id: config.entity,
                earlier_winters: showsEarlier(config) ? EARLIER_WINTERS : 0,
            });
            if (ask !== this.asked) {
                return;
            }
            this.winters = measurementsByWinter(answer);
        } catch (error) {
            if (ask !== this.asked) {
                return;
            }
            const { code } = (error ?? {}) as { code?: string };
            failed = code === "not_found" || code === "not_supported" ? "not_ice" : "unavailable";
        }
        this.failed = failed;
        this.now = Date.now();
        this.timer = setTimeout(() => void this.load(), failed ? RETRY_MS : REFRESH_MS);
    }

    private get rows(): number {
        return this.config ? rowsOf(this.config) : 7;
    }

    private get winter(): number {
        return winterOf(this.now);
    }

    /** The winters on the lanes, the newest first, whether read yet or not. */
    private get earlier(): number[] {
        return this.config && showsEarlier(this.config) ? Array.from({ length: EARLIER_WINTERS }, (_, back) => this.winter - 1 - back) : [];
    }

    private get restrictions(): unknown {
        return this.hass?.states[this.config?.restriction_entity ?? ""]?.attributes.restrictions;
    }

    private get periods(): Period[] {
        return periodsOf(this.restrictions);
    }

    /** Whether the port's sensor is telling its restrictions, of which there may be none. */
    private get knowsPeriods(): boolean {
        return Array.isArray(this.restrictions);
    }

    /** The winter a chart draws: its own, but on this winter's chart the last one until this one has a measurement. */
    private drawnOn(chart: number): number {
        return chart === this.winter && !this.winters.get(chart)?.length ? chart - 1 : chart;
    }

    private measurementsOn(chart: number): Measurement[] {
        return this.winters.get(this.drawnOn(chart)) ?? [];
    }

    // ---- Texts ----

    private language(): string {
        return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
    }

    /** A text in the viewer's language, with `{name}` in it replaced. */
    private text(key: string, values: Record<string, string> = {}): string {
        return translate(this.language(), `sea_ice.${key}`).replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match);
    }

    private date(time: number): string {
        return formatter(this.language(), { day: "numeric", month: "numeric", timeZone: TIME_ZONE }).format(time);
    }

    private fullDate(time: number): string {
        return formatter(this.language(), { day: "numeric", month: "numeric", year: "numeric", timeZone: TIME_ZONE }).format(time);
    }

    private number(value: number): string {
        return value.toLocaleString(this.language(), { maximumFractionDigits: 1 });
    }

    // ---- Pointing ----

    /** Changes what is pointed at only when it is something else, as each change draws the card again. */
    private point(to: Pointed | undefined): void {
        if (JSON.stringify(to) !== JSON.stringify(this.pointed)) this.pointed = to;
    }

    private readonly pointAt = (event: PointerEvent): void => {
        const target = (event.target as Element).closest<HTMLElement>("[data-winter]");
        if (!target) return;
        const chart = Number(target.dataset.winter);
        const box = target.getBoundingClientRect();
        const share = (event.clientX - box.left) / box.width;
        if (chart === this.winter && event.clientY >= box.bottom - BAND - 1) {
            const [from, to] = spanOf(chart);
            const time = from + share * (to - from);
            const period = periodsIn(this.periods, chart, this.now).find((drawn) => drawn.from <= time && time < drawn.until);
            if (period) {
                this.point({ period });
                return;
            }
        }
        this.point(this.nearestOn(chart, share));
    };

    private nearestOn(chart: number, share: number): Pointed | undefined {
        const measurements = this.measurementsOn(chart);
        const [from, to] = spanOf(this.drawnOn(chart));
        return measurements.length ? { chart, index: nearest(measurements, from + share * (to - from)) } : undefined;
    }

    private readonly leave = (event: PointerEvent): void => {
        // A touch ends with the finger leaving, so what it showed stays until the next touch.
        if (event.pointerType !== "touch") this.pointed = undefined;
    };

    /** Left and right go through a winter's measurements, up and down through the winters. */
    private readonly moveAlong = (event: KeyboardEvent): void => {
        if (event.key === "Escape") this.pointed = undefined;
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const shown = this.pointed && "chart" in this.pointed ? this.pointed : undefined;
        if (!shown) {
            this.pointed = this.nearestOn(this.winter, 1);
            return;
        }
        const measurements = this.measurementsOn(shown.chart);
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            const index = shown.index + step;
            if (measurements[index]) this.pointed = { chart: shown.chart, index };
            return;
        }
        const charts = [this.winter, ...this.earlier].filter((chart) => this.measurementsOn(chart).length);
        const chart = charts[charts.indexOf(shown.chart) + step];
        if (chart !== undefined) this.pointed = this.nearestOn(chart, shareOf(this.drawnOn(shown.chart), measurements[shown.index]!.time));
    };

    private moreInfo(entityId: string): void {
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
    }

    // ---- The card ----

    protected render(): TemplateResult | typeof nothing {
        const { config, hass } = this;
        if (!config || !hass) {
            return nothing;
        }
        const height = this.layout === "grid" ? "100%" : `${this.rows * 64 - 8}px`;
        return html`<ha-card style="height: ${height}">${this.renderProblem(config, hass) ?? this.renderIce(config, hass)}</ha-card>`;
    }

    private renderDisc(icon: string | undefined): TemplateResult | typeof nothing {
        return icon?.trim() ? html`<span class="look-disc"><ha-icon .icon=${icon}></ha-icon></span>` : nothing;
    }

    /** What keeps the card from showing anything, under only the title and the icon that the settings have. */
    private renderProblem(config: FmiSeaIceCardConfig, hass: HomeAssistant): TemplateResult | undefined {
        const message = !config.entity
            ? problem("setup", this.text("no_entity"))
            : !hass.states[config.entity]
              ? problem("missing", this.text("not_found"), { ids: [config.entity] })
              : this.failed === "not_ice"
                ? problem("missing", this.text("not_ice"), { ids: [config.entity] })
                : this.failed && !this.winters.size
                  ? problem("unavailable", this.text("unavailable"))
                  : undefined;
        if (!message) {
            return undefined;
        }
        const title = config.title?.trim();
        const disc = this.renderDisc(config.icon);
        return html`${
            title || disc !== nothing
                ? html`<div class="look-header">${disc}<span class="look-title" title=${title ?? nothing}>${title}</span></div>`
                : nothing
        }${message}`;
    }

    private renderIce(config: FmiSeaIceCardConfig, hass: HomeAssistant): TemplateResult {
        const title = config.title?.trim() ?? this.text("title");
        const loaded = this.winters.size > 0;
        const latest = this.winters.get(this.winter)?.at(-1);
        const fresh = latest && isFresh(latest, this.now);
        const state = this.text(latest ? "not_fresh" : "no_measurements");
        const station = [
            config.name?.trim() || deviceName(hass, config.entity),
            latest ? this.text(fresh ? "measured" : "latest", { ice: this.number(latest.ice), date: this.date(latest.time) }) : undefined,
        ]
            .filter(Boolean)
            .join(" · ");
        return html`<div class="look-header">
                ${this.renderDisc(config.icon ?? DEFAULT_ICON)}
                <span class="look-title" title=${title}>${title}</span>
                ${
                    !loaded
                        ? nothing
                        : fresh
                          ? html`<button class="reading" @click=${() => this.moreInfo(config.entity)}>
                                ${this.number(latest.ice)}<span class="unit"> cm</span>
                            </button>`
                          : html`<span class="pill" title=${state}>${state}</span>`
                }
            </div>
            <div class="look-sub" title=${station}>${station}</div>
            ${this.renderWinters()}${this.renderFooter(config, hass)}`;
    }

    private renderWinters(): TemplateResult {
        const { winter } = this;
        return html`<div
            class="winters"
            tabindex="0"
            role="img"
            aria-label=${this.text("winters")}
            @pointerdown=${this.pointAt}
            @pointermove=${this.pointAt}
            @pointerleave=${this.leave}
            @keydown=${this.moveAlong}
            @blur=${() => (this.pointed = undefined)}
        >
            <div class="chart" data-winter=${winter}>
                <div class="now look-plot">${this.size.width ? this.renderNow() : nothing}</div>
                ${this.renderTip(winter)}
            </div>
            <div class="axis">
                ${monthsOf(winter).map((time) => html`<span style="left: ${shareOf(winter, time) * 100}%">${this.date(time)}</span>`)}
            </div>
            ${this.earlier.map((year) => this.renderLane(year))}
        </div>`;
    }

    private renderNow(): TemplateResult {
        const { width, height } = this.size;
        const { winter } = this;
        const drawn = this.drawnOn(winter);
        const measurements = this.measurementsOn(winter);
        const ghost = drawn !== winter;
        const restricted = Boolean(this.config?.restriction_entity);
        const ground = height - (restricted ? BAND : FOOT);
        const top = Math.max(LEAST_TOP, thickest(measurements) ?? 0);
        const x = (time: number, of = winter) => shareOf(of, time) * width;
        const y = (ice: number) => ground - (ice / top) * (ground - TOP);
        const lines = Array.from({ length: Math.floor(top / 20) }, (_, index) => (index + 1) * 20);
        const periods = periodsIn(this.periods, winter, this.now);
        const inForce = periodAt(periods, this.now);
        const today = x(this.now);
        return html`<svg width=${width} height=${height} aria-hidden="true">
                ${lines.map((ice) => svg`<line class="grid" x1="0" x2=${width} y1=${y(ice)} y2=${y(ice)}></line>`)}
                ${restricted ? svg`<line class="ground" x1="0" x2=${width} y1=${ground} y2=${ground}></line>` : nothing}
                ${periods.map(({ from, until, text }) => {
                    const [left, right] = [Math.max(0, x(from)), Math.min(width, x(until))];
                    const name = text.split(" ")[0]!;
                    return svg`<rect
                            class="period ${from === inForce?.from ? "in-force" : ""}"
                            x=${left} y=${ground} width=${Math.max(3, right - left - 1)} height=${BAND}></rect>
                        ${
                            right - left > name.length * 7 + 5
                                ? svg`<text class="class" x=${(left + right) / 2} y=${ground + 11.8}>${name}</text>`
                                : nothing
                        }`;
                })}
                ${today >= 0 && today <= width ? svg`<line class="today" x1=${today} x2=${today} y1="0" y2=${height}></line>` : nothing}
                ${
                    measurements.length
                        ? svg`<path class=${ghost ? "ghost" : "measured"} d=${path(measurements, (time) => x(time, drawn), y)}></path>`
                        : nothing
                }
                ${
                    ghost
                        ? nothing
                        : measurements.map(({ time, ice }) => svg`<circle class="point" cx=${x(time)} cy=${y(ice)} r="3.5"></circle>`)
                }
                ${this.renderMark(winter, (time) => x(time, drawn), y, ground)}
            </svg>
            ${lines.map((ice) => html`<span class="look-plate number" style="top: ${y(ice) - 7.5}px">${ice}</span>`)}
            ${
                measurements.length
                    ? html`<span class="look-plate look-legend"
                          ><span
                              ><i class="key ${ghost ? "ghost" : ""}"></i>${
                                  ghost ? this.text("last_winter") : this.text("winter", { winter: winterName(winter) })
                              }</span
                          ></span
                      >`
                    : nothing
            }
            ${this.knowsPeriods && !periods.length ? html`<span class="unrestricted">${this.text("unrestricted")}</span>` : nothing}`;
    }

    private renderLane(winter: number): TemplateResult {
        const { width } = this.size;
        const measurements = this.winters.get(winter) ?? [];
        const top = Math.max(LEAST_TOP, ...[...this.winters.values()].map((all) => thickest(all) ?? 0));
        const x = (time: number) => shareOf(winter, time) * width;
        const y = (ice: number) => LANE - (ice / top) * (LANE - LANE_TOP);
        const line = path(measurements, x, y);
        const ends = [measurements[0], measurements.at(-1)].map((end) => (end ? x(end.time).toFixed(1) : ""));
        const peak = thickest(measurements);
        return html`<div class="chart" data-winter=${winter}>
            <div class="lane look-plot">
                <svg width=${width} height=${LANE} aria-hidden="true">
                    ${
                        measurements.length
                            ? svg`<path class="area" d="${line}L${ends[1]},${LANE}L${ends[0]},${LANE}Z"></path><path class="earlier" d=${line}></path>`
                            : nothing
                    }
                    ${periodsIn(this.periods, winter, this.now).map(
                        ({ from, until }) =>
                            svg`<rect class="period" x=${x(from)} y=${LANE - 3} width=${Math.max(1, x(until) - x(from))} height="3"></rect>`,
                    )}
                    ${this.renderMark(winter, x, y, LANE)}
                </svg>
                <span class="look-plate name">${winterName(winter)}</span>
                <span class="look-plate peak">${peak === undefined ? "–" : `${this.number(peak)} cm`}</span>
            </div>
            ${this.renderTip(winter)}
        </div>`;
    }

    private renderMark(
        chart: number,
        x: (time: number) => number,
        y: (ice: number) => number,
        ground: number,
    ): SVGTemplateResult | typeof nothing {
        const { pointed } = this;
        const measurement = pointed && "chart" in pointed && pointed.chart === chart && this.measurementsOn(chart)[pointed.index];
        if (!measurement) return nothing;
        const at = x(measurement.time);
        return svg`<line class="hover" x1=${at} x2=${at} y1="0" y2=${ground}></line>
            <circle class="hovered" cx=${at} cy=${y(measurement.ice)} r=${ground === LANE ? 3 : 4.5}></circle>`;
    }

    /** The popup beside what is pointed at on the chart. */
    private renderTip(chart: number): TemplateResult | typeof nothing {
        const { pointed, winter } = this;
        if (!pointed) return nothing;
        const box = (share: number, lines: string[], place: string) => {
            const side = share < 0.5 ? `left: calc(${share * 100}% + 10px)` : `right: calc(${(1 - share) * 100}% + 10px)`;
            return html`<div class="look-tip ${place}" style=${side}>
                <b>${lines[0]}</b>${lines.slice(1).map((line) => html`<div>${line}</div>`)}
            </div>`;
        };
        if ("period" in pointed) {
            if (chart !== winter) return nothing;
            const { from, to, until, text } = pointed.period;
            const middle = (Math.max(0, shareOf(winter, from)) + Math.min(1, shareOf(winter, until))) / 2;
            return box(
                middle,
                [text, to ? `${this.date(from)}–${this.date(lastDay(to))}` : this.text("from", { date: this.date(from) })],
                "over-band",
            );
        }
        const measurement = pointed.chart === chart && this.measurementsOn(chart)[pointed.index];
        if (!measurement) return nothing;
        const { time, ice, snow } = measurement;
        const period = periodAt(this.periods, time);
        const lines = [
            this.fullDate(time),
            this.text("ice", { ice: this.number(ice) }),
            ...(snow === undefined ? [] : [this.text("snow", { snow: this.number(snow) })]),
            ...(period ? [this.text("restriction", { restriction: period.text })] : []),
        ];
        return box(shareOf(this.drawnOn(chart), time), lines, chart === winter ? "" : "beside");
    }

    // ---- The footer ----

    private renderFooter(config: FmiSeaIceCardConfig, hass: HomeAssistant): TemplateResult {
        const { restriction_entity: restriction } = config;
        return html`<div class="footer">
            ${restriction ? this.renderPort(hass, restriction) : nothing}
            <a class="link" href=${ICE_CHART} target="_blank" rel="noreferrer"
                ><ha-icon icon="mdi:map-outline"></ha-icon><span>${this.text("ice_chart")}</span></a
            >
        </div>`;
    }

    private renderPort(hass: HomeAssistant, entityId: string): TemplateResult {
        if (!hass.states[entityId]) {
            const text = this.text("port_not_found");
            return html`<span class="missing"><span class="pill" title=${text}>${text}</span>${idsInfo([entityId])}</span>`;
        }
        const port = deviceName(hass, entityId);
        const now = restrictionNow(this.periods, this.winter, this.now);
        const text = !this.knowsPeriods
            ? this.text("port_unknown", { port })
            : now.kind === "none"
              ? this.text("port_none", { port })
              : now.kind === "over"
                ? this.text("port_over", { port, date: this.date(now.last) })
                : this.text(`port_${now.kind}`, { port, restriction: now.text, date: this.date(now.from) });
        return html`<button class="pill ${now.kind === "in_force" ? "ice" : ""}" title=${text} @click=${() => this.moreInfo(entityId)}>
            ${text}
        </button>`;
    }

    public static styles: CSSResultGroup = [
        lookHeader,
        lookMessage,
        lookPlot,
        lookTip,
        css`
            :host {
                display: block;
                height: 100%;
                container-type: inline-size;
                --measured: var(--orange-color, #ff9800);
                --restricted: var(--cyan-color, #00bcd4);
                --quiet: var(--secondary-text-color);
            }

            ha-card {
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                padding: 16px;
                overflow: hidden;
                color: var(--primary-text-color);
                transition: none;
            }

            @container (max-width: 399px) {
                ha-card {
                    padding: 12px;
                }
            }

            button {
                margin: 0;
                border: 0;
                font: inherit;
                cursor: pointer;
            }

            .reading {
                flex: none;
                padding: 0;
                border-radius: 4px;
                background: none;
                color: var(--primary-text-color);
                font-size: 24px;
                line-height: 30px;
                white-space: nowrap;
            }

            .unit {
                font-size: 14px;
                color: var(--quiet);
            }

            .look-sub {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            .pill {
                box-sizing: border-box;
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                padding: 0 8px;
                border-radius: 99px;
                font-size: 12px;
                line-height: 18px;
                color: var(--quiet);
                background: color-mix(in srgb, var(--quiet) 12%, transparent);
            }

            .pill.ice {
                color: var(--restricted);
                background: color-mix(in srgb, var(--restricted) 15%, transparent);
            }

            /* ---- The winters ---- */

            .winters {
                flex: 1 1 0;
                min-height: 0;
                display: flex;
                flex-direction: column;
                gap: 4px;
                margin-top: 10px;
                border-radius: 7px;
                touch-action: pan-y;
                user-select: none;
                -webkit-user-select: none;
            }

            .chart {
                position: relative;
                flex: none;
            }

            .chart:first-child {
                flex: 1 1 0;
                min-height: 0;
            }

            .now {
                height: 100%;
            }

            .lane {
                height: 24px;
            }

            svg {
                position: absolute;
                top: 0;
                left: 0;
            }

            .axis {
                flex: none;
                position: relative;
                height: 18px;
                margin-top: -4px;
                font-size: 10.5px;
                line-height: 18px;
                color: var(--quiet);
            }

            .axis span {
                position: absolute;
                transform: translateX(-50%);
            }

            .grid {
                stroke: color-mix(in srgb, var(--quiet) 14%, transparent);
            }

            .ground {
                stroke: color-mix(in srgb, var(--quiet) 30%, transparent);
            }

            .today {
                stroke: var(--quiet);
                stroke-dasharray: 2 3;
            }

            .hover {
                stroke: var(--quiet);
                opacity: 0.6;
            }

            path {
                fill: none;
                stroke-linejoin: round;
            }

            .measured {
                stroke: var(--measured);
                stroke-width: 2;
            }

            .ghost {
                stroke: var(--quiet);
                stroke-width: 2;
                stroke-dasharray: 2 2;
                opacity: 0.8;
            }

            .earlier {
                stroke: color-mix(in srgb, var(--quiet) 90%, transparent);
                stroke-width: 1.5;
            }

            .area {
                fill: color-mix(in srgb, var(--quiet) 35%, transparent);
            }

            .point {
                fill: var(--measured);
                stroke: var(--card-background-color, #fff);
                stroke-width: 1.5;
            }

            .hovered {
                fill: var(--primary-text-color);
                stroke: var(--card-background-color, #fff);
                stroke-width: 1.5;
            }

            .period {
                fill: color-mix(in srgb, var(--restricted) 35%, transparent);
            }

            .period.in-force {
                fill: color-mix(in srgb, var(--restricted) 60%, transparent);
            }

            .lane .period {
                fill: var(--restricted);
            }

            .class {
                fill: var(--primary-text-color);
                font-size: 10.5px;
                text-anchor: middle;
            }

            .number {
                left: 3px;
            }

            .look-legend {
                top: 3px;
                right: 3px;
            }

            .key {
                display: inline-block;
                width: 14px;
                margin-inline-end: 4px;
                vertical-align: middle;
                border-top: 2px solid var(--measured);
            }

            .key.ghost {
                border-top: 2px dotted var(--quiet);
            }

            .unrestricted {
                position: absolute;
                inset: auto 0 0;
                height: 16px;
                font-size: 10.5px;
                line-height: 16px;
                text-align: center;
                color: var(--quiet);
                pointer-events: none;
            }

            .name,
            .peak {
                top: 3px;
                font-size: 11px;
                line-height: 16px;
            }

            .name {
                left: 3px;
            }

            .peak {
                right: 3px;
            }

            .look-tip {
                top: 4px;
            }

            .look-tip b {
                font-weight: 600;
            }

            .look-tip.over-band {
                top: auto;
                bottom: 22px;
            }

            .look-tip.beside {
                top: 50%;
                transform: translateY(-50%);
            }

            /* ---- The footer ---- */

            .footer {
                flex: none;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                height: 18px;
                margin-top: 10px;
            }

            .missing {
                min-width: 0;
                display: flex;
                align-items: center;
                gap: 4px;
                color: var(--quiet);
            }

            .link {
                flex: none;
                margin-inline-start: auto;
                display: flex;
                align-items: center;
                gap: 4px;
                border-radius: 4px;
                font-size: 12px;
                line-height: 18px;
                color: var(--quiet);
                text-decoration: none;
                --mdc-icon-size: 16px;
            }

            .link ha-icon {
                display: flex;
            }

            .winters:focus-visible,
            .reading:focus-visible,
            .pill:focus-visible,
            .link:focus-visible {
                outline: 2px solid var(--primary-color);
                outline-offset: 1px;
            }

            .winters:focus-visible {
                outline-offset: -2px;
            }

            @media (hover: hover) {
                .link:hover {
                    color: var(--primary-text-color);
                }

                button.pill:hover {
                    color: var(--primary-text-color);
                }

                .reading:hover .unit {
                    color: var(--primary-text-color);
                }
            }
        `,
    ];
}

interface CardRegistration {
    type: string;
    name: string;
    description: string;
    documentationURL: string;
    preview: boolean;
}

if (!customElements.get("fmi-sea-ice-card")) {
    console.info(
        `%c  FMI-SEA-ICE-CARD \n%c  ${CARD_VERSION}    `,
        "color: orange; font-weight: bold; background: black",
        "color: white; font-weight: bold; background: dimgray",
    );

    const registry = window as unknown as { customCards?: CardRegistration[] };
    registry.customCards = registry.customCards ?? [];
    registry.customCards.push({
        type: "fmi-sea-ice-card",
        name: translate(browserLanguage(), "sea_ice.name"),
        description: translate(browserLanguage(), "sea_ice.description"),
        documentationURL: "https://github.com/jesmak/fmi#sea-ice-card",
        preview: true,
    });
    customElements.define("fmi-sea-ice-card", FmiSeaIceCard);
}

declare global {
    interface HTMLElementTagNameMap {
        "fmi-sea-ice-card": FmiSeaIceCard;
    }
}
