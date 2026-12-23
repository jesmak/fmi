import { describe, expect, it } from "vitest";
import {
    lastDay,
    measurementsByWinter,
    nearest,
    periodAt,
    periodsIn,
    periodsOf,
    restrictionNow,
    shareOf,
    spanOf,
    winterName,
    winterOf,
} from "../src/winter";

const time = (text: string) => Date.parse(text);
/** As the port's sensor has them: from midnight to midnight in Finland, which is another hour in summer time. */
const PERIODS = periodsOf([
    { start: "2026-01-06T22:00:00+00:00", end: "2026-01-31T22:00:00+00:00", restriction: "II 2000" },
    { start: "2026-01-31T22:00:00+00:00", end: "2026-04-06T21:00:00+00:00", restriction: "IB 2000" },
]);

describe("a winter", () => {
    it("starts in August, for the one to come", () => {
        expect(winterOf(time("2026-07-31T23:59:00Z"))).toBe(2025);
        expect(winterOf(time("2026-08-01T00:00:00Z"))).toBe(2026);
        expect(winterOf(time("2027-04-10T12:00:00+03:00"))).toBe(2026);
        expect(winterName(2026)).toBe("26–27");
        expect(winterName(2099)).toBe("99–00");
    });

    it("has the same day at the same place in every winter, give or take a leap day", () => {
        const places = [2021, 2023, 2025].map((winter) => shareOf(winter, Date.UTC(winter + 1, 2, 1)));
        expect(Math.max(...places) - Math.min(...places)).toBeLessThan(0.005);
        expect(shareOf(2025, spanOf(2025)[1])).toBe(1);
    });
});

describe("the measurements", () => {
    it("are kept by the winter, the snow only where it was measured", () => {
        const winters = measurementsByWinter({
            winters: [
                { winter: 2026, measurements: [] },
                {
                    winter: 2025,
                    measurements: [
                        { time: "2026-01-20T08:00:00+00:00", ice: 12, snow: 0 },
                        { time: "2026-02-03T08:00:00+00:00", ice: 18, snow: null },
                    ],
                },
            ],
        });
        expect([...winters.keys()]).toEqual([2026, 2025]);
        expect(winters.get(2025)).toEqual([
            { time: time("2026-01-20T08:00:00Z"), ice: 12, snow: 0 },
            { time: time("2026-02-03T08:00:00Z"), ice: 18 },
        ]);
    });

    it("are found by the nearest one", () => {
        const measured = ["2026-01-10", "2026-01-20", "2026-02-20"].map((day) => ({ time: time(day), ice: 5 }));
        expect(nearest(measured, time("2025-11-01"))).toBe(0);
        expect(nearest(measured, time("2026-01-16"))).toBe(1);
        expect(nearest(measured, time("2026-05-01"))).toBe(2);
    });
});

describe("the restrictions", () => {
    it("change at midnight, and end on the day before their end", () => {
        expect(periodAt(PERIODS, time("2026-01-31T23:59:00+02:00"))?.text).toBe("II 2000");
        expect(periodAt(PERIODS, time("2026-02-01T00:00:00+02:00"))?.text).toBe("IB 2000");
        expect(new Date(lastDay(PERIODS[1]!.to!)).toLocaleDateString("fi-FI", { timeZone: "Europe/Helsinki" })).toBe("6.4.2026");
    });

    it("tell what is in force, what is coming, or when they were over, within the winter only", () => {
        const now = (day: string, winter = 2025) => restrictionNow(PERIODS, winter, time(`${day}T12:00:00+02:00`));
        expect(now("2025-12-23")).toEqual({ kind: "coming", text: "II 2000", from: PERIODS[0]!.from });
        expect(now("2026-02-25")).toEqual({ kind: "in_force", text: "IB 2000", from: PERIODS[1]!.from });
        expect(now("2026-04-10")).toEqual({ kind: "over", last: PERIODS[1]!.to! - 1 });
        expect(now("2026-12-23", 2026)).toEqual({ kind: "none" });
    });

    it("are drawn to now while they have no end", () => {
        const open = periodsOf([{ start: "2027-01-09T22:00:00+00:00", end: null, restriction: "II 2000" }]);
        const now = time("2027-01-20T12:00:00+02:00");
        expect(periodsIn(open, 2026, now)).toEqual([{ ...open[0], until: now }]);
        expect(restrictionNow(open, 2026, now)).toMatchObject({ kind: "in_force" });
        expect(periodsIn(open, 2025, now)).toEqual([]);
    });

    it("are none when the sensor has none to tell", () => {
        expect(periodsOf(undefined)).toEqual([]);
    });
});
