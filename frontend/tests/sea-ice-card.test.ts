import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import "../src/fmi-sea-ice-card";
import type { FmiSeaIceCard } from "../src/fmi-sea-ice-card";
import type { HomeAssistant } from "../src/hass";

type Card = FmiSeaIceCard;

const ICE_SENSOR = "sensor.example_ice";
const PORT_SENSOR = "sensor.example_port_restriction";
const CONFIG = { type: "custom:fmi-sea-ice-card", entity: ICE_SENSOR, restriction_entity: PORT_SENSOR };
/** Two winters of ice, by the day and the thickness. */
const ICE: Record<number, [string, number, number | null][]> = {
    2024: [
        ["2025-01-10", 5, null],
        ["2025-02-20", 60, 4],
    ],
    2025: [
        ["2026-01-08", 10, 3],
        ["2026-02-23", 50, null],
    ],
};
const RESTRICTIONS = [{ start: "2026-01-06T22:00:00+00:00", end: "2026-04-06T21:00:00+00:00", restriction: "IB 2000" }];

interface Message {
    type: string;
    entity_id: string;
    earlier_winters: number;
}

/** Home Assistant in Finnish with that ice, and every message the card sent it. */
function house({ error = undefined as { code: string } | undefined, language = "fi" } = {}) {
    const sent: Message[] = [];
    const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => ({
        entity_id,
        state: value,
        last_changed: "",
        attributes,
    });
    const home = {
        sent,
        error,
        language,
        states: {
            [ICE_SENSOR]: state(ICE_SENSOR, "50"),
            [PORT_SENSOR]: state(PORT_SENSOR, "none", { restrictions: RESTRICTIONS }),
        } as HomeAssistant["states"],
        entities: {
            [ICE_SENSOR]: { entity_id: ICE_SENSOR, device_id: "station", platform: "fmi_open_data" },
            [PORT_SENSOR]: { entity_id: PORT_SENSOR, device_id: "port", platform: "digitraffic_live" },
        },
        devices: { station: { name: "Esimerkkisatama" }, port: { name: "Satama 1", name_by_user: "Satama" } },
        callWS: async (message: Message) => {
            sent.push(message);
            if (home.error) throw home.error;
            const current = new Date().getUTCMonth() >= 7 ? new Date().getUTCFullYear() : new Date().getUTCFullYear() - 1;
            return {
                winters: Array.from({ length: message.earlier_winters + 1 }, (_, back) => ({
                    winter: current - back,
                    measurements: (ICE[current - back] ?? [])
                        .map(([day, ice, snow]) => ({ time: `${day}T08:00:00+00:00`, ice, snow }))
                        .filter(({ time }) => Date.parse(time) < Date.now()),
                })),
            };
        },
    };
    return home;
}

const asHass = (home: ReturnType<typeof house>) => home as unknown as HomeAssistant;

async function settle(card: Card): Promise<void> {
    for (let round = 0; round < 5; round++) {
        await vi.advanceTimersByTimeAsync(0);
        await card.updateComplete;
    }
}

async function show(home: ReturnType<typeof house>, now: string, config: Record<string, unknown> = {}): Promise<Card> {
    vi.setSystemTime(new Date(`${now}T12:00:00+02:00`));
    const card = document.createElement("fmi-sea-ice-card");
    card.setConfig({ ...CONFIG, ...config });
    card.hass = asHass(home);
    document.body.append(card);
    await settle(card);
    return card;
}

const all = (card: Card, selector: string) => [...card.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
const texts = (card: Card, selector: string) => all(card, selector).map((found) => found.textContent!.replace(/\s+/g, " ").trim());

/** The popups' lines. */
const popups = (card: Card) => all(card, ".look-tip").map((tip) => [...tip.children].map((line) => line.textContent));

async function press(card: Card, ...keys: string[]): Promise<void> {
    for (const key of keys) all(card, ".winters")[0]!.dispatchEvent(new KeyboardEvent("keydown", { key }));
    await settle(card);
}

beforeEach(() => {
    vi.useFakeTimers();
    // happy-dom lays nothing out, so the big chart is given its size.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(392);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(164);
});

afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe("the sea ice card", () => {
    it("draws this winter's measurements, and each earlier winter on a lane with its peak", async () => {
        const card = await show(house(), "2026-02-25");
        expect(texts(card, ".reading")).toEqual(["50 cm"]);
        expect(texts(card, ".look-sub")).toEqual(["Esimerkkisatama · mitattu 23.2."]);
        expect(all(card, ".point")).toHaveLength(2);
        expect(texts(card, ".now .class")).toEqual(["IB"]);
        expect(texts(card, ".name")).toEqual(["24–25", "23–24", "22–23", "21–22", "20–21"]);
        expect(texts(card, ".peak")).toEqual(["60 cm", "–", "–", "–", "–"]);
        expect(texts(card, ".footer .pill")).toEqual(["Satama IB 2000, 7.1. alkaen"]);
    });

    it("draws the last winter dotted until this one has a measurement", async () => {
        const card = await show(house(), "2026-12-23");
        expect(texts(card, ".look-header .pill")).toEqual(["Ei vielä mittauksia"]);
        expect(texts(card, ".look-legend")).toEqual(["Viime talvi"]);
        expect(all(card, "path.ghost")).toHaveLength(1);
        expect(all(card, ".point")).toHaveLength(0);
        expect(texts(card, ".unrestricted")).toEqual(["Ei jäärajoituksia"]);
        expect(texts(card, ".footer .pill")).toEqual(["Satama, ei rajoituksia"]);
        // The last winter is on two charts, and only the one pointed at has the popup.
        await press(card, "ArrowRight");
        expect(popups(card)).toEqual([["23.2.2026", "Jäätä 50 cm", "Rajoitus IB 2000"]]);
        expect(all(card, ".hovered")).toHaveLength(1);
        expect(all(card, ".now .hovered")).toHaveLength(1);
        await press(card, "ArrowDown");
        expect(all(card, ".lane .hovered")).toHaveLength(1);
        expect(all(card, ".now .hovered")).toHaveLength(0);
    });

    it("doesn't pass an old measurement off as today's ice", async () => {
        const card = await show(house(), "2026-04-10");
        expect(texts(card, ".reading")).toEqual([]);
        expect(texts(card, ".look-header .pill")).toEqual(["Ei tuoretta mittausta"]);
        expect(texts(card, ".look-sub")).toEqual(["Esimerkkisatama · viimeksi 50 cm 23.2."]);
        expect(texts(card, ".footer .pill")).toEqual(["Satama, rajoitus päättyi 6.4."]);
    });

    it("doesn't take a sensor that says nothing for a port without restrictions", async () => {
        const home = house();
        home.states[PORT_SENSOR] = { ...home.states[PORT_SENSOR]!, state: "unavailable", attributes: {} };
        const card = await show(home, "2026-02-25");
        expect(texts(card, ".unrestricted")).toEqual([]);
        expect(texts(card, ".footer .pill")).toEqual(["Satama, ei tietoa"]);
    });

    it("shows the measurement nearest the pointer, and on the band the restriction there", async () => {
        const card = await show(house(), "2026-02-25");
        const [now, lane] = all(card, ".chart");
        for (const [chart, top, height] of [
            [now!, 0, 166],
            [lane!, 190, 24],
        ] as const)
            chart.getBoundingClientRect = () => ({ left: 0, width: 392, top, height, bottom: top + height }) as DOMRect;
        const point = async (chart: HTMLElement, clientX: number, clientY: number) => {
            chart.firstElementChild!.dispatchEvent(new MouseEvent("pointermove", { clientX, clientY, bubbles: true }));
            await settle(card);
            return popups(card);
        };
        expect(await point(now!, 120, 60)).toEqual([["8.1.2026", "Jäätä 10 cm", "Lunta jäällä 3 cm", "Rajoitus IB 2000"]]);
        // The same measurement pointed at again draws nothing again.
        const drawn = vi.spyOn(card as unknown as { render: () => unknown }, "render");
        await point(now!, 121, 60);
        expect(drawn).not.toHaveBeenCalled();
        expect(await point(now!, 220, 160)).toEqual([["IB 2000", "7.1.–6.4."]]);
        // Beside the band there is no restriction, so the ice is shown.
        expect(await point(now!, 20, 160)).toEqual([["8.1.2026", "Jäätä 10 cm", "Lunta jäällä 3 cm", "Rajoitus IB 2000"]]);
        expect(await point(lane!, 230, 200)).toEqual([["20.2.2025", "Jäätä 60 cm", "Lunta jäällä 4 cm"]]);
        all(card, ".winters")[0]!.dispatchEvent(new MouseEvent("pointerleave"));
        await settle(card);
        expect(popups(card)).toEqual([]);
    });

    it("reads the winters again when its sensor changes or an hour has passed, and not for the rest of the house", async () => {
        const home = house();
        const card = await show(home, "2026-02-25");
        expect(home.sent).toEqual([{ type: "fmi_open_data/sea_ice", entity_id: ICE_SENSOR, earlier_winters: 5 }]);
        card.hass = asHass({ ...home, states: { ...home.states, "sun.sun": { ...home.states[ICE_SENSOR]! } } });
        await settle(card);
        expect(home.sent).toHaveLength(1);
        card.hass = asHass({ ...home, states: { ...home.states, [ICE_SENSOR]: { ...home.states[ICE_SENSOR]!, state: "55" } } });
        await settle(card);
        expect(home.sent).toHaveLength(2);
        await vi.advanceTimersByTimeAsync(60 * 60_000);
        expect(home.sent).toHaveLength(3);
    });

    it("keeps what it has when a read fails, says so when it has nothing, and tries again in a minute", async () => {
        const home = house({ error: { code: "connection_problem" } });
        const card = await show(home, "2026-02-25");
        expect(texts(card, ".look-message-words")).toEqual(["Mittaukset eivät ole juuri nyt saatavilla"]);
        expect(all(card, ".look-header")).toHaveLength(0);
        home.error = undefined;
        await vi.advanceTimersByTimeAsync(60_000);
        await settle(card);
        expect(texts(card, ".look-message-words")).toEqual([]);
        expect(texts(card, ".reading")).toEqual(["50 cm"]);
        home.error = { code: "connection_problem" };
        await vi.advanceTimersByTimeAsync(60 * 60_000);
        await settle(card);
        expect(texts(card, ".reading")).toEqual(["50 cm"]);
    });

    it.each([
        ["", undefined, "Valitse jään paksuuden anturi kortin asetuksista", 0],
        ["sensor.gone", undefined, "Jään paksuuden anturia ei löydy", 0],
        [ICE_SENSOR, { code: "not_supported" }, "Valittu anturi ei ole jään paksuuden anturi", 1],
    ])("says what is wrong with the sensor %s, under a title only when the settings have one", async (entity, error, text, asked) => {
        const home = house({ error });
        const card = await show(home, "2026-02-25", { entity, title: "Jää" });
        expect(texts(card, ".look-message-words")).toEqual([text]);
        expect(texts(card, ".look-title")).toEqual(["Jää"]);
        expect(all(card, ".look-disc")).toHaveLength(0);
        expect(home.sent).toHaveLength(asked);
    });

    it("says when the port's sensor isn't found, with its ID behind the info button", async () => {
        const card = await show(house(), "2026-02-25", { restriction_entity: "sensor.gone" });
        expect(texts(card, ".footer .pill")).toEqual(["Sataman rajoitusanturia ei löydy"]);
        expect(texts(card, ".footer .look-ids")).toEqual(["sensor.gone"]);
        expect(all(card, ".footer button.pill")).toHaveLength(0);
    });

    it("has its frame, its lanes and the link before the first answer", async () => {
        const home = { ...house(), callWS: () => new Promise(() => undefined) };
        const card = await show(home as unknown as ReturnType<typeof house>, "2026-02-25");
        expect(all(card, ".now")).toHaveLength(1);
        expect(texts(card, ".peak")).toEqual(["–", "–", "–", "–", "–"]);
        expect(texts(card, ".footer .link")).toEqual(["FMI:n jääkartta"]);
        // Nothing is said of the ice before anything is known of it.
        expect(all(card, ".reading, .look-header .pill, path")).toHaveLength(0);
    });

    it("throws a late answer for the sensor before away", async () => {
        const home = house();
        const answers: (() => void)[] = [];
        const { callWS } = home;
        home.callWS = async (message: Message) => {
            const answer = await callWS(message);
            await new Promise<void>((resolve) => answers.push(resolve));
            return message.entity_id === ICE_SENSOR ? answer : { winters: [] };
        };
        home.states["sensor.other_ice"] = { ...home.states[ICE_SENSOR]!, entity_id: "sensor.other_ice" };
        const card = await show(home, "2026-02-25");
        card.setConfig({ ...CONFIG, entity: "sensor.other_ice" });
        await settle(card);
        answers[1]!();
        await settle(card);
        answers[0]!();
        await settle(card);
        expect(home.sent.map((message) => message.entity_id)).toEqual([ICE_SENSOR, "sensor.other_ice"]);
        expect(texts(card, ".reading")).toEqual([]);
    });

    it("reads nothing while it is off the page, and again once back", async () => {
        const home = house();
        const card = await show(home, "2026-02-25");
        card.remove();
        card.hass = asHass({ ...home, states: { ...home.states, [ICE_SENSOR]: { ...home.states[ICE_SENSOR]!, state: "55" } } });
        await settle(card);
        await vi.advanceTimersByTimeAsync(2 * 60 * 60_000);
        expect(home.sent).toHaveLength(1);
        document.body.append(card);
        await settle(card);
        expect(home.sent).toHaveLength(2);
    });

    it("leaves out everything about restrictions without a port", async () => {
        const card = await show(house(), "2026-02-25", { restriction_entity: undefined });
        expect(all(card, ".period, .ground, .unrestricted, .footer .pill")).toHaveLength(0);
        expect(texts(card, ".footer .link")).toEqual(["FMI:n jääkartta"]);
        await press(card, "ArrowRight");
        expect(popups(card)).toEqual([["23.2.2026", "Jäätä 50 cm"]]);
    });

    it("has nothing of the earlier winters when they are off, not even the last one's line", async () => {
        const home = house();
        const card = await show(home, "2026-12-23", { show_earlier_winters: false });
        expect(home.sent[0]!.earlier_winters).toBe(0);
        expect(card.getGridOptions()).toMatchObject({ rows: 5, min_rows: 5, max_rows: 5 });
        expect(all(card, ".lane, .look-legend")).toHaveLength(0);
        expect(all(card, "path")).toHaveLength(0);
        expect(texts(card, ".look-header .pill")).toEqual(["Ei vielä mittauksia"]);
        card.setConfig(CONFIG);
        await settle(card);
        expect(home.sent[1]!.earlier_winters).toBe(5);
        expect(all(card, ".lane")).toHaveLength(5);
        expect(card.getGridOptions()).toMatchObject({ rows: 7 });
    });

    it("takes the names from the devices, unless it is given one, and a title and an icon of a space or nothing away", async () => {
        const home = house();
        const card = await show(home, "2026-02-25", { name: "Satama 10 km", title: " ", icon: "" });
        expect(texts(card, ".look-sub")).toEqual(["Satama 10 km · mitattu 23.2."]);
        expect(texts(card, ".look-title")).toEqual([""]);
        expect(all(card, ".look-disc")).toHaveLength(0);
        // A change of the looks alone asks for nothing again. An icon that isn't text is as one left out.
        card.setConfig({ ...CONFIG, title: "Jää", icon: 5 as unknown as string });
        await settle(card);
        expect(texts(card, ".look-title")).toEqual(["Jää"]);
        expect(all(card, ".look-disc ha-icon")).toMatchObject([{ icon: "mdi:snowflake" }]);
        expect(home.sent).toHaveLength(1);
    });

    it("speaks English, with Finland's days", async () => {
        const card = await show(house({ language: "en" }), "2026-02-25");
        expect(texts(card, ".look-title")).toEqual(["Sea ice"]);
        expect(texts(card, ".look-sub")).toEqual(["Esimerkkisatama · measured 2/23"]);
        expect(texts(card, ".footer .pill")).toEqual(["Satama IB 2000, from 1/7"]);
    });
});
