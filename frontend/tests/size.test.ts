import { afterEach, describe, expect, it, vi } from "vitest";

import "../src/fmi-warnings-card";
import type { FmiWarningsCard } from "../src/fmi-warnings-card";
import type { HomeAssistant } from "../src/hass";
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

function hass(warnings: Warning[]): HomeAssistant {
    return {
        locale: { language: "fi", time_zone: "server" },
        config: { time_zone: "Europe/Helsinki" },
        states: {
            [ENTITY]: {
                entity_id: ENTITY,
                state: warnings.length ? "orange" : "none",
                last_changed: "",
                attributes: { warning_types: ["wind", "rain"], active_warnings: warnings.length, warnings },
            },
        },
    } as HomeAssistant;
}

async function card(config: Record<string, unknown> = {}, layout?: string, warnings: Warning[] = [WIND, RAIN]): Promise<FmiWarningsCard> {
    const element = document.createElement("fmi-warnings-card") as FmiWarningsCard;
    element.setConfig({ type: "custom:fmi-warnings-card", entity: ENTITY, ...config } as never);
    element.hass = hass(warnings);
    element.layout = layout;
    document.body.append(element);
    await element.updateComplete;
    return element;
}

function one(element: Element, selector: string): HTMLElement {
    return element.shadowRoot!.querySelector<HTMLElement>(selector)!;
}

// happy-dom lays nothing out, so each part is given the box it would have, measured from the card's top, drawn at `scale`.
function box(target: Element, top: number, bottom: number, scale = 1): void {
    target.getBoundingClientRect = () =>
        ({ top: top * scale, bottom: bottom * scale, height: (bottom - top) * scale, width: 300 * scale }) as DOMRect;
}

const PARTS = ":scope > .card-title, :scope > .message, :scope > .empty, :scope > .body > .timeline, :scope > .body > .rows > .row";

/** Gives the card a width and its last part a box ending at `end`, drawn at `scale`. */
function laidOut(element: FmiWarningsCard, end: number, scale = 1): void {
    const haCard = one(element, "ha-card");
    Object.defineProperty(haCard, "clientWidth", { value: 300, configurable: true });
    box(haCard, 0, 56, scale);
    const parts = haCard.querySelectorAll(PARTS);
    box(parts[parts.length - 1], end - 32, end, scale);
}

function style(element: FmiWarningsCard): string {
    return one(element, "ha-card").getAttribute("style") ?? "";
}

/** Lays the card out with its last part ending at `end`, drawn at `scale`, fills its rows and returns its style. */
async function filled(element: FmiWarningsCard, end: number, scale = 1): Promise<string> {
    laidOut(element, end, scale);
    const haCard = one(element, "ha-card");
    // The width it is laid out at, which a scale doesn't change.
    const computed = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation((target, pseudo) =>
        target === haCard ? ({ ...computed(target, pseudo), width: "300px" } as CSSStyleDeclaration) : computed(target, pseudo),
    );
    (element as unknown as { fillRows(): void }).fillRows();
    vi.restoreAllMocks();
    await element.updateComplete;
    return style(element);
}

afterEach(() => {
    document.body.innerHTML = "";
});

describe("filling the rows of a sections view", () => {
    // The content ends 11 px of padding under its last part: at 150 px with it ending at 139.
    it.each([
        ["whole rows", {}, "min-height: 184px; --spare: 17px"],
        ["half rows", { row_step: "half" }, "min-height: 152px; --spare: 1px"],
    ])("on automatic rows, ends on %s", async (_name, config, expected) => {
        expect(await filled(await card(config, "grid"), 139)).toBe(expected);
    });

    // The content is 120.4 px, a fraction over two rows, and then 216 px drawn at 0.8, as a dialog opening draws the card.
    it.each([
        ["takes the next row for a content a fraction of a pixel over one", 109.4, 1, "min-height: 184px; --spare: 31px"],
        ["measures a card drawn scaled, in the layout's pixels", 205, 0.8, "min-height: 248px; --spare: 16px"],
    ])("%s", async (_name, end, scale, expected) => {
        expect(await filled(await card({}, "grid"), end, scale)).toBe(expected);
    });

    // Without a title the content is centred, so only the upper half of the room, 17 of 34 px, goes above it.
    it.each<[string, Record<string, unknown>, Warning[], string, string, number]>([
        ["under the title", { title: "Varoitukset" }, [WIND], ".card-title", "padding-bottom", 34],
        ["under the line saying there are none, right under the title", { title: "Varoitukset" }, [], ".empty", "padding-bottom", 34],
        ["half of it above the timeline and the rows without a title", {}, [WIND], ".body", "padding-top", 17],
        ["half of it above the line saying there are none without a title", {}, [], ".empty", "padding-top", 17],
    ])("puts the spare room %s, and doesn't count it again once drawn", async (_name, config, warnings, holder, side, drawn) => {
        const element = await card(config, "grid", warnings);
        expect([...element.shadowRoot!.querySelectorAll(".spare, .spare-top")]).toEqual([one(element, holder)]);
        expect(await filled(element, 139)).toBe(`min-height: 184px; --spare: ${drawn}px`);
        one(element, holder).style.setProperty(side, `${drawn}px`);
        expect(await filled(element, 139 + drawn)).toBe(`min-height: 184px; --spare: ${drawn}px`);
    });

    it("measures to its last part's end, never an element a theme adds after it", async () => {
        const element = await card({}, "grid");
        const added = document.createElement("div");
        box(added, 0, 900);
        one(element, "ha-card").append(added);
        expect(await filled(element, 139)).toBe("min-height: 184px; --spare: 17px");
    });

    // Each fold counts at its slide's end, whatever its drawn height: open at its details, shut at nothing. The content
    // drawn ends at 150 px, so it comes to 150 plus each fold's end less its drawn height, less the spare room above the
    // body as drawn, which moves with the slide. The first row's details are 80 px, the second's 50.
    it.each<[string, [boolean, number], [boolean, number], number, string]>([
        ["the first opening alone, 150 − 30 + 80 = 200", [true, 30], [false, 0], 0, "min-height: 248px; --spare: 24px"],
        ["the first shutting alone, 150 − 30 = 120", [false, 30], [false, 0], 0, "min-height: 120px"],
        ["the first opening as the second shuts, 150 − 30 + 80 − 30 = 170", [true, 30], [false, 30], 0, "min-height: 184px; --spare: 7px"],
        [
            "the first shutting as the second opens, 150 − 30 − 30 + 50 = 140",
            [false, 30],
            [true, 30],
            0,
            "min-height: 184px; --spare: 22px",
        ],
        ["both shutting at once, 150 − 30 − 30 = 90", [false, 30], [false, 30], 0, "min-height: 120px; --spare: 15px"],
        ["the first open at rest and the second shut, 150", [true, 80], [false, 0], 0, "min-height: 184px; --spare: 17px"],
        [
            "the first opening as the spare room is drawn at 20, 150 − 20 − 30 + 80 = 180",
            [true, 30],
            [false, 0],
            20,
            "min-height: 184px; --spare: 2px",
        ],
    ])("counts each row at the end of its slide with %s", async (_name, first, second, spare, expected) => {
        const element = await card({}, "grid");
        const expanders = [...element.shadowRoot!.querySelectorAll<HTMLElement>(".expander")];
        expect(expanders.length).toBe(2);
        [first, second].forEach(([open, drawn], index) => {
            expanders[index].classList.toggle("open", open);
            box(expanders[index], 0, drawn);
            box(expanders[index].querySelector(".details")!, 0, index === 0 ? 80 : 50);
        });
        one(element, ".body").style.paddingTop = `${spare}px`;
        expect(await filled(element, 139)).toBe(expected);
    });

    it.each([
        ["outside a sections view", {}, undefined, ""],
        ["on rows set in the layout tab", { grid_options: { rows: 5 } }, "grid", "height: 100%"],
    ])("leaves its rows alone %s", async (_name, config, layout, expected) => {
        expect(await filled(await card(config, layout), 139)).toBe(expected);
    });

    // 500 px rounded down to the rows is 440.
    it.each([
        ["under it, on the rows its content needs", 139, "max-height: 440px; min-height: 184px; --spare: 17px"],
        ["over it, on the limit rounded down to the rows", 600, "max-height: 440px; min-height: 440px"],
    ])("grows up to a limit on automatic rows %s", async (_name, end, expected) => {
        expect(await filled(await card({ max_height: 500 }, "grid"), end)).toBe(expected);
    });

    // Held to 300 px, the room left over is spread as on filled rows while it is less than a row, and otherwise left under
    // the content. The rows scrolled down by 100 px end 100 px lower than drawn.
    it.each<[string, Record<string, unknown>, number, number, string]>([
        ["a little room under the title", { title: "Varoitukset" }, 260, 0, "height: 300px; --spare: 29px"],
        ["a little room around the content without a title", {}, 260, 0, "height: 300px; --spare: 14px"],
        ["a row or more under the content", { title: "Varoitukset" }, 200, 0, "height: 300px"],
        ["nothing for scrolled rows longer than the card", { title: "Varoitukset" }, 280, 100, "height: 300px"],
    ])("held to a height, spreads %s", async (_name, config, end, scrolled, expected) => {
        const element = await card({ ...config, height: 300 }, "grid");
        laidOut(element, end);
        box(one(element, "ha-card"), 0, 300);
        Object.defineProperty(one(element, ".body"), "scrollTop", { value: scrolled, configurable: true });
        (element as unknown as { fillRows(): void }).fillRows();
        await element.updateComplete;
        expect(style(element)).toBe(expected);
    });

    it("lets go of the rows it filled once held to a height, and doesn't bring them back before it is measured again", async () => {
        const element = await card({}, "grid");
        expect(await filled(element, 139)).toBe("min-height: 184px; --spare: 17px");
        element.setConfig({ type: "custom:fmi-warnings-card", entity: ENTITY, height: 300 } as never);
        await element.updateComplete;
        expect(await filled(element, 139)).toBe("height: 300px");
        element.setConfig({ type: "custom:fmi-warnings-card", entity: ENTITY } as never);
        await element.updateComplete;
        expect(style(element)).toBe("");
    });
});
