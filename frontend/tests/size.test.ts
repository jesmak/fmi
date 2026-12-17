/**
 * The card's size: following its content on a sections view's whole rows with its list up to `list_rows`, or held to
 * rows or a height, and the options it had for its height before, which it refuses by name.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import "../src/fmi-warnings-card";
import type { FmiWarningsCard } from "../src/fmi-warnings-card";
import type { HomeAssistant } from "../src/hass";
import { browserLanguage, translate } from "../src/localize/localize";
import type { Warning } from "../src/types";

const ENTITY = "sensor.fmi_example_warning_level";

// Made-up warnings with no start or end, so they are in force whenever the tests run.
const WIND: Warning = {
    type: "wind",
    level: "orange",
    event: "Tuulivaroitus maa-alueille",
    onset: null,
    expires: null,
    description: "Puuskat.",
};
const RAIN: Warning = { type: "rain", level: "yellow", event: "Rankkasadevaroitus", onset: null, expires: null };

function hass(warnings: Warning[], state?: string): HomeAssistant {
    return {
        locale: { language: "fi", time_zone: "server" },
        config: { time_zone: "Europe/Helsinki" },
        states: {
            [ENTITY]: {
                entity_id: ENTITY,
                state: state ?? (warnings.length ? "orange" : "none"),
                last_changed: "",
                attributes: { warning_types: ["wind", "rain"], active_warnings: warnings.length, warnings },
            },
        },
    } as HomeAssistant;
}

async function card(config: Record<string, unknown> = {}, layout?: string, state = hass([WIND, RAIN])): Promise<FmiWarningsCard> {
    const element = document.createElement("fmi-warnings-card") as FmiWarningsCard;
    element.setConfig({ type: "custom:fmi-warnings-card", entity: ENTITY, ...config } as never);
    element.hass = state;
    element.layout = layout;
    document.body.append(element);
    await element.updateComplete;
    return element;
}

function one(element: Element, selector: string): HTMLElement {
    return element.shadowRoot!.querySelector<HTMLElement>(selector)!;
}

// happy-dom lays nothing out, so each part is given the box it would have, measured from the card's top.
function box(target: Element, top: number, height: number): void {
    target.getBoundingClientRect = () => ({ top, bottom: top + height, height, width: 300 }) as DOMRect;
}

/** No title and no icon, so no header. */
const BARE = { title: " ", icon_mode: "custom" };

/**
 * Fills the card's rows with its list starting `top` px from the card's top and its content `content` px tall, of which
 * the list shows `shown` px, and 16 px of padding and 1 px of border under it. Without a list, its last part ends at `top`.
 */
function fill(element: FmiWarningsCard, top: number, content: number, shown = content): void {
    const haCard = one(element, "ha-card");
    box(haCard, 0, 400);
    const body = haCard.querySelector<HTMLElement>(":scope > .body");
    if (body) {
        box(body, top, shown);
        Object.defineProperty(body, "scrollHeight", { value: content, configurable: true });
        Object.defineProperty(body, "clientHeight", { value: shown, configurable: true });
    } else {
        box(haCard.lastElementChild!, top - 32, 32);
    }
    const computed = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation((target, pseudo) =>
        target === haCard
            ? ({ ...computed(target, pseudo), paddingBottom: "16px", borderBottomWidth: "1px" } as CSSStyleDeclaration)
            : computed(target, pseudo),
    );
    (element as unknown as { fillRows(): void }).fillRows();
    vi.restoreAllMocks();
}

afterEach(() => {
    document.body.innerHTML = "";
});

describe("the card's size", () => {
    it.each([
        ["follows its content outside a sections view, its list four rows at most", undefined, {}, "--list: 256px", "follows"],
        ["follows its content with the list's rows from its config", undefined, { list_rows: 2 }, "--list: 128px", "follows"],
        ["is held to its own rows in pixels outside a sections view", undefined, { rows: 7 }, "height: 440px", "held"],
        ["is held to its own height in pixels", undefined, { height: 300 }, "height: 300px", "held"],
        ["follows its content in a sections view", "grid", {}, "--list: 256px", "follows"],
        ["follows its content in a cell set to follow its card", "grid", { grid_options: { rows: "auto" } }, "--list: 256px", "follows"],
        ["fills its cell on rows set in the layout tab", "grid", { grid_options: { rows: 5 } }, "height: 100%", "held"],
        ["fills its cell on rows set in the layout tab's older form", "grid", { layout_options: { grid_rows: 5 } }, "height: 100%", "held"],
    ])("%s", async (_name, layout, extra, style, mode) => {
        const haCard = one(await card(extra, layout), "ha-card");
        expect(haCard.getAttribute("style")).toBe(style);
        expect(haCard.classList.contains(mode)).toBe(true);
    });

    it.each([
        ["the default", {}, 3],
        ["no timeline", { show_timeline: false }, 2],
    ])("leaves its rows to its content in a sections view, held no lower than its least rows with %s", async (_name, extra, least) => {
        expect((await card(extra)).getGridOptions()).toEqual({ columns: 12, min_columns: 9, max_columns: 12, min_rows: least });
    });

    it("asks for its own rows, or those of its height, in a sections view", async () => {
        expect((await card({ rows: 7 })).getGridOptions()).toMatchObject({ rows: 7, min_rows: 3 });
        expect((await card({ height: 300 })).getGridOptions()).toMatchObject({ rows: 5 });
    });

    it("counts its list full for a masonry view, or the height it is held to", async () => {
        expect((await card({ list_rows: 1 })).getCardSize()).toBe(5);
        expect((await card({ rows: 3 })).getCardSize()).toBe(4);
    });

    it("refuses the removed height options by name, and rows, a height or list rows below their least", () => {
        const element = document.createElement("fmi-warnings-card") as FmiWarningsCard;
        const config = (extra: Record<string, unknown>) => ({ type: "custom:fmi-warnings-card", entity: ENTITY, ...extra }) as never;
        expect(() => element.setConfig(config({ height_mode: "max", max_height: 300 }))).toThrow(/in use, height_mode, max_height\./);
        expect(() => element.setConfig(config({ row_step: "half" }))).toThrow(/in use, row_step\./);
        expect(() => element.setConfig(config({ scroll_indicator: "fade" }))).toThrow(/in use, scroll_indicator\./);
        const rows = translate(browserLanguage(), "common.invalid_rows").replace("{min}", "3");
        for (const value of [2, 3.5, "4", 0]) {
            expect(() => element.setConfig(config({ rows: value }))).toThrow(rows);
        }
        expect(() => element.setConfig(config({ rows: 3 }))).not.toThrow();
        // Without a timeline the card can be held lower.
        expect(() => element.setConfig(config({ rows: 2, show_timeline: false }))).not.toThrow();
        expect(() => element.setConfig(config({ rows: null }))).not.toThrow();
        expect(() => element.setConfig(config({ height: 183 }))).toThrow(
            translate(browserLanguage(), "common.invalid_height").replace("{min}", "184"),
        );
        expect(() => element.setConfig(config({ height: 184 }))).not.toThrow();
        for (const value of [0, 1.5, "2"]) {
            expect(() => element.setConfig(config({ list_rows: value }))).toThrow(translate(browserLanguage(), "common.invalid_list_rows"));
        }
        expect(() => element.setConfig(config({ list_rows: 1 }))).not.toThrow();
        expect(() => element.setConfig(config({ hide_scrollbar: "yes" }))).toThrow(
            translate(browserLanguage(), "common.invalid_hide_scrollbar"),
        );
        expect(() => element.setConfig(config({ hide_scrollbar: true }))).not.toThrow();
    });
});

describe("filling the rows of a sections view", () => {
    it("ends on the whole row its content needs, the room left over in its gaps", async () => {
        const element = await card(BARE, "grid");
        // 120 to the list, a list of 100 and 17 under it: 237 px, on four rows of 248. The 11 px left over, less half a pixel,
        // go to the gap between the timeline and the list, as the card has no title.
        fill(element, 120, 100);
        expect(one(element, "ha-card").style.minHeight).toBe("248px");
        expect(one(element, "ha-card").style.getPropertyValue("--grow")).toBe("10.5px");
        expect(one(element, ".body").style.maxHeight).toBe("none");
    });

    it("counts no gap for an element that something else put in the card, as card-mod does", async () => {
        const element = await card(BARE, "grid");
        one(element, "ha-card").prepend(document.createElement("card-mod"));
        fill(element, 120, 100);
        expect(one(element, "ha-card").style.getPropertyValue("--grow")).toBe("10.5px");
    });

    it("grows a gap by 12 px at most", async () => {
        const element = await card({}, "grid");
        // 120 to the list, a list of 50 and 17 under it: 187 px, on three rows of 184 is too few, so four of 248.
        fill(element, 120, 50);
        expect(one(element, "ha-card").style.getPropertyValue("--grow")).toBe("12px");
    });

    it("takes no more rows for content a whole row high, give or take a fraction of a pixel", async () => {
        const element = await card({}, "grid");
        fill(element, 120, 111.005);
        expect(one(element, "ha-card").style.minHeight).toBe("248px");
    });

    it("gives the room left over to a list that runs past its rows, which scrolls", async () => {
        const element = await card({ list_rows: 1 }, "grid");
        // The list shows 64 px of its 300: 201 px, on four rows of 248, which leaves the list 47 px more.
        fill(element, 120, 300, 64);
        expect(one(element, "ha-card").style.minHeight).toBe("248px");
        expect(one(element, ".body").style.maxHeight).toBe("111px");
        expect(one(element, "ha-card").style.getPropertyValue("--grow")).toBe("");
    });

    it("counts a row sliding open at its end", async () => {
        const element = await card({}, "grid");
        one(element, ".summary").click();
        await element.updateComplete;
        const expander = one(element, ".expander.open");
        box(expander, 0, 0);
        box(expander.querySelector(".details")!, 0, 80);
        fill(element, 120, 100);
        // 237 px and the 80 px the details will have: 317 px, on six rows of 376.
        expect(one(element, "ha-card").style.minHeight).toBe("376px");
    });

    it("ends on a whole row under a problem too, whatever it was before, and sets none when held", async () => {
        const element = await card({}, "grid");
        fill(element, 120, 100);
        element.hass = hass([], "unavailable");
        await element.updateComplete;
        const haCard = one(element, "ha-card");
        // As tall as it was made, until that is taken back, and then the 82 px the message needs.
        haCard.getBoundingClientRect = () => ({ height: parseFloat(haCard.style.minHeight) || 82 }) as DOMRect;
        const fillRows = () => (element as unknown as { fillRows(): void }).fillRows();
        fillRows();
        expect(haCard.style.minHeight).toBe("120px");
        expect(haCard.style.getPropertyValue("--grow")).toBe("0px");
        element.setConfig({ type: "custom:fmi-warnings-card", entity: ENTITY, rows: 5 });
        await element.updateComplete;
        fillRows();
        expect(haCard.style.minHeight).toBe("");
    });

    it.each([
        ["held to rows in the layout tab", { grid_options: { rows: 5 } }, "grid"],
        ["held to its own rows", { rows: 5 }, "grid"],
        ["outside a sections view, where there are no rows to end on", {}, ""],
    ])("sets no height of its own %s", async (_name, extra, layout) => {
        const element = await card(extra, layout);
        one(element, "ha-card").style.minHeight = "500px";
        one(element, ".body").style.maxHeight = "50px";
        fill(element, 120, 100);
        expect(one(element, "ha-card").style.minHeight).toBe("");
        expect(one(element, ".body").style.maxHeight).toBe("");
    });
});

describe("a held card's timeline", () => {
    /** Gives a held card's list a box `shown` px high with content `content` px tall, measures it and redraws. */
    // The boxes given are those of rows that haven't grown, so what the last measure gave them is taken back first.
    async function measure(element: FmiWarningsCard, shown: number, content: number): Promise<boolean> {
        const haCard = one(element, "ha-card");
        haCard.style.removeProperty("--grow");
        haCard.style.removeProperty("--row-grow");
        const body = one(element, ".body");
        box(body, 100, shown);
        box(body.lastElementChild!, 100 + Math.min(content, shown) - 32, 32);
        Object.defineProperty(body, "scrollHeight", { value: Math.max(content, shown), configurable: true });
        Object.defineProperty(body, "clientHeight", { value: shown, configurable: true });
        (element as unknown as { fillRows(): void }).fillRows();
        await element.updateComplete;
        return one(element, ".lanes").classList.contains("packed");
    }

    it("gives each lane its full height when the list still shows all its rows, and packs them when it doesn't", async () => {
        const element = await card({ rows: 6 }, "grid");
        expect(element.shadowRoot!.querySelectorAll(".lanes > .lane")).toHaveLength(2);
        // Packed, the list has 150 px. Full lanes take 32 more, leaving 118.
        expect(await measure(element, 150, 118)).toBe(false);
        // Unpacked, the same content in the 118 px left stays so.
        expect(await measure(element, 118, 118)).toBe(false);
        // Content that grows past the room packs them again, and stays packed in the room that gives back.
        expect(await measure(element, 118, 130)).toBe(true);
        expect(await measure(element, 150, 130)).toBe(true);
    });

    it("gives a held card's spare room to its gaps first, then to its rows, and keeps the rest under them", async () => {
        const element = await card({ ...BARE, rows: 6 }, "grid");
        const haCard = one(element, "ha-card");
        const rows = element.shadowRoot!.querySelectorAll(".summary").length;
        // 20 px to spare: the one gap, between the timeline and the list, takes 12, and the rows share the rest less half a pixel.
        await measure(element, 150, 130);
        expect(haCard.style.getPropertyValue("--grow")).toBe("12px");
        expect(parseFloat(haCard.style.getPropertyValue("--row-grow"))).toBeCloseTo((20 - 12 - 0.5) / rows, 1);
        // 100 px to spare fills every gap and row, and leaves the rest under them.
        await measure(element, 150, 50);
        expect(haCard.style.getPropertyValue("--row-grow")).toBe("8px");
        // A list that scrolls has nothing to spare.
        await measure(element, 150, 200);
        expect(haCard.style.getPropertyValue("--grow")).toBe("");
        expect(haCard.style.getPropertyValue("--row-grow")).toBe("");
    });

    it("keeps a following card's lanes full, and a held card's packed until it has measured its room", async () => {
        const element = await card({}, "grid");
        expect(one(element, ".lanes").classList.contains("packed")).toBe(false);
        const held = await card({ rows: 3 }, "grid");
        expect(one(held, ".lanes").classList.contains("packed")).toBe(true);
    });
});
