import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import "../src/fmi-warnings-card";
import type { FmiWarningsCard } from "../src/fmi-warnings-card";
import type { HomeAssistant } from "../src/hass";
import type { Warning } from "../src/types";

const ENTITY = "sensor.fmi_example_warning_level";
// Monday 19 October 2026, 14.00 in Finland.
const NOW = Date.parse("2026-10-19T14:00:00+03:00");

// Made-up warnings, shaped like the ones the fmi integration writes.
const WIND: Warning = {
    id: "urn:oid:fmi.example.1",
    type: "wind",
    level: "orange",
    event: "Tuulivaroitus maa-alueille",
    onset: "2026-10-19T12:00:00+03:00",
    expires: "2026-10-20T03:00:00+03:00",
    description: "Lounaistuulen puuskat 20–25 m/s.",
    impacts: "Puita voi kaatua. Sähkökatkot ovat mahdollisia.",
    probability: 60,
};

const PEDESTRIANS: Warning = {
    id: "urn:oid:fmi.example.2",
    type: "pedestrianSafety",
    level: "yellow",
    event: "Jalankulkusäävaroitus",
    onset: "2026-10-20T06:00:00+03:00",
    expires: "2026-10-20T12:00:00+03:00",
    description: "Jalkakäytävät ovat paikoin erittäin liukkaita.",
};

function hass(state: string, warnings: unknown[] = []): HomeAssistant {
    return {
        locale: { language: "fi", time_zone: "server" },
        config: { time_zone: "Europe/Helsinki" },
        states: {
            [ENTITY]: {
                entity_id: ENTITY,
                state,
                last_changed: "2026-10-19T11:00:00+00:00",
                attributes: { warning_types: ["wind", "pedestrianSafety"], active_warnings: 1, warnings },
            },
            "sensor.other": { entity_id: "sensor.other", state: "1", last_changed: "", attributes: {} },
        },
    };
}

async function card(state: HomeAssistant, config: Record<string, unknown> = { entity: ENTITY }, layout?: string): Promise<FmiWarningsCard> {
    const element = document.createElement("fmi-warnings-card") as FmiWarningsCard;
    element.setConfig({ type: "custom:fmi-warnings-card", ...config } as never);
    element.hass = state;
    element.layout = layout;
    document.body.append(element);
    await element.updateComplete;
    return element;
}

function text(node: Element | null | undefined): string {
    return (node?.textContent ?? "").replace(/\s+/g, " ").trim();
}

function iconOf(root: ShadowRoot): string | null | undefined {
    return root.querySelector(".look-disc ha-icon")?.getAttribute("icon");
}

describe("fmi-warnings-card", () => {
    beforeEach(() => {
        vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval"] });
    });

    afterEach(() => {
        vi.useRealTimers();
        document.body.innerHTML = "";
    });

    it("shows a row per warning, the one in force from now and the one coming up from its start", async () => {
        const root = (await card(hass("orange", [PEDESTRIANS, WIND]))).shadowRoot!;
        expect([...root.querySelectorAll(".summary")].map(text)).toEqual([
            "Oranssi varoitus Tuulivaroitus maa-alueille nyt – ti 3.00",
            "Keltainen varoitus Jalankulkusäävaroitus ti 6.00 – ti 12.00",
        ]);
        expect(root.querySelectorAll(".row.upcoming").length).toBe(1);
        expect(root.querySelectorAll(".bar").length).toBe(2);
        // The pedestrian warning starts after the wind warning ends, so the two share a lane.
        expect(root.querySelectorAll(".lane").length).toBe(1);
    });

    it("opens a warning's details on a tap and closes them on another", async () => {
        const element = await card(hass("orange", [WIND]));
        const summary = element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!;
        const expander = element.shadowRoot!.querySelector(".expander")!;
        expect(expander.hasAttribute("inert")).toBe(true);
        summary.click();
        await element.updateComplete;
        expect(expander.hasAttribute("inert")).toBe(false);
        expect(text(element.shadowRoot!.querySelector(".details"))).toBe(
            "Oranssi varoitus Lounaistuulen puuskat 20–25 m/s. Puita voi kaatua. Sähkökatkot ovat mahdollisia. Todennäköisyys 60 %",
        );
        expect(summary.getAttribute("aria-expanded")).toBe("true");
        summary.click();
        await element.updateComplete;
        expect(expander.hasAttribute("inert")).toBe(true);
    });

    it("keeps an open warning in its own row when one above it ends, without opening or scrolling again", async () => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]));
        element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".summary")[1].click();
        await element.updateComplete;
        const row = element.shadowRoot!.querySelectorAll<HTMLElement>(".row")[1];
        const expander = row.querySelector(".expander")!;
        // The tapped row has slid open and been shown.
        row.scrollIntoView = vi.fn();
        expander.dispatchEvent(transitionEnd());
        expect(row.scrollIntoView).toHaveBeenCalledTimes(1);
        // The wind warning ends, and the open row moves up into the first place.
        vi.setSystemTime(Date.parse("2026-10-20T03:00:30+03:00"));
        vi.advanceTimersByTime(60_000);
        await element.updateComplete;
        const rows = element.shadowRoot!.querySelectorAll<HTMLElement>(".row");
        expect(rows.length).toBe(1);
        expect(rows[0]).toBe(row);
        expect(expander.classList.contains("open")).toBe(true);
        expander.dispatchEvent(transitionEnd());
        expect(row.scrollIntoView).toHaveBeenCalledTimes(1);
    });

    it("keeps one warning open at a time, closing the previous one when another opens", async () => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]));
        const [first, second] = element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".summary");
        first.click();
        await element.updateComplete;
        second.click();
        await element.updateComplete;
        expect([first, second].map((button) => button.getAttribute("aria-expanded"))).toEqual(["false", "true"]);
    });

    it("brings an opened row into view once it has opened, and not when it closes", async () => {
        const element = await card(hass("orange", [WIND]));
        const row = element.shadowRoot!.querySelector<HTMLElement>(".row")!;
        const scroll = vi.fn();
        row.scrollIntoView = scroll;
        const end = () => element.shadowRoot!.querySelector(".expander")!.dispatchEvent(transitionEnd());
        element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
        await element.updateComplete;
        end();
        expect(scroll).toHaveBeenCalledTimes(1);
        expect(scroll.mock.calls[0][0]).toMatchObject({ block: "nearest" });
        element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
        await element.updateComplete;
        end();
        expect(scroll).toHaveBeenCalledTimes(1);
    });

    it("opens a warning's row from its bar on the timeline, or brings it into view if it is open already", async () => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]));
        const bar = element.shadowRoot!.querySelectorAll<HTMLElement>(".bar")[1];
        const row = element.shadowRoot!.querySelectorAll<HTMLElement>(".row")[1];
        row.scrollIntoView = vi.fn();
        bar.click();
        await element.updateComplete;
        expect(element.shadowRoot!.querySelectorAll(".summary")[1].getAttribute("aria-expanded")).toBe("true");
        row.querySelector(".expander")!.dispatchEvent(transitionEnd());
        expect(row.scrollIntoView).toHaveBeenCalledTimes(1);
        bar.click();
        await element.updateComplete;
        expect(element.shadowRoot!.querySelectorAll(".summary")[1].getAttribute("aria-expanded")).toBe("true");
        expect(row.scrollIntoView).toHaveBeenCalledTimes(2);
    });

    it("moves a warning to in force on the minute it starts, with no change to the sensor", async () => {
        const element = await card(hass("none", [PEDESTRIANS]));
        vi.setSystemTime(Date.parse("2026-10-20T05:59:30+03:00"));
        vi.advanceTimersByTime(60_000);
        await element.updateComplete;
        expect(element.shadowRoot!.querySelector(".row.upcoming")).toBeNull();
        expect(text(element.shadowRoot!.querySelector(".time"))).toBe("nyt – ti 12.00");
    });

    it("redraws for the time when it is shown again, even when a new hass comes with it", async () => {
        const state = hass("none", [PEDESTRIANS]);
        const element = await card(state);
        element.remove();
        vi.setSystemTime(Date.parse("2026-10-20T07:00:00+03:00"));
        document.body.append(element);
        element.hass = { ...state, states: { ...state.states, "sensor.other": { ...state.states["sensor.other"]!, state: "2" } } };
        await element.updateComplete;
        expect(element.shadowRoot!.querySelector(".row.upcoming")).toBeNull();
    });

    it("opens only the warning tapped when another of the same type starts at the same time", async () => {
        const element = await card(hass("orange", [WIND, { ...WIND, id: "urn:oid:fmi.example.3", level: "yellow" }]));
        element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
        await element.updateComplete;
        expect(element.shadowRoot!.querySelectorAll(".expander:not([inert])").length).toBe(1);
    });

    it("opens only the warning tapped when another is alike in type, level and start, even in its areas", async () => {
        const twin = { ...WIND, id: "urn:oid:fmi.example.4", description: "Toinen merialue." };
        const element = await card(hass("orange", [WIND, twin]));
        element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
        await element.updateComplete;
        expect(element.shadowRoot!.querySelectorAll(".expander:not([inert])").length).toBe(1);
    });

    it("keeps twins for two sea areas in their own rows when the first one ends", async () => {
        const first = { ...WIND, areas: ["Merialue A"], expires: "2026-10-19T15:00:00+03:00", description: "Alue A." };
        const second = {
            ...WIND,
            id: "urn:oid:fmi.example.5",
            areas: ["Merialue B"],
            expires: "2026-10-19T20:00:00+03:00",
            description: "Alue B.",
        };
        const element = await card(hass("orange", [first, second]));
        element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".summary")[1].click();
        await element.updateComplete;
        const row = element.shadowRoot!.querySelectorAll<HTMLElement>(".row")[1];
        vi.setSystemTime(Date.parse("2026-10-19T15:00:30+03:00"));
        vi.advanceTimersByTime(60_000);
        await element.updateComplete;
        const rows = element.shadowRoot!.querySelectorAll<HTMLElement>(".row");
        expect(rows.length).toBe(1);
        expect(rows[0]).toBe(row);
        expect(rows[0].querySelector(".summary")!.getAttribute("aria-expanded")).toBe("true");
        expect(text(rows[0].querySelector(".details"))).toContain("Alue B.");
    });

    it("keeps a warning open when its reissue writes the same start with another offset", async () => {
        const element = await card(hass("orange", [WIND]));
        element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
        await element.updateComplete;
        element.hass = hass("orange", [{ ...WIND, id: "urn:oid:fmi.example.8", onset: "2026-10-19T09:00:00Z" }]);
        await element.updateComplete;
        expect(element.shadowRoot!.querySelector(".summary")!.getAttribute("aria-expanded")).toBe("true");
    });

    it("draws a warning whose areas aren't a list rather than breaking", async () => {
        const root = (await card(hass("orange", [{ ...WIND, areas: "Merialue" as never }]))).shadowRoot!;
        expect(root.querySelectorAll(".row").length).toBe(1);
    });

    it("forgets an opened warning that has gone, so it doesn't come back open by itself", async () => {
        const yellow = { ...WIND, level: "yellow" as const };
        const element = await card(hass("yellow", [yellow]));
        element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
        await element.updateComplete;
        element.hass = hass("orange", [{ ...yellow, id: "urn:oid:fmi.example.6", level: "orange" }]);
        await element.updateComplete;
        element.hass = hass("yellow", [{ ...yellow, id: "urn:oid:fmi.example.7" }]);
        await element.updateComplete;
        expect(element.shadowRoot!.querySelector(".summary")!.getAttribute("aria-expanded")).toBe("false");
    });

    it.each([
        ["held to a height", undefined, { height: 240 }, ["fade-bottom"]],
        ["held by rows in a sections view", "grid", { grid_options: { rows: 4 } }, ["fade-bottom"]],
        ["held by the older layout options' rows in a sections view", "grid", { layout_options: { grid_rows: 4 } }, ["fade-bottom"]],
        ["following its content up to its list's rows", undefined, {}, ["fade-bottom"]],
        ["following its content in a sections view", "grid", { grid_options: { rows: "auto" } }, ["fade-bottom"]],
    ])("fades the bottom edge of a list that runs past it when %s", async (_name, layout, extra, expected) => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]), { entity: ENTITY, ...extra }, layout);
        const body = element.shadowRoot!.querySelector<HTMLElement>(".body")!;
        Object.defineProperty(body, "scrollHeight", { value: 600, configurable: true });
        Object.defineProperty(body, "clientHeight", { value: 200, configurable: true });
        element.requestUpdate();
        await element.updateComplete;
        expect(["fade-top", "fade-bottom"].filter((name) => body.classList.contains(name))).toEqual(expected);
    });

    it("hides the list's scrollbar only when asked to, leaving the fade", async () => {
        for (const [hide, hidden] of [
            [undefined, false],
            [true, true],
        ] as const) {
            const element = await card(hass("orange", [WIND]), { entity: ENTITY, hide_scrollbar: hide });
            const body = element.shadowRoot!.querySelector(".body")!;
            expect([body.classList.contains("fades"), body.classList.contains("scroll-hidden")]).toEqual([true, hidden]);
        }
    });

    it("is held by its rows once moved into a sections view, even when another entity's change comes with it", async () => {
        const state = hass("orange", [WIND]);
        const element = await card(state, { entity: ENTITY, grid_options: { rows: 4 } });
        expect(element.shadowRoot!.querySelector("ha-card")!.getAttribute("style")).toBe("--list: 256px");
        element.layout = "grid";
        element.hass = { ...state, states: { ...state.states, "sensor.other": { ...state.states["sensor.other"]!, state: "2" } } };
        await element.updateComplete;
        expect(element.shadowRoot!.querySelector("ha-card")!.getAttribute("style")).toBe("height: 100%");
    });

    it("has its own title without one, another in the viewer's language, and none when it is only spaces", async () => {
        const title = async (config: Record<string, unknown>, language = "fi") => {
            const state = hass("orange", [WIND]);
            const root = (await card({ ...state, locale: { ...state.locale, language } }, { entity: ENTITY, ...config })).shadowRoot!;
            return text(root.querySelector(".look-title"));
        };
        expect(await title({})).toBe("Säävaroitukset");
        expect(await title({}, "en")).toBe("Weather warnings");
        expect(await title({ title: "Mökki" })).toBe("Mökki");
        expect(await title({ title: 2026 })).toBe("2026");
        expect(await title({ title: "   " })).toBe("");
    });

    it("says from when a warning has no end, and now when it has no start", async () => {
        const open = { ...WIND, expires: null };
        const unstarted = { ...PEDESTRIANS, onset: null };
        const root = (await card(hass("orange", [open, unstarted]))).shadowRoot!;
        expect([...root.querySelectorAll(".row .time")].map(text)).toEqual(["nyt – ti 12.00", "nyt alkaen"]);
    });

    it("draws a type it doesn't know with a general icon, its bar named by the warning itself", async () => {
        const ash = { ...WIND, type: "volcanicAsh", event: "Tuhkavaroitus" };
        const root = (await card(hass("orange", [ash]))).shadowRoot!;
        expect(root.querySelector(".summary > ha-icon")!.getAttribute("icon")).toBe("mdi:alert-outline");
        expect(text(root.querySelector(".bar .label"))).toBe("Tuhkavaroitus");
    });

    it("puts the title and the timeline's band ahead of the body when held, and only the rows in it", async () => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]), { entity: ENTITY, title: "Varoitukset", height: 200 });
        const haCard = element.shadowRoot!.querySelector("ha-card")!;
        expect([...haCard.children].map((child) => child.classList[0])).toEqual(["look-header", "band", "body"]);
        expect([...haCard.querySelector(".band")!.children].map((child) => child.className)).toEqual(["timeline"]);
        expect([...haCard.querySelector(".body")!.children].map((child) => child.className)).toEqual(["rows"]);
        expect([...haCard.querySelector(".rows")!.children].map((child) => child.classList.contains("row"))).toEqual([true, true]);
    });

    it("shows times in the browser's own zone when the profile asks for it", async () => {
        // The tests run in UTC, so the wind warning's end at 3.00 in Finland is 0.00 in the browser.
        const state = { ...hass("orange", [WIND]), locale: { language: "fi", time_zone: "local" } } as HomeAssistant;
        expect(text((await card(state)).shadowRoot!.querySelector(".time"))).toBe("nyt – ti 0.00");
    });

    it("follows the clock chosen in the user's profile", async () => {
        const state = { ...hass("orange", [WIND]), locale: { language: "en", time_zone: "server", time_format: "24" } } as HomeAssistant;
        expect(text((await card(state)).shadowRoot!.querySelector(".time"))).toBe("now – Tue 03:00");
    });

    it("has a header for a title or an icon alone, and none without both", async () => {
        const root = async (config: Record<string, unknown>) =>
            (await card(hass("orange", [WIND]), { entity: ENTITY, ...config })).shadowRoot!;
        const alone = await root({ title: " ", icon: "mdi:alert" });
        expect(iconOf(alone)).toBe("mdi:alert");
        expect(alone.querySelector("ha-card")!.classList.contains("titled")).toBe(true);
        const titled = await root({ icon_mode: "custom" });
        expect(text(titled.querySelector(".look-header"))).toBe("Säävaroitukset");
        expect(iconOf(titled)).toBeUndefined();
        const none = await root({ title: " ", icon_mode: "custom" });
        expect(none.querySelector(".look-header")).toBeNull();
        expect(none.querySelector("ha-card")!.classList.contains("titled")).toBe(false);
    });

    // A yellow warning in force since the morning, which the orange one in force outranks.
    const EARLIER: Warning = { ...PEDESTRIANS, onset: "2026-10-19T08:00:00+03:00", expires: "2026-10-19T20:00:00+03:00" };

    it.each([
        ["the most severe in force", [EARLIER, WIND], "mdi:weather-windy", "orange", false],
        ["the next to start, dimmed, while none is in force", [PEDESTRIANS], "mdi:walk", "amber", true],
        ["a green check with none", [], "mdi:check-circle-outline", "success", false],
    ])("takes its icon and colour in both layouts from %s", async (_name, warnings, icon, color, dimmed) => {
        for (const layout of ["full", "line"]) {
            const root = (await card(hass("orange", warnings), { entity: ENTITY, layout })).shadowRoot!;
            const disc = root.querySelector<HTMLElement>(".look-disc")!;
            expect(iconOf(root)).toBe(icon);
            expect(disc.getAttribute("style")).toContain(`--${color}-color`);
            expect(disc.classList.contains("l-upcoming")).toBe(dimmed);
        }
    });

    it("gives an icon of the user's own the same colour, unless the colour is off", async () => {
        for (const layout of ["full", "line"]) {
            const disc = async (config: Record<string, unknown>) =>
                (await card(hass("none", [PEDESTRIANS]), { entity: ENTITY, layout, ...config })).shadowRoot!.querySelector(".look-disc")!;
            const own = await disc({ icon: "mdi:alert" });
            expect(own.querySelector("ha-icon")!.getAttribute("icon")).toBe("mdi:alert");
            expect(own.getAttribute("style")).toContain("--amber-color");
            const plain = await disc({ icon_color: false });
            expect(plain.querySelector("ha-icon")!.getAttribute("icon")).toBe("mdi:walk");
            expect(plain.getAttribute("style")).toBeNull();
            expect(plain.classList.contains("l-upcoming")).toBe(false);
            // Automatic leaves an icon kept in the YAML unread.
            const auto = await disc({ icon_mode: "auto", icon: "mdi:alert" });
            expect(auto.querySelector("ha-icon")!.getAttribute("icon")).toBe("mdi:walk");
        }
    });

    it("leaves the timeline out when asked to", async () => {
        const root = (await card(hass("orange", [WIND]), { entity: ENTITY, show_timeline: false })).shadowRoot!;
        expect(root.querySelector(".timeline")).toBeNull();
        expect(root.querySelectorAll(".row").length).toBe(1);
    });

    it("says so when there are no warnings, with no timeline", async () => {
        const root = (await card(hass("none"))).shadowRoot!;
        expect(text(root.querySelector(".empty"))).toBe("Ei aktiivisia tai tulevia varoituksia");
        expect(root.querySelector(".timeline")).toBeNull();
    });

    it("tells a sensor not chosen, missing, unavailable or of another kind apart, its ID only in the popup", async () => {
        for (const layout of ["full", "line"]) {
            const says = async (state: string, entity?: string) => {
                const root = (await card(hass(state), { entity, layout })).shadowRoot!;
                expect(root.querySelector(".look-title, .look-disc, .body, .empty")).toBeNull();
                expect(root.querySelector(".look-message")!.classList.contains("look-beside")).toBe(layout === "line");
                return [text(root.querySelector(".look-message-words")), text(root.querySelector(".look-ids"))];
            };
            expect(await says("none")).toEqual(["Valitse varoitusanturi kortin asetuksista", ""]);
            expect(await says("none", "sensor.fmi_nowhere")).toEqual(["Varoitusanturia ei löydy", "sensor.fmi_nowhere"]);
            expect(await says("unavailable", ENTITY)).toEqual(["Varoitukset eivät ole juuri nyt saatavilla", ""]);
            expect(await says("none", "sensor.other")).toEqual(["Valittu anturi ei ole varoitusanturi", "sensor.other"]);
        }
    });

    it("keeps only the user's own icon, without a colour, and title over a problem", async () => {
        const root = (await card(hass("unavailable"), { entity: ENTITY, title: "Mökki", icon: "mdi:alert" })).shadowRoot!;
        expect(text(root.querySelector(".look-title"))).toBe("Mökki");
        expect(iconOf(root)).toBe("mdi:alert");
        expect(root.querySelector(".look-disc")!.getAttribute("style")).toBeNull();
        const line = (await card(hass("unavailable"), { entity: ENTITY, layout: "line", icon: "mdi:alert" })).shadowRoot!;
        expect(iconOf(line)).toBe("mdi:alert");
        expect(line.querySelector(".look-disc")!.getAttribute("style")).toBeNull();
    });

    it("refuses an entity that isn't text, and an unknown icon mode or colour", () => {
        const set = (config: Record<string, unknown>) => () =>
            (document.createElement("fmi-warnings-card") as FmiWarningsCard).setConfig({
                type: "custom:fmi-warnings-card",
                entity: ENTITY,
                ...config,
            } as never);
        expect(set({ entity: [ENTITY] })).toThrow(/FMI Open Data/);
        expect(set({ icon_mode: "none" })).toThrow(/icon_mode/);
        expect(set({ icon_color: "red" })).toThrow(/icon_color/);
        expect(set({ icon_mode: null, icon_color: null })).not.toThrow();
    });

    it("carries the whole title and each warning's name as a tooltip, as either may be cut short", async () => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]), { entity: ENTITY, title: "Varoitukset", height: 300 });
        const root = element.shadowRoot!;
        expect(root.querySelector(".look-title")!.getAttribute("title")).toBe("Varoitukset");
        expect([...root.querySelectorAll(".name")].map((name) => name.getAttribute("title"))).toEqual([WIND.event, PEDESTRIANS.event]);
    });

    it("follows a row's slide with its height, from the tap to the slide's end", async () => {
        const element = await card(hass("orange", [WIND]), { entity: ENTITY });
        const haCard = () => element.shadowRoot!.querySelector("ha-card")!;
        element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
        await element.updateComplete;
        expect(haCard().classList.contains("sliding")).toBe(true);
        element.shadowRoot!.querySelector(".expander")!.dispatchEvent(transitionEnd());
        await element.updateComplete;
        expect(haCard().classList.contains("sliding")).toBe(false);
    });

    it.each<[string, (element: FmiWarningsCard) => Promise<void>, boolean]>([
        [
            "the end of another property's transition",
            async (element) => {
                const event = new Event("transitionend") as TransitionEvent;
                Object.defineProperty(event, "propertyName", { value: "opacity" });
                element.shadowRoot!.querySelector(".expander")!.dispatchEvent(event);
            },
            true,
        ],
        [
            "the end of a transition inside the details, bubbling up",
            async (element) => {
                const event = new Event("transitionend", { bubbles: true }) as TransitionEvent;
                Object.defineProperty(event, "propertyName", { value: "grid-template-rows" });
                element.shadowRoot!.querySelector(".details")!.dispatchEvent(event);
            },
            true,
        ],
        [
            "the end of its slide while another row still slides",
            async (element) => {
                const other = element.shadowRoot!.querySelectorAll<HTMLElement>(".expander")[1]!;
                other.getAnimations = () => [{}] as Animation[];
                element.shadowRoot!.querySelector(".expander")!.dispatchEvent(transitionEnd());
            },
            true,
        ],
        [
            "the other row's own end once its slide was waited for",
            async (element) => {
                const [first, other] = element.shadowRoot!.querySelectorAll<HTMLElement>(".expander");
                other!.getAnimations = () => [{}] as Animation[];
                first!.dispatchEvent(transitionEnd());
                other!.getAnimations = () => [];
                other!.dispatchEvent(transitionEnd());
            },
            false,
        ],
        [
            "its own end while only its own fold still reports an animation",
            async (element) => {
                const first = element.shadowRoot!.querySelector<HTMLElement>(".expander")!;
                first.getAnimations = () => [{}] as Animation[];
                first.dispatchEvent(transitionEnd());
            },
            false,
        ],
        [
            "a second with no transition to end",
            async () => {
                vi.advanceTimersByTime(1000);
            },
            false,
        ],
        [
            "a second from the first tap when a second tap restarted the slide halfway",
            async (element) => {
                vi.advanceTimersByTime(600);
                element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
                await element.updateComplete;
                vi.advanceTimersByTime(600);
            },
            true,
        ],
        [
            "a second from the second tap that restarted the slide halfway",
            async (element) => {
                vi.advanceTimersByTime(600);
                element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
                await element.updateComplete;
                vi.advanceTimersByTime(1000);
            },
            false,
        ],
        [
            "a second with no transition to end while another row still reports an animation",
            async (element) => {
                element.shadowRoot!.querySelectorAll<HTMLElement>(".expander")[1]!.getAnimations = () => [{}] as Animation[];
                vi.advanceTimersByTime(1000);
            },
            false,
        ],
        [
            "leaving the page mid-slide and coming back",
            async (element) => {
                element.remove();
                document.body.append(element);
            },
            false,
        ],
    ])("after a tap keeps or lifts its slide on %s", async (_name, then, still) => {
        // The slide's own timer too, from before the tap that starts it.
        vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] });
        const element = await card(hass("orange", [WIND, PEDESTRIANS]), { entity: ENTITY });
        element.shadowRoot!.querySelector<HTMLButtonElement>(".summary")!.click();
        await element.updateComplete;
        await then(element);
        await element.updateComplete;
        expect(element.shadowRoot!.querySelector("ha-card")!.classList.contains("sliding")).toBe(still);
    });
});

describe("the editor", () => {
    type Form = HTMLElement & {
        data: Record<string, unknown>;
        schema: Array<{ name: string }>;
        computeHelper: (entry: { name: string }) => string;
    };

    async function editor(config: Record<string, unknown>): Promise<{ form: Form; saved: unknown[] }> {
        const element = document.createElement("fmi-warnings-card-editor");
        element.hass = hass("orange", [WIND]);
        element.setConfig({ type: "custom:fmi-warnings-card", entity: ENTITY, ...config } as never);
        document.body.append(element);
        await element.updateComplete;
        const saved: unknown[] = [];
        element.addEventListener("config-changed", (event) => saved.push((event as CustomEvent<{ config: unknown }>).detail.config));
        return { form: element.shadowRoot!.querySelector<Form>("ha-form")!, saved };
    }

    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("leaves the title, the timeline and the list's rows out for the line, and the default layout out of the configuration", async () => {
        const { form, saved } = await editor({ layout: "line" });
        const names = form.schema.map((entry) => entry.name);
        expect(names).toEqual(["layout", "icon_mode", "icon_color", "entity", "show_past"]);
        form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, layout: "full" } } }));
        expect(saved).toEqual([{ type: "custom:fmi-warnings-card", entity: ENTITY }]);
    });

    it("offers the list's rows last while the card follows its content, leaving the default out of the configuration", async () => {
        const { form, saved } = await editor({});
        const names = form.schema.map((entry) => entry.name);
        expect(names.at(-1)).toBe("list_rows");
        expect(names.filter((name) => ["rows", "height", "hide_scrollbar"].includes(name))).toEqual([]);
        expect(form.data).toMatchObject({ list_rows: 4 });
        for (const list_rows of [6, 4]) {
            form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, list_rows } } }));
        }
        expect(saved).toEqual([
            { type: "custom:fmi-warnings-card", entity: ENTITY, list_rows: 6 },
            { type: "custom:fmi-warnings-card", entity: ENTITY },
        ]);
    });

    it.each([
        ["rows in the layout tab", { grid_options: { rows: 5 } }],
        ["its own rows", { rows: 5 }],
        ["a height", { height: 300 }],
    ])("doesn't offer them for a card held by %s, which gives its list the room there is", async (_name, extra) => {
        const { form } = await editor(extra);
        expect(form.schema.map((entry) => entry.name)).not.toContain("list_rows");
    });

    it("keeps a title of a space, which is none, and says the card's own title in its helper", async () => {
        const { form, saved } = await editor({});
        expect(form.computeHelper({ name: "title" })).toContain("näytetään Säävaroitukset.");
        form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, title: " " } } }));
        form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, title: undefined } } }));
        expect(saved).toEqual([
            { type: "custom:fmi-warnings-card", entity: ENTITY, title: " " },
            { type: "custom:fmi-warnings-card", entity: ENTITY },
        ]);
    });

    it.each([
        ["the automatic icon", {}, "auto", ["icon_mode", "icon_color"]],
        ["an icon written without a mode", { icon: "mdi:alert" }, "custom", ["icon_mode", "icon", "icon_color"]],
        ["no icon, with nothing to colour", { icon_mode: "custom" }, "custom", ["icon_mode", "icon"]],
    ])("offers the fields of %s", async (_name, config, mode, fields) => {
        const { form } = await editor(config);
        expect(form.data.icon_mode).toBe(mode);
        expect(form.schema.map((entry) => entry.name).filter((name) => name.startsWith("icon"))).toEqual(fields);
    });

    it("saves no icon as a custom one left empty, and the automatic one as nothing", async () => {
        const { form, saved } = await editor({ icon: "mdi:alert" });
        const base = { type: "custom:fmi-warnings-card", entity: ENTITY };
        for (const change of [{ icon: undefined }, { icon_mode: "auto" }, { icon_color: false }]) {
            form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, ...change } } }));
        }
        expect(saved).toEqual([
            { ...base, icon_mode: "custom" },
            base,
            { ...base, icon_mode: "custom", icon: "mdi:alert", icon_color: false },
        ]);
    });
});

/** The end of a row's slide, as the browser sends it. */
function transitionEnd(): TransitionEvent {
    const event = new Event("transitionend") as TransitionEvent;
    Object.defineProperty(event, "propertyName", { value: "grid-template-rows" });
    return event;
}

describe("redrawing for a new hass", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        document.body.innerHTML = "";
    });

    // Home Assistant hands the card every change in the house. Its own sensors, the language and the locale (the time
    // format and time zone with it) are what change what the card shows.
    it.each<[string, (state: HomeAssistant) => HomeAssistant, number]>([
        [
            "another entity's change",
            (state) => ({
                ...state,
                states: {
                    ...state.states,
                    "sensor.elsewhere": { entity_id: "sensor.elsewhere", state: "2", last_changed: "", attributes: {} },
                },
            }),
            0,
        ],
        ["a new language", (state) => ({ ...state, locale: { ...state.locale!, language: "en" }, language: "en" }), 1],
        ["a new locale alone, as a new time format", (state) => ({ ...state, locale: { ...state.locale!, time_format: "12" } }), 1],
        ["a new language in the older field alone", (state) => ({ ...state, language: "sv" }), 1],
    ])("redraws as it should for %s", async (_name, change, renders) => {
        const element = await card(hass("none", [PEDESTRIANS]));
        const render = vi.spyOn(element as unknown as { render(): unknown }, "render");
        element.hass = change(element.hass!);
        await element.updateComplete;
        expect(render).toHaveBeenCalledTimes(renders);
    });
});

describe("the warnings that have ended", () => {
    const EVENT = "event.fmi_example_warning";
    const DEVICE = "device-example";

    beforeEach(() => {
        vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval"] });
    });

    afterEach(() => {
        vi.useRealTimers();
        document.body.innerHTML = "";
    });

    // The sensor and the event entity on the place's device, and the event entity's history as the recorder gives it.
    function withHistory(state: HomeAssistant, rows: unknown[]): HomeAssistant {
        return {
            ...state,
            states: {
                ...state.states,
                [EVENT]: { entity_id: EVENT, state: "2026-10-17T09:00:00.000+00:00", last_changed: "", attributes: {} },
            },
            entities: {
                [ENTITY]: { entity_id: ENTITY, device_id: DEVICE, platform: "fmi_open_data", translation_key: "warning_level" },
                [EVENT]: { entity_id: EVENT, device_id: DEVICE, platform: "fmi_open_data", translation_key: "warning" },
            },
            callWS: vi.fn(async () => ({ [EVENT]: rows })) as never,
        };
    }
    const ENDED = {
        s: "2026-10-16T21:00:00+03:00",
        a: { event_type: "issued", ...PEDESTRIANS, onset: "2026-10-17T06:00:00+03:00", expires: "2026-10-17T12:00:00+03:00" },
    };
    const CANCELLED = {
        s: "2026-10-18T10:00:00+03:00",
        a: { event_type: "cancelled", ...WIND, onset: "2026-10-21T05:00:00+03:00", expires: "2026-10-21T11:00:00+03:00" },
    };

    async function settled(element: FmiWarningsCard): Promise<void> {
        await Promise.resolve();
        await element.updateComplete;
    }

    it("names the latest that has ended on the line while none is in force", async () => {
        const element = await card(withHistory(hass("none", []), [ENDED, CANCELLED]), { entity: ENTITY, layout: "line" });
        await settled(element);
        const root = element.shadowRoot!;
        expect(text(root.querySelector(".look-line-main"))).toBe("Ei varoituksia");
        expect(text(root.querySelector(".look-rest-long"))).toBe("Tuulivaroitus maa-alueille peruttu, ke 5.00");
    });

    it("names none of them on the line with show_past off", async () => {
        const state = withHistory(hass("none", []), [ENDED, CANCELLED]);
        const element = await card(state, { entity: ENTITY, layout: "line", show_past: false });
        await settled(element);
        const root = element.shadowRoot!;
        expect(text(root.querySelector(".look-line-main"))).toBe("Ei varoituksia");
        expect(text(root.querySelector(".look-rest-long"))).toBe("");
        expect(root.querySelector("ha-card")?.getAttribute("role")).toBeNull();
    });

    it("lists them under the check when nothing is in force, the cancelled one with its start", async () => {
        const state = withHistory(hass("none", []), [ENDED, CANCELLED]);
        const element = await card(state);
        await settled(element);
        const root = element.shadowRoot!;
        expect(state.callWS).toHaveBeenCalledWith(expect.objectContaining({ type: "history/history_during_period", entity_ids: [EVENT] }));
        expect(text(root.querySelector(".past-label"))).toBe("Päättyneet");
        expect([...root.querySelectorAll(".past .time")].map(text)).toEqual(["peruttu, ke 5.00", "päättyi la 12.00"]);
        expect(root.querySelector(".empty")).not.toBeNull();
    });

    it("lists them after those in force too", async () => {
        const element = await card(withHistory(hass("orange", [WIND]), [ENDED]));
        await settled(element);
        const rows = [...element.shadowRoot!.querySelectorAll(".row")];
        expect(rows.map((row) => row.closest(".past") !== null)).toEqual([false, true]);
    });

    it("isn't read at all when turned off", async () => {
        const state = withHistory(hass("none", []), [ENDED]);
        const element = await card(state, { entity: ENTITY, show_past: false });
        await settled(element);
        expect(state.callWS).not.toHaveBeenCalled();
        expect(element.shadowRoot!.querySelector(".past-label")).toBeNull();
    });

    it("is read again only after a new event", async () => {
        const state = withHistory(hass("none", []), [ENDED]);
        const element = await card(state);
        await settled(element);
        element.hass = { ...state, states: { ...state.states, [ENTITY]: { ...state.states[ENTITY]!, state: "none" } } };
        await settled(element);
        expect(state.callWS).toHaveBeenCalledTimes(1);
        element.hass = {
            ...state,
            states: { ...state.states, [EVENT]: { ...state.states[EVENT]!, state: "2026-10-19T10:00:00.000+00:00" } },
        };
        await settled(element);
        expect(state.callWS).toHaveBeenCalledTimes(2);
    });

    // The event entity with a warning just cancelled as its state, which the history read may not have yet.
    function withLatest(state: HomeAssistant, at: string, data: Record<string, unknown>): HomeAssistant {
        return { ...state, states: { ...state.states, [EVENT]: { entity_id: EVENT, state: at, last_changed: "", attributes: data } } };
    }

    it("shows the latest event from the event entity itself, though the history read doesn't have it yet", async () => {
        const element = await card(withLatest(withHistory(hass("none", []), [ENDED]), CANCELLED.s, CANCELLED.a));
        await settled(element);
        expect([...element.shadowRoot!.querySelectorAll(".past .time")].map(text)).toEqual(["peruttu, ke 5.00", "päättyi la 12.00"]);
    });

    it("has every event of an update that fired several at once, when the recorder has written them", async () => {
        vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] });
        // The page's clock is a minute ahead of Home Assistant's.
        const fired = NOW - 60_000;
        const [wind, pedestrians] = [WIND, PEDESTRIANS].map((warning, i) => ({
            issued: { s: "2026-10-19T12:00:00+03:00", a: { event_type: "issued", ...warning } },
            cancelled: { s: new Date(fired + i).toISOString(), a: { event_type: "cancelled", ...warning } },
        }));
        const written = [wind.issued, pedestrians.issued];
        const state = withHistory(hass("orange", [WIND, PEDESTRIANS]), []);
        state.callWS = vi.fn(async () => ({ [EVENT]: [...written] })) as never;
        const element = await card(state);
        await settled(element);
        const none = { ...state, states: { ...state.states, ...hass("none", []).states } };
        element.hass = withLatest(none, pedestrians.cancelled.s, pedestrians.cancelled.a);
        await settled(element);
        written.push(wind.cancelled, pedestrians.cancelled);
        vi.advanceTimersByTime(10_000);
        await settled(element);
        element.requestUpdate();
        await settled(element);
        const times = [...element.shadowRoot!.querySelectorAll(".past .time")].map(text);
        expect(times).toEqual(["peruttu, ti 6.00", "peruttu, ma 12.00"]);
    });

    it("is read once more on a page opened right after an event, and only once otherwise", async () => {
        vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] });
        for (const [age, reads] of [
            [3_000, 2],
            [3_600_000, 1],
        ]) {
            const state = withLatest(withHistory(hass("none", []), [ENDED]), new Date(Date.now() - age).toISOString(), CANCELLED.a);
            const element = await card(state);
            await settled(element);
            vi.advanceTimersByTime(30_000);
            await settled(element);
            expect(state.callWS).toHaveBeenCalledTimes(reads);
        }
    });

    it("ignores a read that comes back after a newer one has started", async () => {
        const answers: ((value: unknown) => void)[] = [];
        const state = {
            ...withHistory(hass("none", []), []),
            callWS: vi.fn(() => new Promise((resolve) => answers.push(resolve))) as never,
        };
        const element = await card(state);
        element.hass = {
            ...state,
            states: { ...state.states, [EVENT]: { ...state.states[EVENT]!, state: "2026-10-19T10:00:00.000+00:00" } },
        };
        await element.updateComplete;
        answers[1]({ [EVENT]: [] });
        await settled(element);
        answers[0]({ [EVENT]: [ENDED] });
        await settled(element);
        expect(element.shadowRoot!.querySelector(".past-label")).toBeNull();
    });

    it("shows none when the history can't be read, says so once, and tries again at the next update", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const state = {
            ...withHistory(hass("none", []), []),
            callWS: vi.fn(async () => Promise.reject(new Error("Unknown command"))) as never,
        };
        const element = await card(state);
        await settled(element);
        expect(element.shadowRoot!.querySelector(".past-label")).toBeNull();
        vi.advanceTimersByTime(60_000);
        await settled(element);
        expect(state.callWS).toHaveBeenCalledTimes(2);
        expect(warn).toHaveBeenCalledTimes(1);
        warn.mockRestore();
    });

    it("lets go of another place's warnings at once when the card moves to a place of its own", async () => {
        const state = withHistory(hass("none", []), [ENDED]);
        const element = await card(state);
        await settled(element);
        expect(element.shadowRoot!.querySelectorAll(".past .row").length).toBe(1);
        const OTHER = "event.fmi_other_warning";
        const moved: HomeAssistant = {
            ...state,
            callWS: vi.fn(() => new Promise(() => undefined)) as never,
            states: {
                ...state.states,
                [OTHER]: { entity_id: OTHER, state: "2026-10-18T09:00:00.000+00:00", last_changed: "", attributes: {} },
            },
            entities: {
                ...state.entities,
                [ENTITY]: { entity_id: ENTITY, device_id: "device-other", platform: "fmi_open_data", translation_key: "warning_level" },
                [OTHER]: { entity_id: OTHER, device_id: "device-other", platform: "fmi_open_data", translation_key: "warning" },
            },
        };
        element.hass = moved;
        await element.updateComplete;
        expect(element.shadowRoot!.querySelector(".past-label")).toBeNull();
    });

    it("opens one over a held card, saying when it was cancelled, with the rows under it out of reach", async () => {
        const element = await card(withHistory(hass("orange", [WIND]), [CANCELLED]), { entity: ENTITY, height: 248 });
        await settled(element);
        const root = element.shadowRoot!;
        root.querySelector<HTMLButtonElement>(".past .summary")!.click();
        await element.updateComplete;
        expect(text(root.querySelector(".overlay .time"))).toBe("peruttu, ke 5.00");
        expect(root.querySelector(".body")!.hasAttribute("inert")).toBe(true);
    });

    it("redraws for a new event, and not for another entity's change", async () => {
        const state = withHistory(hass("none", []), []);
        const element = await card(state);
        await settled(element);
        const render = vi.spyOn(element as unknown as { render(): unknown }, "render");
        element.hass = { ...state, states: { ...state.states, "sensor.other": { ...state.states["sensor.other"]!, state: "2" } } };
        await element.updateComplete;
        expect(render).toHaveBeenCalledTimes(0);
        element.hass = withLatest(state, CANCELLED.s, CANCELLED.a);
        await element.updateComplete;
        expect(render).toHaveBeenCalledTimes(1);
    });
});

describe("a held card", () => {
    beforeEach(() => {
        vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval"] });
    });

    afterEach(() => {
        vi.useRealTimers();
        document.body.innerHTML = "";
    });

    it("opens a warning over itself, and gives the focus back to its row when Escape closes it", async () => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]), { entity: ENTITY, height: 248 });
        const root = element.shadowRoot!;
        expect(root.querySelector(".expander")).toBeNull();
        root.querySelectorAll<HTMLButtonElement>(".summary")[1].click();
        await element.updateComplete;
        const overlay = root.querySelector<HTMLElement>(".overlay")!;
        expect(overlay.getAttribute("role")).toBe("dialog");
        expect(text(overlay.querySelector(".overlay-title"))).toBe("Jalankulkusäävaroitus ti 6.00 – ti 12.00");
        expect(text(overlay.querySelector(".details"))).toContain("Jalkakäytävät ovat paikoin erittäin liukkaita.");
        expect(root.activeElement).toBe(overlay.querySelector(".close"));
        overlay.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        await element.updateComplete;
        await element.updateComplete;
        expect(root.querySelector(".overlay")).toBeNull();
        expect(root.activeElement).toBe(root.querySelectorAll(".summary")[1]);
    });

    it("closes a warning open over it when the warning goes, the rows back in reach", async () => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]), { entity: ENTITY, height: 248 });
        const root = element.shadowRoot!;
        root.querySelectorAll<HTMLButtonElement>(".summary")[1].click();
        await element.updateComplete;
        element.hass = hass("orange", [WIND]);
        await element.updateComplete;
        expect(root.querySelector(".overlay")).toBeNull();
        expect(root.querySelector(".body")!.hasAttribute("inert")).toBe(false);
    });

    it("gives the focus to the rows when the warning open over it goes", async () => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]), { entity: ENTITY, height: 248 });
        const root = element.shadowRoot!;
        root.querySelectorAll<HTMLButtonElement>(".summary")[1].click();
        await element.updateComplete;
        expect(root.activeElement).toBe(root.querySelector(".overlay .close"));
        element.hass = hass("orange", [WIND]);
        await element.updateComplete;
        expect(root.activeElement).toBe(root.querySelector(".summary"));
    });

    it("opens a warning over itself from its bar too, and closes it from its button", async () => {
        const element = await card(hass("orange", [WIND, PEDESTRIANS]), { entity: ENTITY, height: 248 });
        const root = element.shadowRoot!;
        root.querySelectorAll<HTMLElement>(".bar")[0].click();
        await element.updateComplete;
        expect(text(root.querySelector(".overlay .name"))).toBe("Tuulivaroitus maa-alueille");
        root.querySelector<HTMLButtonElement>(".overlay .close")!.click();
        await element.updateComplete;
        expect(root.querySelector(".overlay")).toBeNull();
    });

    it.each([
        ["one lane, as in auto", [WIND], ""],
        ["two lanes, sharing one's step", [WIND, { ...PEDESTRIANS, onset: "2026-10-19T18:00:00+03:00" }], "packed"],
        [
            "three lanes, thin",
            [
                WIND,
                { ...PEDESTRIANS, onset: "2026-10-19T18:00:00+03:00" },
                { ...PEDESTRIANS, id: "3", type: "rain", onset: "2026-10-19T19:00:00+03:00" },
            ],
            "packed thin",
        ],
    ])("marks the band's lanes packed or thin by their count, with %s", async (_name, warnings, packed) => {
        const element = await card(hass("orange", warnings), { entity: ENTITY, height: 248 });
        const lanes = element.shadowRoot!.querySelector(".band .lanes")!;
        expect([...lanes.classList].filter((name) => name !== "lanes").join(" ")).toBe(packed);
    });
});

describe("the line layout", () => {
    beforeEach(() => {
        vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval"] });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
        document.body.innerHTML = "";
    });

    const LINE = { entity: ENTITY, layout: "line" };
    const said = (root: ShadowRoot) => [text(root.querySelector(".look-line-main")), text(root.querySelector(".look-rest-long"))];
    // A yellow warning in force since the morning, which the orange one in force outranks.
    const ICE: Warning = { ...PEDESTRIANS, onset: "2026-10-19T08:00:00+03:00", expires: "2026-10-19T20:00:00+03:00" };

    it("is one row, at least six columns wide", async () => {
        const element = await card(hass("orange", [WIND]), LINE);
        expect(element.getGridOptions()).toEqual({ columns: 12, min_columns: 6, max_columns: 12, rows: 1, min_rows: 1, max_rows: 1 });
        expect(element.getCardSize()).toBe(2);
    });

    it("names the most severe warning in force, its time and how many more there are", async () => {
        const root = (await card(hass("orange", [ICE, PEDESTRIANS, WIND]), LINE)).shadowRoot!;
        expect(said(root)).toEqual(["Tuulivaroitus maa-alueille", "nyt – ti 3.00 · +2 muuta"]);
        expect(root.querySelector(".look-line-main.l-upcoming")).toBeNull();
        expect(root.querySelector(".look-disc ha-icon")?.getAttribute("icon")).toBe("mdi:weather-windy");
    });

    it("names the next to start, dimmed, while none is in force", async () => {
        const root = (await card(hass("none", [PEDESTRIANS]), LINE)).shadowRoot!;
        expect(said(root)).toEqual(["Jalankulkusäävaroitus", "ti 6.00 – ti 12.00"]);
        expect(root.querySelector(".look-line-main.l-upcoming")).not.toBeNull();
    });

    it("says there are none, with nothing after it when there is no history", async () => {
        const root = (await card(hass("none", []), LINE)).shadowRoot!;
        expect(said(root)).toEqual(["Ei varoituksia", ""]);
    });

    it("opens its warning in a dialog at the card from a tap or Enter, and gives the focus back when it closes", async () => {
        const element = await card(hass("orange", [ICE, PEDESTRIANS, WIND]), LINE);
        const root = element.shadowRoot!;
        const line = root.querySelector<HTMLElement>("ha-card")!;
        expect(line.getAttribute("role")).toBe("button");
        line.click();
        await element.updateComplete;
        const dialog = root.querySelector<HTMLDialogElement>("dialog.look-dialog")!;
        expect(text(dialog.querySelector(".overlay-title"))).toBe("Tuulivaroitus maa-alueille nyt – ti 3.00");
        expect(text(dialog.querySelector(".impacts"))).toBe(WIND.impacts);
        dialog.close();
        await element.updateComplete;
        expect(root.querySelector("dialog")).toBeNull();
        expect(root.activeElement).toBe(root.querySelector("ha-card"));
        line.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
        await element.updateComplete;
        expect(root.querySelector("dialog.look-dialog")).not.toBeNull();
    });

    it("opens from Space too, and closes from a tap on the backdrop but not from one inside", async () => {
        const element = await card(hass("orange", [WIND]), LINE);
        const root = element.shadowRoot!;
        root.querySelector("ha-card")!.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
        await element.updateComplete;
        const dialog = root.querySelector<HTMLDialogElement>("dialog.look-dialog")!;
        expect(dialog.open).toBe(true);
        dialog.getBoundingClientRect = () => new DOMRect(10, 100, 320, 200);
        const tap = (target: Element, x: number, y: number) =>
            ["pointerdown", "click"].forEach((type) =>
                target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y })),
            );
        // A click the keyboard makes inside it has no place, 0 and 0, outside the dialog's box.
        tap(dialog.querySelector(".overlay-body")!, 0, 0);
        tap(dialog, 50, 150);
        expect(dialog.open).toBe(true);
        tap(dialog, 400, 150);
        await element.updateComplete;
        expect(root.querySelector("dialog")).toBeNull();
    });

    it("opens again at once after Escape, whose close event comes a moment after the dialog has closed", async () => {
        const element = await card(hass("orange", [WIND]), LINE);
        const root = element.shadowRoot!;
        const line = root.querySelector<HTMLElement>("ha-card")!;
        line.click();
        await element.updateComplete;
        const dialog = root.querySelector<HTMLDialogElement>("dialog.look-dialog")!;
        // Escape has closed it, and its close event is still on its way.
        dialog.removeAttribute("open");
        line.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
        await element.updateComplete;
        expect(dialog.open).toBe(true);
        dialog.dispatchEvent(new Event("close"));
        await element.updateComplete;
        expect(root.querySelector<HTMLDialogElement>("dialog.look-dialog")?.open).toBe(true);
    });

    it("places the dialog at the card, at least 320 px wide and inside the window, moved up only as far as it must be", async () => {
        const element = await card(hass("orange", [WIND]), LINE);
        const root = element.shadowRoot!;
        const line = root.querySelector<HTMLElement>("ha-card")!;
        vi.spyOn(window, "innerWidth", "get").mockReturnValue(400);
        vi.spyOn(window, "innerHeight", "get").mockReturnValue(800);
        const place = async (box: DOMRect) => {
            line.getBoundingClientRect = () => box;
            line.click();
            await element.updateComplete;
            const dialog = root.querySelector<HTMLDialogElement>("dialog.look-dialog")!;
            Object.defineProperty(dialog, "offsetHeight", { configurable: true, value: 300 });
            window.dispatchEvent(new Event("resize"));
            const { left, top, width } = dialog.style;
            dialog.close();
            await element.updateComplete;
            return [left, top, width];
        };
        expect(await place(new DOMRect(20, 100, 360, 56))).toEqual(["20px", "100px", "360px"]);
        // A narrow card near the window's right edge: 320 px wide, kept 8 px inside the window.
        expect(await place(new DOMRect(250, 100, 140, 56))).toEqual(["72px", "100px", "320px"]);
        // No room under the card: the dialog ends at the window's edge.
        expect(await place(new DOMRect(20, 600, 360, 56))).toEqual(["20px", "492px", "360px"]);
    });

    it("gives the focus back to the line, and stops following it, when its warning ends while open", async () => {
        const element = await card(hass("orange", [WIND]), LINE);
        const root = element.shadowRoot!;
        root.querySelector<HTMLElement>("ha-card")!.click();
        await element.updateComplete;
        expect(root.activeElement?.classList.contains("close")).toBe(true);
        const removed = vi.spyOn(window, "removeEventListener");
        element.hass = hass("none", []);
        await element.updateComplete;
        expect(root.querySelector("dialog")).toBeNull();
        expect(root.activeElement).toBe(root.querySelector("ha-card"));
        expect(removed.mock.calls.map(([type]) => type)).toEqual(expect.arrayContaining(["resize", "scroll"]));
    });

    it("takes no rows or height, which the line doesn't read, as wrong", () => {
        const element = document.createElement("fmi-warnings-card") as FmiWarningsCard;
        expect(() =>
            element.setConfig({ type: "custom:fmi-warnings-card", entity: ENTITY, layout: "line", rows: 1, height: 56 } as never),
        ).not.toThrow();
        expect(() => element.setConfig({ type: "custom:fmi-warnings-card", entity: ENTITY, rows: 1 } as never)).toThrow();
    });

    it("is nothing to tap when there is no warning to open", async () => {
        const root = (await card(hass("none", []), LINE)).shadowRoot!;
        const line = root.querySelector<HTMLElement>("ha-card")!;
        expect(line.getAttribute("role")).toBeNull();
        line.click();
        await (root.host as FmiWarningsCard).updateComplete;
        expect(root.querySelector("dialog")).toBeNull();
    });

    it("closes its dialog when the card leaves the page, so the line opens it again when back", async () => {
        const element = await card(hass("orange", [WIND]), LINE);
        const root = element.shadowRoot!;
        root.querySelector<HTMLElement>("ha-card")!.click();
        await element.updateComplete;
        expect(root.querySelector("dialog")!.open).toBe(true);
        element.remove();
        document.body.append(element);
        await element.updateComplete;
        expect(root.querySelector("dialog")).toBeNull();
        root.querySelector<HTMLElement>("ha-card")!.click();
        await element.updateComplete;
        expect(root.querySelector("dialog")!.open).toBe(true);
    });

    it("refuses an unknown layout", () => {
        const element = document.createElement("fmi-warnings-card") as FmiWarningsCard;
        expect(() => element.setConfig({ type: "custom:fmi-warnings-card", entity: ENTITY, layout: "compact" } as never)).toThrow(/layout/);
    });
});
