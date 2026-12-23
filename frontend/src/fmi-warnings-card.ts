/**
 * A dashboard card for the weather warnings of one place, from the fmi integration's warning level sensor.
 *
 * A row per warning, those in force first, with its description, impacts and probability a tap away. Above the rows, a
 * timeline of today and the two days after it shows when each warning starts and ends.
 */
import { LitElement, css, html, nothing } from "lit";
import type { CSSResultGroup, PropertyValues, TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";

import {
    CARD_VERSION,
    FALLBACK_ICON,
    LEVEL_COLORS,
    LEVELS,
    PAST_COUNT,
    PAST_DAYS,
    QUIET_COLOR,
    QUIET_ICON,
    TICK_MS,
    WRITTEN_MS,
    TYPE_ICONS,
} from "./const";
import "./editor";
import {
    lineRest,
    lookDialog,
    lookHeader,
    lookLine,
    lookMessage,
    lookScroll,
    markBar,
    measureLine,
    nothingToShow,
    placeDialog,
    problem,
} from "./look";
import type { LineFit, LinePart } from "./look";
import { ScrollFade, fadeStyles } from "./fade";
import type { HomeAssistant } from "./hass";
import {
    cardSize,
    filledHeights,
    gridRows,
    heightStyle,
    listHeight,
    removedOptions,
    rowsHeight,
    validHeight,
    validListRows,
    validRows,
    wholeRows,
} from "./list-size";
import { browserLanguage, translate } from "./localize/localize";
import { ICON_MODES, LAYOUTS, iconModeOf } from "./types";
import type { FmiWarningsCardConfig, Warning } from "./types";
import { eventEntity, formatter, isWarningsSensor, moment, pastWarnings, timeline, visibleWarnings, warningsSensors } from "./warnings";
import type { HistoryRow, Past, Shown } from "./warnings";

/** Room for a height measured in fractions of a pixel, so content exactly a whole row high takes no more. */
const SLACK_PX = 0.01;

/** A timeline lane's full height, the step of a bar with its name. */
const LANE_PX = 32;
/** The most a gap between the card's parts grows by when the content leaves room under it. */
const GROW_PX = 12;
/** The most a warning's row grows by once the gaps have grown all they can. */
const ROW_GROW_PX = 8;

export class FmiWarningsCard extends LitElement {
    @property({ attribute: false }) public hass?: HomeAssistant;
    @property({ attribute: false }) public layout?: string;
    @state() private config?: FmiWarningsCardConfig;
    /** The one warning opened to show its details, by its key from `rowKeys`. Opening another closes it. */
    @state() private opened?: string;
    /** The row just opened by a tap, to be brought into view once it has opened, and only then. */
    private revealing?: string;
    /** The warnings to draw and their rows' keys, those that have ended with theirs, worked out once per update. */
    private list: { now: number; shown: Shown[]; keys: Map<Warning, string>; past: Past[]; pastKeys: Map<Warning, string> } = {
        now: 0,
        shown: [],
        keys: new Map(),
        past: [],
        pastKeys: new Map(),
    };
    /** The place's event entity's history, which the warnings that have ended are worked out from as time goes on. */
    @state() private history: HistoryRow[] = [];
    /** The event entity and its state the history was last read for, so it is read again only after a new event. */
    private historyRead?: string;
    /** The event entity the history is of. */
    private historyEvent?: string;
    private historyFailed = false;
    private historyTimer?: ReturnType<typeof setTimeout>;
    /** Set when a tap opens a warning over a held card, so the overlay's close button takes the focus once drawn. */
    private focusOverlay = false;
    /** Set when an open warning's overlay had the focus as the warning went, to give it to the rows. */
    private focusRows = false;
    /** Counts the minutes, so the card redraws for the time even when its sensor hasn't changed. */
    @state() private tick = 0;
    private ticker?: ReturnType<typeof setInterval>;
    /** While a row slides open or shut, so the card's height follows the slide instead of HA's own transition. */
    @state() private sliding = false;

    /** The key of the warning the line names, which a tap on it opens. */
    private lineKey?: string;
    /** How the line fits its width, as `measureLine()` measured it. */
    @state() private lineFit: LineFit = { rest: "words", label: true };

    /** Held, whether the list still shows all of its rows under a timeline whose lanes each have their full height. */
    @state() private roomy = false;
    private slideTimer?: ReturnType<typeof setTimeout>;
    private frame?: number;
    private readonly resizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => this.measureSoon());

    constructor() {
        super();
        // Fades the list's edges where it runs on, through the card's own lifecycle.
        new ScrollFade(
            this,
            () => this.renderRoot.querySelectorAll<HTMLElement>(".body"),
            () => this.config?.hide_scrollbar === true,
        );
    }

    public static getConfigElement(): HTMLElement {
        return document.createElement("fmi-warnings-card-editor");
    }

    /** Offers the first warnings sensor there is when the card is added from the picker. */
    public static getStubConfig(hass?: HomeAssistant): Record<string, unknown> {
        return { entity: hass ? (warningsSensors(hass)[0] ?? "") : "" };
    }

    public setConfig(config: FmiWarningsCardConfig): void {
        if (!config || (config.entity != null && typeof config.entity !== "string")) {
            throw new Error(translate(browserLanguage(), "common.invalid_configuration"));
        }
        const removed = removedOptions(config);
        if (removed.length > 0) {
            throw new Error(translate(browserLanguage(), "common.removed_options").replace("{options}", removed.join(", ")));
        }
        // The line is always one row, so it reads neither.
        const line = config.layout === "line";
        const least = minRows(config);
        if (!line && !validRows(config, least)) {
            throw new Error(translate(browserLanguage(), "common.invalid_rows").replace("{min}", String(least)));
        }
        if (!line && !validHeight(config, least)) {
            throw new Error(translate(browserLanguage(), "common.invalid_height").replace("{min}", String(rowsHeight(least))));
        }
        if (!validListRows(config)) {
            throw new Error(translate(browserLanguage(), "common.invalid_list_rows"));
        }
        if (config.hide_scrollbar != null && typeof config.hide_scrollbar !== "boolean") {
            throw new Error(translate(browserLanguage(), "common.invalid_hide_scrollbar"));
        }
        if (config.layout != null && !LAYOUTS.includes(config.layout)) {
            throw new Error(translate(browserLanguage(), "common.invalid_layout"));
        }
        if (config.icon_mode != null && !ICON_MODES.includes(config.icon_mode)) {
            throw new Error(translate(browserLanguage(), "common.invalid_icon_mode"));
        }
        if (config.icon_color != null && typeof config.icon_color !== "boolean") {
            throw new Error(translate(browserLanguage(), "common.invalid_icon_color"));
        }
        this.config = {
            ...config,
            entity: config.entity ?? "",
            // YAML reads a title such as 2026 as a number.
            title: config.title === undefined || config.title === null ? undefined : String(config.title),
            icon: typeof config.icon === "string" && config.icon.trim() ? config.icon : undefined,
        };
    }

    /** In units of 50 px, for a masonry view: the height it is held to, or its list full with two rows for the rest. */
    public getCardSize(): number {
        return this.config?.layout === "line" ? 2 : cardSize(this.config ?? {});
    }

    /**
     * In a sections view the card takes a whole section by default. Below 9 columns, 214 px on a 320 px phone, a
     * row's name and time have too little room to read, so it is never narrower, nor held lower than its least rows.
     */
    public getGridOptions(): Record<string, unknown> {
        // The line is always one row, and six columns are enough for a name and its time.
        if (this.config?.layout === "line") {
            return { columns: 12, min_columns: 6, max_columns: 12, rows: 1, min_rows: 1, max_rows: 1 };
        }
        const rows = gridRows(this.config ?? {});
        const least = minRows(this.config ?? {});
        return { columns: 12, min_columns: 9, max_columns: 12, min_rows: least, ...(rows === undefined ? {} : { rows }) };
    }

    /** A warning moves from coming up to in force, and one that has expired goes, between the sensor's updates. */
    public connectedCallback(): void {
        super.connectedCallback();
        this.tick++;
        this.ticker = setInterval(() => this.tick++, TICK_MS);
    }

    public disconnectedCallback(): void {
        super.disconnectedCallback();
        clearInterval(this.ticker);
        clearTimeout(this.slideTimer);
        this.sliding = false;
        // Read again when back on the page, as events may have come meanwhile.
        this.historyRead = undefined;
        clearTimeout(this.historyTimer);
        this.resizes?.disconnect();
        cancelAnimationFrame(this.frame ?? 0);
        this.stopFollowing();
        // Off the page the line's dialog would keep its `open`, and come back open but not placed.
        const dialog = this.renderRoot?.querySelector<HTMLDialogElement>("dialog.look-dialog");
        if (dialog?.open) {
            this.opened = undefined;
            dialog.close();
        }
    }

    protected shouldUpdate(changed: PropertyValues): boolean {
        const previous = changed.get("hass") as HomeAssistant | undefined;
        // The layout decides whether the card is held to a height, even when a change of the house comes with it.
        if (
            changed.has("config") ||
            changed.has("layout") ||
            changed.has("opened") ||
            changed.has("tick") ||
            changed.has("sliding") ||
            changed.has("history") ||
            !this.config ||
            !changed.has("hass") ||
            !previous
        ) {
            return true;
        }
        // Home Assistant hands the card every state change in the house; only its own sensor and event entity, the
        // registry that finds the latter, the language and the locale (the time format and time zone with it) matter.
        const event = this.hass ? eventEntity(this.hass, this.config.entity) : undefined;
        return (
            previous.locale !== this.hass?.locale ||
            previous.language !== this.hass?.language ||
            previous.entities !== this.hass?.entities ||
            previous.states[this.config.entity] !== this.hass?.states[this.config.entity] ||
            (event !== undefined && previous.states[event] !== this.hass?.states[event])
        );
    }

    /** Works out the rows, and forgets an opened row whose warning has gone, so it can't come back open by itself. */
    protected willUpdate(): void {
        const entity = this.config ? this.hass?.states[this.config.entity] : undefined;
        const now = Date.now();
        const shown = isWarningsSensor(entity) ? visibleWarnings(entity.attributes.warnings, now) : [];
        const keys = rowKeys(shown);
        const event = this.readHistory();
        // The event entity's state is its latest event, which the recorder may not have written yet when it is read.
        const latest = event ? this.hass?.states[event] : undefined;
        const rows = latest ? [...this.history, { s: latest.state, a: latest.attributes }] : this.history;
        const past = event ? pastWarnings(rows, now, PAST_COUNT) : [];
        // Prefixed, so a row that has ended never shares a key with one in force.
        const pastKeys = new Map(
            [...rowKeys(past.map(({ warning }) => ({ warning, active: false })))].map(([warning, key]) => [warning, `past:${key}`]),
        );
        if (this.opened !== undefined && ![...keys.values(), ...pastKeys.values()].includes(this.opened)) {
            // An overlay or the line's dialog that goes with its warning would take the focus with it, so it goes to the rows
            // or the line instead. The dialog goes without a close event, so it stops following the card here.
            this.focusRows =
                this.renderRoot instanceof ShadowRoot && this.renderRoot.activeElement?.closest(".overlay, dialog.look-dialog") != null;
            this.opened = undefined;
            this.stopFollowing();
        }
        this.list = { now, shown, keys, past, pastKeys };
    }

    /**
     * Reads the event entity's history of the last days when the card first has it and after each new event, and returns
     * the event entity, none when the warnings that have ended are turned off or it isn't found. Another place's history
     * is let go at once. A history that can't be read, such as with the recorder left out, shows none, and is tried again
     * at the card's next update.
     */
    private readHistory(): string | undefined {
        const hass = this.hass;
        const event = hass && this.config && this.config.show_past !== false ? eventEntity(hass, this.config.entity) : undefined;
        const read = event ? `${event}|${hass?.states[event]?.state}` : undefined;
        if (read === this.historyRead) {
            return event;
        }
        const fired = this.historyRead !== undefined && event === this.historyEvent;
        if (event !== this.historyEvent) {
            this.history = [];
            this.historyEvent = event;
        }
        this.historyRead = read;
        clearTimeout(this.historyTimer);
        if (!event || !read || !hass?.callWS) {
            return event;
        }
        this.fetchHistory(event, read);
        // One update can fire several events at once, and the card is handed only the last of them. The others are read
        // once the recorder has written them, also when the page was opened right after the update.
        if (fired || Date.now() - Date.parse(hass.states[event]?.state ?? "") < WRITTEN_MS) {
            this.historyTimer = setTimeout(() => this.fetchHistory(event, read), WRITTEN_MS);
        }
        return event;
    }

    private fetchHistory(event: string, read: string): void {
        this.hass!.callWS!<Record<string, HistoryRow[]>>({
            type: "history/history_during_period",
            start_time: new Date(Date.now() - PAST_DAYS * 86_400_000).toISOString(),
            entity_ids: [event],
            minimal_response: false,
            no_attributes: false,
            significant_changes_only: false,
        }).then(
            (result) => {
                if (this.historyRead === read) {
                    this.history = result[event] ?? [];
                }
            },
            (error: unknown) => {
                // Said once, as it is tried again at every update, a minute apart at the most.
                if (!this.historyFailed) {
                    console.warn("fmi-warnings-card: couldn't read the warnings that have ended", error);
                    this.historyFailed = true;
                }
                if (this.historyRead === read) {
                    this.historyRead = undefined;
                }
            },
        );
    }

    protected render(): TemplateResult | typeof nothing {
        if (!this.hass || !this.config) {
            return nothing;
        }
        if (this.config.layout === "line") {
            return this.renderLine();
        }
        const held = !!this.heightStyle();
        const trouble = this.trouble();
        const header = this.header(trouble !== undefined);
        const classes = [held ? "held" : "follows", this.sliding ? "sliding look-sliding" : "", header === nothing ? "" : "titled"]
            .filter(Boolean)
            .join(" ");
        return html`
            <ha-card class=${classes} style=${this.cardStyle()}>
                ${header} ${trouble ?? this.content(held)} ${held ? this.overlay() : nothing}
            </ha-card>
        `;
    }

    /** Why there is nothing to show: no sensor chosen, or one that is missing, has no data or is of another kind. */
    private trouble(): TemplateResult | undefined {
        const beside = this.config?.layout === "line";
        const id = this.config!.entity;
        const entity = this.hass?.states[id];
        if (!id) {
            return problem("setup", this.text("common.no_entity"), { beside });
        }
        if (!entity) {
            return problem("missing", this.text("common.not_found"), { ids: [id], beside });
        }
        if (entity.state === "unavailable" || entity.state === "unknown") {
            return problem("unavailable", this.text("common.unavailable"), { beside });
        }
        return isWarningsSensor(entity) ? undefined : problem("missing", this.text("common.not_warnings"), { ids: [id], beside });
    }

    /** The icon and the title, none without both. Over a problem only those that the configuration itself has. */
    private header(inTrouble: boolean): TemplateResult | typeof nothing {
        const title = (this.config?.title ?? (inTrouble ? "" : this.text("common.title"))).trim();
        const disc = this.disc(inTrouble);
        return title || disc !== nothing
            ? html`<div class="look-header">
                  ${disc}
                  <h1 class="look-title" title=${title}>${title}</h1>
              </div>`
            : nothing;
    }

    /**
     * The icon, the same in both layouts: the type of the warning that matters most, dimmed while it is still to come, or a
     * check with none, unless the user has chosen one, and in that warning's colour unless the user has turned it off. A
     * problem has no warning to go by, so it leaves only the user's own icon, with no colour.
     */
    private disc(inTrouble: boolean): TemplateResult | typeof nothing {
        const custom = iconModeOf(this.config!) === "custom";
        const first = this.foremost();
        const picture = custom ? this.config!.icon : inTrouble ? undefined : first ? icon(first.warning) : QUIET_ICON;
        if (!picture) {
            return nothing;
        }
        const colored = !inTrouble && this.config!.icon_color !== false;
        const color = first ? LEVEL_COLORS[first.warning.level].background : QUIET_COLOR;
        return html`<span
            class="look-disc ${colored && first && !first.active ? "l-upcoming" : ""}"
            style=${colored ? `--look-state:${color}` : nothing}
            ><ha-icon icon=${picture}></ha-icon
        ></span>`;
    }

    /** The warning that matters most: the most severe in force, else the next to start. */
    private foremost(): Shown | undefined {
        const { shown } = this.list;
        const severity = ({ warning }: Shown) => LEVELS.indexOf(warning.level);
        // The rows come in order of their start, so the first of the most severe in force is the one in force longest.
        const inForce = shown.filter(({ active }) => active);
        return inForce.length ? inForce.reduce((best, item) => (severity(item) > severity(best) ? item : best)) : shown[0];
    }

    protected updated(): void {
        const card = this.renderRoot.querySelector("ha-card");
        if (card && this.isConnected) {
            this.resizes?.observe(card);
            this.measureSoon();
            markBar(this, this.renderRoot.querySelector<HTMLElement>(".look-scroll"));
        }
        if (this.config?.layout === "line" && this.opened !== undefined) {
            this.openDialog();
        }
        if (this.focusOverlay) {
            this.focusOverlay = false;
            this.renderRoot.querySelector<HTMLElement>(".overlay .close")?.focus();
        }
        if (this.focusRows) {
            this.focusRows = false;
            this.renderRoot.querySelector<HTMLElement>(this.config?.layout === "line" ? "ha-card" : ".summary")?.focus();
        }
    }

    /**
     * The line: the warning that matters most, dimmed while it is still to come, with its time and how many more there are.
     * With none, that there are none and the latest that has ended.
     */
    private renderLine(): TemplateResult {
        const trouble = this.trouble();
        const disc = this.disc(trouble !== undefined);
        if (trouble) {
            this.lineKey = undefined;
            return this.line(disc, trouble, []);
        }
        const { now, shown, past } = this.list;
        const first = this.foremost();
        if (!first) {
            const latest = past[0];
            this.lineKey = latest ? this.list.pastKeys.get(latest.warning) : undefined;
            return this.line(
                disc,
                html`<span class="look-line-main l-quiet">${this.text("common.no_warnings")}</span>`,
                latest ? [{ long: `${latest.warning.event} ${this.ended(latest, now)}` }] : [],
            );
        }
        const { warning, active } = first;
        this.lineKey = this.list.keys.get(warning);
        const start = active || warning.onset === null ? this.text("common.now") : this.moment(warning.onset, now).split(" ")[0];
        const others = shown.length - 1;
        return this.line(
            disc,
            html`<span class="visually-hidden">${this.text(`levels.${warning.level}`)}</span>
                <span class="look-line-main ${active ? "" : "l-upcoming"}" title=${warning.event}>${warning.event}</span>`,
            [
                { long: this.period(warning, active, now), icon: "mdi:clock-outline", short: start },
                ...(others > 0 ? [{ long: this.text("line.more", { n: String(others) }), icon: "mdi:plus", short: others }] : []),
            ],
        );
    }

    /** The line's card, which opens its warning at the card when it has one to open. */
    private line(disc: unknown, main: TemplateResult, parts: LinePart[]): TemplateResult {
        const classes = ["as-line", "look-line", `look-fit-${this.lineFit.rest}`, this.lineKey ? "l-tap" : ""];
        const key = this.lineKey;
        // A dialog just closed by Escape tells so a moment later, so the same warning opened again before then opens here.
        const open = () => (this.opened === key ? this.openDialog() : (this.opened = key));
        return html`<ha-card
                class=${classes.join(" ")}
                role=${key ? "button" : nothing}
                tabindex=${key ? "0" : nothing}
                aria-haspopup=${key ? "dialog" : nothing}
                @click=${() => key && open()}
                @keydown=${(event: KeyboardEvent) => {
                    if (key && (event.key === "Enter" || event.key === " ")) {
                        event.preventDefault();
                        open();
                    }
                }}
                >${disc} ${main} ${lineRest(parts, this.lineFit)}</ha-card
            >${this.overlay(true)}`;
    }

    /**
     * Opens the line's dialog once drawn, over the card: as wide as the card, or 320 px on a narrower one, from the card's
     * top, or ending at its bottom where there is no room under it. It follows the card while the page scrolls.
     */
    private openDialog(): void {
        const dialog = this.renderRoot.querySelector<HTMLDialogElement>("dialog.look-dialog");
        if (!dialog || dialog.open) {
            return;
        }
        dialog.showModal();
        this.place();
        window.addEventListener("resize", this.place);
        window.addEventListener("scroll", this.place, true);
        dialog.querySelector<HTMLElement>(".close")?.focus();
    }

    private place = (): void => {
        const dialog = this.renderRoot.querySelector<HTMLDialogElement>("dialog.look-dialog");
        const card = this.renderRoot.querySelector<HTMLElement>("ha-card");
        if (dialog && card) {
            placeDialog(dialog, card);
        }
    };

    /** The dialog has closed, by its button, Escape or a tap outside it: the line takes the focus back. */
    private dialogClosed = (event: Event): void => {
        if ((event.currentTarget as HTMLDialogElement).open) {
            return;
        }
        this.stopFollowing();
        if (this.opened !== undefined) {
            this.opened = undefined;
            this.renderRoot.querySelector<HTMLElement>("ha-card")?.focus();
        }
    };

    private stopFollowing(): void {
        window.removeEventListener("resize", this.place);
        window.removeEventListener("scroll", this.place, true);
    }

    /** A tap on the backdrop, outside the dialog's box, closes it. */
    private dialogClick = (event: MouseEvent): void => {
        const dialog = event.currentTarget as HTMLDialogElement;
        const box = dialog.getBoundingClientRect();
        const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
        if (event.target === dialog && outside) {
            dialog.close();
        }
    };

    /** The timeline in a band of its own over the list, the warnings' rows and those that have ended, which scrolls when it is long. */
    private content(held: boolean): TemplateResult {
        const { now, shown, keys, past, pastKeys } = this.list;
        // Under an open warning, the rows are out of reach of Tab and a screen reader, as of a tap.
        const covered = held && this.opened !== undefined;
        // Keyed, so each warning keeps its own row as others come and go, and an open one isn't drawn into a closed one.
        const ended = past.length
            ? html`<div class="past">
                  <div class="past-label">${this.text("common.past")}</div>
                  <div class="rows">
                      ${repeat(
                          past,
                          ({ warning }) => pastKeys.get(warning)!,
                          (item) => this.row({ warning: item.warning, active: false }, pastKeys.get(item.warning)!, now, held, item),
                      )}
                  </div>
              </div>`
            : nothing;
        if (!shown.length) {
            return html`<div class="empty">${nothingToShow(QUIET_ICON, this.text("common.no_current_warnings"))}</div>
                ${past.length ? html`<div class="body look-scroll" ?inert=${covered}>${ended}</div>` : nothing}`;
        }
        const timeline = this.config?.show_timeline === false ? nothing : this.timeline(shown, now, keys, held);
        const rows = html`<div class="rows">
            ${repeat(
                shown,
                ({ warning }) => keys.get(warning)!,
                (item) => this.row(item, keys.get(item.warning)!, now, held),
            )}
        </div>`;
        return html`${timeline === nothing ? nothing : html`<div class="band">${timeline}</div>`}
            <div class="body look-scroll" ?inert=${covered}>${rows}${ended}</div>`;
    }

    /**
     * Today and the next two days, a bar per warning in lanes they share when they follow each other, and a line at now.
     * Held with too little room for the list under them, the lanes share the room of one, so the timeline is the same height
     * whatever the warnings: two lanes are bars with an icon, more are thin bars alone.
     */
    private timeline(shown: Shown[], now: number, keys: Map<Warning, string>, held: boolean): TemplateResult | typeof nothing {
        const { days, now: at, bars, lanes } = timeline(shown, now, this.language(), this.timeZone());
        if (!bars.length) {
            return nothing;
        }
        const packed = held && !this.roomy && lanes > 1 ? `packed ${lanes > 2 ? "thin" : ""}` : "";
        return html`
            <div class="timeline" aria-hidden="true">
                <div class="now-label" style="left:${at}%">${this.text("common.now")}</div>
                <div class="lanes ${packed}" style="--lane: ${LANE_PX / lanes}px">
                    ${days.slice(1).map(({ left }) => html`<span class="midnight" style="left:${left}%"></span>`)}
                    <span class="now" style="left:${at}%"></span>
                    ${Array.from(
                        { length: lanes },
                        (_, lane) =>
                            html`<div class="lane">
                                ${bars
                                    .filter((bar) => bar.lane === lane)
                                    .map(({ warning, left, width }) => {
                                        const colors = LEVEL_COLORS[warning.level];
                                        return html`<div
                                            class="bar"
                                            style="left:min(${left}%, calc(100% - 22px));width:${width}%;background:${colors.background};color:${colors.text}"
                                            title="${warning.event}"
                                            @click=${() => this.show(keys.get(warning)!)}
                                        >
                                            <ha-icon icon="${icon(warning)}"></ha-icon><span class="label">${this.typeName(warning)}</span>
                                        </div>`;
                                    })}
                            </div>`,
                    )}
                </div>
                <div class="days">${days.map(({ label, left }) => html`<span style="left:${left}%">${label}</span>`)}</div>
            </div>
        `;
    }

    /**
     * A warning's row, its details under it once opened, or held to a height, over the card. `past` is the warning that has
     * ended or was cancelled that the row is for.
     */
    private row({ warning, active }: Shown, key: string, now: number, held: boolean, past?: Past): TemplateResult {
        const open = this.opened === key;
        const color = LEVEL_COLORS[warning.level].background;
        const level = this.text(`levels.${warning.level}`);
        return html`
            <div class="row ${active || past ? "" : "upcoming"}" data-key=${key}>
                <span class="stripe" style="background:${color}"></span>
                <div class="row-body">
                    <button
                        class="summary"
                        aria-expanded="${held ? nothing : open}"
                        aria-haspopup=${held ? "dialog" : nothing}
                        @click=${() => this.toggle(key)}
                    >
                        <ha-icon icon="${icon(warning)}" style="color:${color}"></ha-icon>
                        <span class="visually-hidden">${level}</span>
                        <span class="text">
                            <span class="name" title=${warning.event}>${warning.event}</span>
                            <span class="time">${past ? this.ended(past, now) : this.period(warning, active, now)}</span>
                        </span>
                        <span class="chev-end"><ha-icon class="chevron" icon="mdi:chevron-right"></ha-icon></span>
                    </button>
                    ${
                        held
                            ? nothing
                            : html`<div class="expander ${open ? "open" : ""}" ?inert=${!open} @transitionend=${this.opening}>
                                  <div class="clip">${this.details(warning, level)}</div>
                              </div>`
                    }
                </div>
            </div>
        `;
    }

    private details(warning: Warning, level: string): TemplateResult {
        return html`<div class="details">
            <div class="level">${level}</div>
            ${warning.description ? html`<div>${warning.description}</div>` : nothing}
            ${warning.impacts ? html`<div class="impacts">${warning.impacts}</div>` : nothing}
            ${
                typeof warning.probability === "number"
                    ? html`<div class="probability">${this.text("common.probability", { value: String(warning.probability) })}</div>`
                    : nothing
            }
        </div>`;
    }

    /**
     * The opened warning over a held card, under its title, its details scrolling inside it when they are long. For the
     * line, the same in a dialog at the card.
     */
    private overlay(inDialog = false): TemplateResult | typeof nothing {
        const { now, shown, keys, past, pastKeys } = this.list;
        const current = shown.find(({ warning }) => keys.get(warning) === this.opened);
        const ended = current ? undefined : past.find(({ warning }) => pastKeys.get(warning) === this.opened);
        const warning = current?.warning ?? ended?.warning;
        if (!warning) {
            return nothing;
        }
        const color = LEVEL_COLORS[warning.level].background;
        const level = this.text(`levels.${warning.level}`);
        const time = ended ? this.ended(ended, now) : this.period(warning, current!.active, now);
        const content = html`<div class="overlay-head">
                <span class="stripe" style="background:${color}"></span>
                <ha-icon icon="${icon(warning)}" style="color:${color}"></ha-icon>
                <span class="overlay-title">
                    <span class="name" title=${warning.event}>${warning.event}</span>
                    <span class="time">${time}</span>
                </span>
                <button
                    class="close"
                    aria-label=${this.text("common.close")}
                    @click=${(event: Event) => (inDialog ? (event.currentTarget as HTMLElement).closest("dialog")?.close() : this.close())}
                >
                    <ha-icon icon="mdi:close"></ha-icon>
                </button>
            </div>
            <div class="overlay-body look-scroll">${this.details(warning, level)}</div>`;
        if (inDialog) {
            return html`<dialog class="look-dialog" aria-label=${warning.event} @close=${this.dialogClosed} @click=${this.dialogClick}>
                ${content}
            </dialog>`;
        }
        return html`<div class="overlay" role="dialog" aria-label=${warning.event} tabindex="-1" @keydown=${this.overlayKey}>
            ${content}
        </div>`;
    }

    private overlayKey = (event: KeyboardEvent): void => {
        if (event.key === "Escape") {
            event.stopPropagation();
            this.close();
        }
    };

    /** Closes the overlay, and gives the focus back to the row it was opened from. */
    private close(): void {
        const key = this.opened;
        this.opened = undefined;
        void this.updateComplete.then(() =>
            [...this.renderRoot.querySelectorAll<HTMLElement>(".row")]
                .find((row) => row.dataset.key === key)
                ?.querySelector<HTMLElement>(".summary")
                ?.focus(),
        );
    }

    /** "päättyi ti 9.00" for a warning that has ended, "peruttu, ti 6.00" with its start for one that was cancelled. */
    private ended({ warning, cancelled }: Past, now: number): string {
        if (cancelled) {
            const start = warning.onset ?? warning.expires;
            return start === null
                ? this.text("common.cancelled_untimed")
                : this.text("common.cancelled", { time: this.moment(start, now) });
        }
        return this.text("common.ended", { time: this.moment(warning.expires!, now) });
    }

    /** "nyt – ti 3.00" for a warning in force, "ti 6.00 – ti 12.00" for one coming up, "from …" for one with no end. */
    private period(warning: Warning, active: boolean, now: number): string {
        const start = active || warning.onset === null ? this.text("common.now") : this.moment(warning.onset, now);
        return warning.expires === null
            ? this.text("common.from", { start })
            : this.text("common.period", { start, end: this.moment(warning.expires, now) });
    }

    private moment(time: string, now: number): string {
        return moment(time, now, this.language(), this.timeZone(), this.hour12());
    }

    /** The user's choice of clock in their profile. "language" leaves it to the language. */
    private hour12(): boolean | undefined {
        switch (this.hass?.locale?.time_format) {
            case "12":
                return true;
            case "24":
                return false;
            case "system":
                return formatter(undefined, { hour: "numeric" }).resolvedOptions().hour12;
            default:
                return undefined;
        }
    }

    /** A short name for a bar on the timeline. A type FMI adds later has none, and goes by the warning's own name. */
    private typeName(warning: Warning): string {
        const key = `types.${warning.type}`;
        const name = translate(this.language(), key);
        return name === key ? warning.event : name;
    }

    private toggle(key: string): void {
        // Held, a warning opens over the card, which doesn't slide or move.
        if (this.heightStyle()) {
            this.opened = key;
            this.focusOverlay = true;
            return;
        }
        this.opened = this.opened === key ? undefined : key;
        this.revealing = this.opened;
        // Lifted when the slide ends, or after a second in case no transition comes to say so.
        this.sliding = true;
        clearTimeout(this.slideTimer);
        this.slideTimer = setTimeout(() => (this.sliding = false), 1000);
    }

    /** A bar tapped on the timeline opens its row, which is then brought into view. One already open has no opening to wait for. */
    private show(key: string): void {
        if (this.opened !== key || this.heightStyle()) {
            this.toggle(key);
            return;
        }
        scrollTo([...this.renderRoot.querySelectorAll<HTMLElement>(".row")].find((element) => element.dataset.key === key));
    }

    /** Once a row a tap opened has slid open, scrolls the body or the page just enough to show it. */
    private opening = (event: TransitionEvent): void => {
        const row = (event.currentTarget as HTMLElement).closest<HTMLElement>(".row");
        if (event.propertyName !== "grid-template-rows" || event.target !== event.currentTarget) {
            return;
        }
        // Another row may still be sliding, as one reversed halfway ends before the one opening beside it.
        const moving = [...this.renderRoot.querySelectorAll(".expander")].some(
            (expander) => expander !== event.currentTarget && (expander.getAnimations?.().length ?? 0) > 0,
        );
        if (!moving) {
            this.sliding = false;
            clearTimeout(this.slideTimer);
        }
        if (row?.dataset.key !== this.revealing) {
            return;
        }
        this.revealing = undefined;
        scrollTo(row);
    };

    private heightStyle(): string {
        return heightStyle(this.config ?? {}, this.layout);
    }

    private measureSoon(): void {
        cancelAnimationFrame(this.frame ?? 0);
        this.frame = requestAnimationFrame(() => (this.config?.layout === "line" ? this.fitLine() : this.fillRows()));
    }

    /** Measures the line, as `measureLine()` says. */
    private fitLine(): void {
        const fit = measureLine(this.renderRoot, this.lineFit);
        if (fit.rest !== this.lineFit.rest || fit.label !== this.lineFit.label) {
            this.lineFit = fit;
        }
    }

    /**
     * Following its content in a sections view, the card ends on a whole row, so the cards under it stay on the rows. What
     * that leaves over goes to the list when it scrolls, and otherwise stays at the card's end. A row sliding open or shut
     * counts as it will be when the slide ends, so the card slides there with it rather than a row at a time.
     */
    private fillRows(): void {
        const card = this.renderRoot.querySelector<HTMLElement>("ha-card");
        if (!card) {
            return;
        }
        // A problem's message fills the card, so the card is measured without the height it was given for what it showed before.
        if (card.querySelector(":scope > .look-message")) {
            setSpare(card, 0, { gaps: 0, lines: 0 });
            card.style.minHeight = "";
            if (this.layout === "grid" && !this.heightStyle()) {
                card.style.minHeight = `${wholeRows(card.getBoundingClientRect().height - SLACK_PX)}px`;
            }
            return;
        }
        const body = card.querySelector<HTMLElement>(":scope > .body");
        const box = card.getBoundingClientRect();
        const style = getComputedStyle(card);
        const foot = px(style.paddingBottom) + px(style.borderBottomWidth);
        // Every measure below is taken as if the gaps and rows hadn't grown, so what they are given doesn't feed back into it.
        // Another element may be among them, such as the hidden one that card-mod puts first, so they are picked by name.
        const parts = [...card.children].filter((part) => part.matches(".look-header, .band, .empty, .body"));
        // The gaps between the card's parts down to the list, or to the last part without one, and the one inside the list.
        const gapsAbove = Math.max(body ? parts.indexOf(body) : parts.length - 1, 0);
        const gapsInside = body?.querySelector(":scope > .rows + .past") ? 1 : 0;
        const lines = body?.querySelectorAll(".summary").length ?? 0;
        const spare = { gaps: gapsAbove + gapsInside, lines };
        const grow = px(card.style.getPropertyValue("--grow"));
        const above = gapsAbove * grow;
        const inside = gapsInside * grow + lines * px(card.style.getPropertyValue("--row-grow"));
        const end = body
            ? (body.lastElementChild?.getBoundingClientRect().bottom ?? box.top)
            : (parts.at(-1)?.getBoundingClientRect().bottom ?? box.top);
        const last = end - (body ? inside : above);
        if (this.layout !== "grid" || this.heightStyle()) {
            card.style.minHeight = "";
            body?.style.removeProperty("max-height");
            if (!this.heightStyle()) {
                setSpare(card, 0, spare);
                return;
            }
            this.fitLanes(body, above, inside);
            if (!body) {
                setSpare(card, box.bottom - foot - last, spare);
                return;
            }
            const bodyBox = body.getBoundingClientRect();
            const content = body.scrollHeight > body.clientHeight ? body.scrollHeight - inside : last - bodyBox.top;
            setSpare(card, bodyBox.height + above - content, spare);
            return;
        }
        if (!body) {
            const height = wholeRows(last - box.top + foot - SLACK_PX);
            card.style.minHeight = `${height}px`;
            setSpare(card, height - (last - box.top + foot), spare);
            return;
        }
        const bodyBox = body.getBoundingClientRect();
        // A scroll height is a whole number, so a list that shows all of its content is measured by its box.
        const tall = (body.scrollHeight > body.clientHeight ? body.scrollHeight : bodyBox.height) + slideLeft(body) - inside;
        const rest = bodyBox.top - box.top + foot - above;
        const fill = filledHeights(rest, tall, listHeight(this.config ?? {}));
        card.style.minHeight = `${fill.card}px`;
        if (fill.list === undefined) {
            // The list shows all of its rows, so it isn't held to its greatest height, which what it grows by could pass.
            body.style.maxHeight = "none";
            setSpare(card, fill.card - rest - tall, spare);
        } else {
            body.style.maxHeight = `${fill.list}px`;
            setSpare(card, 0, spare);
        }
    }

    /**
     * Held, the timeline's lanes get their full height when the list still shows all of its rows under them, and share one
     * lane's height otherwise. The room is counted as it would be packed, so the answer doesn't change with the choice, and
     * without what the gaps have grown by above the list and inside it.
     */
    private fitLanes(body: HTMLElement | null, above: number, inside: number): void {
        const lanes = this.renderRoot.querySelectorAll(".lanes > .lane").length;
        if (!body || lanes < 2) {
            return;
        }
        const packing = (lanes - 1) * LANE_PX;
        const bodyBox = body.getBoundingClientRect();
        const content =
            (body.scrollHeight > body.clientHeight
                ? body.scrollHeight
                : (body.lastElementChild?.getBoundingClientRect().bottom ?? bodyBox.top) - bodyBox.top) - inside;
        const packedRoom = bodyBox.height + above + (this.roomy ? packing : 0);
        const roomy = content - SLACK_PX <= packedRoom - packing;
        if (roomy !== this.roomy) {
            this.roomy = roomy;
        }
    }

    /** The card's inline style: the height it is held to, or the most its list takes while it follows its content. */
    private cardStyle(): string {
        return this.heightStyle() || `--list: ${listHeight(this.config ?? {})}px`;
    }

    private timeZone(): string | undefined {
        return this.hass?.locale?.time_zone === "server" ? this.hass.config?.time_zone : undefined;
    }

    /** A text in the viewer's language, with `{name}` in it replaced, so a translation can put the value where it reads right. */
    private text(key: string, values: Record<string, string> = {}): string {
        return translate(this.language(), key).replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match);
    }

    private language(): string {
        return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
    }

    static get styles(): CSSResultGroup {
        return [
            lookScroll,
            lookHeader,
            lookLine,
            lookDialog,
            lookMessage,
            css`
                :host {
                    display: block;
                    height: 100%;
                    container-type: inline-size;
                }

                /*
                 * The card's host is the container its layout measures, so it follows its own width, in a sections view or
                 * not, and every width rule asks the same box. The title and the timeline's band stay, and only the list
                 * under them scrolls. Held to rows or a height, an opened warning covers the card under its title, and the
                 * card is never lower than its title, the band and a row. Clipped, not hidden, which would make the card a
                 * scroller that bringing a row into view could scroll out of place. Positioned, for the overlay.
                 */
                ha-card {
                    /* ha-card's own transition covers every property, so a change in the rows filled would animate. Only a slide does. */
                    transition: none;
                    position: relative;
                    overflow: clip;
                    box-sizing: border-box;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    --look-pad: 16px;
                    padding: var(--look-pad);
                    font-variant-numeric: tabular-nums;
                }

                @container (max-width: 399px) {
                    ha-card {
                        --look-pad: 12px;
                    }
                }

                /* The card's height follows a row's slide, instead of moving on Home Assistant's own transition. */
                ha-card.sliding {
                    transition: min-height var(--ha-animation-duration-normal, 250ms) ease;
                }

                ha-card > * {
                    flex: none;
                }

                /*
                 * Never sideways, where a turning chevron would otherwise flash a scrollbar for a moment. It reaches out over
                 * the card's padding at its start too, so its clipped edges don't cut a row's highlight, which reaches past
                 * the row's start. Its end is the shared scroller's.
                 */
                ha-card > .body {
                    margin-inline-start: calc(-1 * var(--look-pad));
                    padding-inline-start: var(--look-pad);
                    flex: 1 1 auto;
                    min-height: 0;
                    overflow-x: hidden;
                }

                /* Following its content, the list is as tall as its rows, up to the height the config gives it. */
                ha-card.follows > .body {
                    flex: 0 1 auto;
                    max-height: var(--list);
                }

                /* The shared header's title is a heading here, without a heading's margins. */
                h1.look-title {
                    margin: 0;
                }

                /* As high as a warning's row, so the card keeps to its rows. */
                .empty {
                    display: flex;
                    align-items: center;
                    min-height: 32px;
                }

                /* In a narrow card the text wraps. */
                .empty > .look-message {
                    flex: 0 1 auto;
                }

                /* The icon's circle is drawn 2px inside its box, so the box moves left to line the circle up with the title. */
                .empty ha-icon {
                    margin-inline-start: -2px;
                    color: var(--success-color, #43a047);
                }

                /* Under a header with an icon, it is centred on the header's icon, and the text starts where the title does. */
                .look-header:has(.look-disc) ~ .empty ha-icon {
                    margin-inline: 6px;
                }

                /*
                 * The gaps between the parts grow by --grow while the content leaves room under it. The list keeps apart from
                 * the timeline and the warnings that have ended from the line, even with no room left over.
                 */
                ha-card > .look-header ~ .band,
                ha-card > .look-header ~ .empty,
                ha-card > .look-header ~ .body {
                    margin-top: var(--grow, 0px);
                }

                ha-card > .band + .body,
                ha-card > .empty + .body {
                    margin-top: calc(8px + var(--grow, 0px));
                }

                /* The label at now and the days make one step, each lane another. */
                .timeline {
                    position: relative;
                    padding-top: 16px;
                }

                .now-label {
                    position: absolute;
                    top: 0;
                    transform: translateX(-50%);
                    font-size: 11px;
                    line-height: 14px;
                    color: var(--primary-text-color);
                }

                .lanes {
                    position: relative;
                }

                .lane {
                    position: relative;
                    height: 32px;
                }

                .midnight,
                .now {
                    position: absolute;
                    top: 0;
                    bottom: 0;
                }

                .midnight {
                    width: 1px;
                    background: var(--divider-color);
                }

                /* Behind the bars, which come after it. */
                .now {
                    width: 2px;
                    margin-left: -1px;
                    background: var(--primary-text-color);
                    opacity: 0.7;
                }

                .now-label,
                .now {
                    pointer-events: none;
                }

                .bar {
                    position: absolute;
                    cursor: pointer;
                    top: 5px;
                    box-sizing: border-box;
                    min-width: 22px;
                    height: 22px;
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    column-gap: 4px;
                    padding: 0 3px;
                    border-radius: 6px;
                    font-size: 12px;
                    line-height: 22px;
                    white-space: nowrap;
                    overflow: hidden;
                }

                .bar ha-icon {
                    --mdc-icon-size: 16px;
                    flex: none;
                    width: 16px;
                    height: 22px;
                    display: inline-flex;
                    align-items: center;
                }

                /* A label that doesn't fit whole wraps to a second line, which the bar's height hides, leaving the icon alone. */
                .bar .label {
                    flex: none;
                }

                /* On a card narrower than 434 px, 400 inside its padding, the bars are too short to name. The rows say what each is. */
                @container (max-width: 433px) {
                    .bar .label {
                        display: none;
                    }
                }

                /* Held, the lanes share one lane's step: two are bars with a small icon, more are thin bars alone. */
                .lanes.packed .lane {
                    height: var(--lane);
                }

                .lanes.packed .bar {
                    top: 1px;
                    height: calc(var(--lane) - 2px);
                    border-radius: 4px;
                    line-height: normal;
                }

                .lanes.packed .bar .label {
                    display: none;
                }

                .lanes.packed .bar ha-icon {
                    --mdc-icon-size: 12px;
                    width: 12px;
                    height: 14px;
                }

                .lanes.packed.thin .bar ha-icon {
                    display: none;
                }

                .days {
                    position: relative;
                    box-sizing: border-box;
                    height: 16px;
                    border-top: 1px solid var(--divider-color);
                    font-size: 12px;
                    line-height: 15px;
                    color: var(--secondary-text-color);
                }

                .days span {
                    position: absolute;
                    padding-left: 4px;
                }

                .row {
                    display: flex;
                    gap: 10px;
                }

                /* A line drawn between the rows, not a border, which would take a pixel off the step. */
                .row + .row {
                    box-shadow: inset 0 1px var(--divider-color);
                }

                .stripe {
                    flex: none;
                    width: 4px;
                    margin: calc(8px + var(--row-grow, 0px) / 2) 0;
                    border-radius: 2px;
                }

                .row-body {
                    flex: 1;
                    min-width: 0;
                }

                .summary {
                    position: relative;
                    isolation: isolate;
                    display: grid;
                    grid-template-columns: 24px minmax(0, 1fr) 15px;
                    align-items: center;
                    gap: 10px;
                    width: 100%;
                    padding: calc(4px + var(--row-grow, 0px) / 2) 0;
                    border: none;
                    background: none;
                    color: inherit;
                    font: inherit;
                    font-size: 14px;
                    text-align: left;
                    cursor: pointer;
                }

                /* Drawn inside, where the body's clipped edges can't cut it. */
                .summary:focus-visible {
                    outline: 2px solid var(--primary-color);
                    outline-offset: -2px;
                }

                /*
                 * The name and the time on one line while both fit whole, a row of 32 px with the summary's padding; the time
                 * moves under the name when they don't, on a line of its own just under it. Centred on the line, not on a
                 * shared baseline, which for the name's and the time's two sizes would add a pixel to it.
                 */
                .text {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 0 10px;
                    min-width: 0;
                    line-height: 24px;
                }

                /* One line, cut short when even a line of its own is too narrow. An opened row shows it whole. */
                .name {
                    flex: 1 1 auto;
                    min-width: 0;
                    overflow: hidden;
                    white-space: nowrap;
                    text-overflow: ellipsis;
                }

                .summary[aria-expanded="true"] .name {
                    white-space: normal;
                    overflow-wrap: anywhere;
                }

                .time {
                    font-size: 13px;
                    line-height: 16px;
                    color: var(--secondary-text-color);
                }

                /* The arrow is narrower than its icon, so the icon stands in a box that clips it, the arrow ending at the row's end. */
                .chev-end {
                    display: flex;
                    justify-content: flex-end;
                    width: 15px;
                    overflow: hidden;
                }

                .chevron {
                    --mdc-icon-size: 20px;
                    flex: none;
                    display: flex;
                    line-height: 0;
                    width: 20px;
                    height: 20px;
                    color: var(--secondary-text-color);
                    transition: transform var(--ha-animation-duration-normal, 250ms) ease;
                }

                .summary[aria-expanded="true"] .chevron {
                    transform: rotate(90deg);
                }

                /* Lit from 4 px before the stripe to 4 px past the chevron, under what it holds. */
                .summary::after {
                    content: "";
                    position: absolute;
                    z-index: -1;
                    inset: 2px -4px 2px -18px;
                    border-radius: 8px;
                }

                /* The scrollbar is 1 px out of the padding's middle, so it stays off a row's lit area. */
                @container (max-width: 399px) {
                    ha-card > .body {
                        --look-before-bar: 5px;
                    }
                }

                @media (hover: hover) {
                    .summary:hover::after {
                        background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
                    }

                    .summary:hover .chevron {
                        color: var(--primary-text-color);
                    }

                    .bar:hover {
                        box-shadow: 0 0 0 3px color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
                    }

                    .close:hover {
                        background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
                        color: var(--primary-text-color);
                    }

                    .l-tap:hover {
                        background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
                    }
                }

                .upcoming .summary ha-icon,
                .upcoming .name,
                .l-upcoming {
                    opacity: 0.75;
                }

                .look-line-main.l-quiet {
                    color: var(--success-color, #43a047);
                }

                .l-tap {
                    cursor: pointer;
                }

                .l-tap:focus-visible {
                    outline: 2px solid var(--primary-color);
                    outline-offset: -2px;
                }

                /* The line's warning, opened over the card in the top layer, where no column or card clips it. */
                .look-dialog {
                    padding: 4px 16px 16px;
                }

                /*
                 * The warnings that have ended are a panel under the rest, named on its first line and dimmed. A lit row keeps
                 * 4 px from the panel's sides and bottom, and the name as much room under it, to the first lit row, as over it.
                 */
                .past {
                    padding: 0 8px 2px;
                    border-radius: 10px;
                    background: color-mix(in srgb, var(--secondary-text-color) 6%, transparent);
                }

                .rows + .past {
                    margin-top: calc(10px + var(--grow, 0px));
                }

                /*
                 * The bar starts and ends where the rows' text does, 4 px inside the first and last rows and more as they grow, and is level with
                 * the edge of the panel of warnings that have ended where that panel starts or ends the list.
                 */
                .body::-webkit-scrollbar-track {
                    margin-block: calc(4px + var(--row-grow, 0px) / 2);
                }

                .body:has(> .past:first-child)::-webkit-scrollbar-track {
                    margin-top: 0;
                }

                .body:has(> .past:last-child)::-webkit-scrollbar-track {
                    margin-bottom: 0;
                }

                .past-label {
                    padding: 10px 0 8px;
                    font-size: 14px;
                    font-weight: 600;
                    line-height: 20px;
                }

                .past .summary::after {
                    right: -4px;
                }

                .past .stripe,
                .past .summary > ha-icon,
                .past .name,
                .past .time {
                    opacity: 0.55;
                }

                /*
                 * Under the title, or over the whole card without one, its details scrolling when they are long. Focusable only
                 * so a click on its text keeps the focus, and Escape, inside it, so it has no ring of its own.
                 */
                .overlay {
                    outline: none;
                    position: absolute;
                    inset: 0;
                    display: flex;
                    flex-direction: column;
                    padding: var(--look-pad);
                    /* The card's own background laid over the page's, so the overlay looks like the card but hides what is under it. */
                    background:
                        linear-gradient(
                            var(--ha-card-background, var(--card-background-color, #fff)),
                            var(--ha-card-background, var(--card-background-color, #fff))
                        ),
                        var(--primary-background-color, #fff);
                    animation: overlay-in var(--ha-animation-duration-normal, 250ms) ease;
                }

                ha-card.titled .overlay {
                    top: calc(var(--look-pad) + 32px);
                    padding-top: 8px;
                }

                /* The line under the title, clear of the title's icon. The overlay starts above it, to hide what is under the gap. */
                ha-card.titled .overlay::before {
                    content: "";
                    position: absolute;
                    inset: 7px 0 auto;
                    height: 1px;
                    background: var(--divider-color);
                }

                @keyframes overlay-in {
                    from {
                        opacity: 0;
                        transform: translateY(8px);
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .overlay {
                        animation: none;
                    }
                }

                .overlay-head {
                    flex: none;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-height: 48px;
                    padding-right: 4px;
                }

                .overlay-head .stripe {
                    align-self: stretch;
                    margin: 10px 0;
                }

                .overlay-title {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                }

                .overlay-title .name {
                    font-weight: var(--ha-font-weight-medium, 500);
                    line-height: 20px;
                }

                .overlay-title .time {
                    line-height: 18px;
                }

                .close {
                    flex: none;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 40px;
                    height: 40px;
                    padding: 0;
                    border: none;
                    border-radius: 50%;
                    background: none;
                    color: var(--secondary-text-color);
                    cursor: pointer;
                }

                .close:focus-visible {
                    outline: 2px solid var(--primary-color);
                    outline-offset: -2px;
                }

                .overlay-body {
                    flex: 1 1 auto;
                    min-height: 0;
                }

                /* The details are always there, folded to nothing and inert while the row is closed, so opening can slide. */
                .expander {
                    display: grid;
                    grid-template-rows: 0fr;
                    transition: grid-template-rows var(--ha-animation-duration-normal, 250ms) ease;
                }

                .expander.open {
                    grid-template-rows: 1fr;
                }

                .clip {
                    min-height: 0;
                    overflow: hidden;
                }

                /* Over in a moment rather than not at all, so the row is still brought into view when it ends. */
                @media (prefers-reduced-motion: reduce) {
                    .expander,
                    .chevron,
                    ha-card.sliding {
                        transition-duration: 1ms;
                    }
                }

                .details {
                    display: grid;
                    gap: 4px;
                    padding: 0 0 10px 34px;
                    font-size: 13px;
                    line-height: 1.4;
                    overflow-wrap: anywhere;
                }

                .visually-hidden {
                    position: absolute;
                    width: 1px;
                    height: 1px;
                    overflow: hidden;
                    clip-path: inset(50%);
                    white-space: nowrap;
                }

                .level {
                    font-weight: var(--ha-font-weight-medium, 500);
                }

                .impacts {
                    font-style: italic;
                    color: var(--secondary-text-color);
                }

                .probability {
                    color: var(--secondary-text-color);
                }
            `,
            fadeStyles,
        ];
    }
}

/**
 * Scrolls the list, and the page, just enough to show a row opened in a card that follows its content. A held card opens
 * a warning over itself instead.
 */
function scrollTo(row: HTMLElement | null | undefined): void {
    const behavior = (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false) ? "auto" : "smooth";
    row?.scrollIntoView({ block: "nearest", behavior });
}

/**
 * The least rows the card can be held to: its padding and border (34 px), the title (32), the timeline's band when it is
 * shown (64) and the first line of a warning's row (32), on whole rows of 64. The title never tips it over a row, so it
 * isn't counted. The rest of a row that wraps scrolls with the other rows.
 */
function minRows(config: Pick<FmiWarningsCardConfig, "show_timeline">): number {
    return config.show_timeline === false ? 2 : 3;
}

/** How much a list grows or shrinks once its rows' slides end: an open fold at its details, a shut one at nothing. */
function slideLeft(body: HTMLElement): number {
    return [...body.querySelectorAll<HTMLElement>(".expander")].reduce((sum, expander) => {
        const end = expander.classList.contains("open")
            ? (expander.querySelector<HTMLElement>(".details")?.getBoundingClientRect().height ?? 0)
            : 0;
        return sum + end - expander.getBoundingClientRect().height;
    }, 0);
}

/**
 * Gives the room the content leaves under it to the gaps between the card's parts, each growing by up to 12 px, and what
 * is more to the warnings' rows, each growing by up to 8 px, so a card its content doesn't fill exactly has no hole at
 * its end. What is still more stays under the last part. Each share is rounded down to 1/64 px and half a pixel is left
 * unplaced, so the card can't bounce between two heights.
 */
function setSpare(card: HTMLElement, room: number, { gaps, lines }: { gaps: number; lines: number }): void {
    const share = (left: number, count: number, most: number) =>
        count > 0 && left > 0 ? Math.min(most, Math.floor((left / count) * 64) / 64) : 0;
    const grow = share(room - 0.5, gaps, GROW_PX);
    const rowGrow = share(room - 0.5 - grow * gaps, lines, ROW_GROW_PX);
    for (const [name, value] of [
        ["--grow", grow],
        ["--row-grow", rowGrow],
    ] as const) {
        if (px(card.style.getPropertyValue(name)) !== value) {
            card.style.setProperty(name, `${value}px`);
        }
    }
}

function px(value: string): number {
    return parseFloat(value) || 0;
}

function icon(warning: Warning): string {
    return TYPE_ICONS[warning.type] ?? FALLBACK_ICON;
}

/**
 * A key per row. FMI gives a warning a new id each time it reissues it, usually unchanged, so a row goes by what the
 * warning is instead, numbered as a last resort when two are alike even in their areas.
 */
function rowKeys(shown: Shown[]): Map<Warning, string> {
    const seen = new Map<string, number>();
    return new Map(
        shown.map(({ warning }) => {
            // The areas tell apart twins such as the same warning for two sea areas, which FMI may list in either order.
            const areas = Array.isArray(warning.areas) ? warning.areas : [];
            // The start as a moment, as a reissue may write the same one with another offset.
            const onset = warning.onset === null ? "" : Date.parse(warning.onset);
            const key = `${warning.type}|${warning.level}|${onset}|${areas.join(",")}`;
            const count = seen.get(key) ?? 0;
            seen.set(key, count + 1);
            return [warning, count ? `${key}#${count}` : key];
        }),
    );
}

interface CardRegistration {
    type: string;
    name: string;
    description: string;
    documentationURL?: string;
    preview?: boolean;
}

// Anyone who installed the card on its own before it came with the integration may still load that copy too, as a
// dashboard resource of its own. Whichever loads first is the card, and the other stays out of the way.
if (!customElements.get("fmi-warnings-card")) {
    console.info(
        `%c  FMI-WARNINGS-CARD \n%c  ${CARD_VERSION}    `,
        "color: orange; font-weight: bold; background: black",
        "color: white; font-weight: bold; background: dimgray",
    );

    const registry = window as unknown as { customCards?: CardRegistration[] };
    registry.customCards = registry.customCards ?? [];
    registry.customCards.push({
        type: "fmi-warnings-card",
        name: translate(browserLanguage(), "common.name"),
        description: translate(browserLanguage(), "common.description"),
        documentationURL: "https://github.com/jesmak/fmi#warnings-card",
        preview: true,
    });
    customElements.define("fmi-warnings-card", FmiWarningsCard);
}

declare global {
    interface HTMLElementTagNameMap {
        "fmi-warnings-card": FmiWarningsCard;
    }
}
