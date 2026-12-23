/**
 * Winters of sea ice and a port's traffic restrictions, and where they are on the chart. Times are in milliseconds, and
 * a winter is named by the year it starts in. A winter's days are UTC's, as a few hours don't show on its chart.
 */
const DAY_MS = 86_400_000;
/** The ice is measured about once a week, with gaps of up to a month. In two weeks it has changed too much to pass for today's. */
const FRESH_MS = 14 * DAY_MS;
/** August, from which the chart is of the winter to come. The integration's winters start then too. */
const WINTER_STARTS = 7;

/** A measurement of the ice's thickness and the snow on it, in centimetres. */
export interface Measurement {
    time: number;
    ice: number;
    snow?: number;
}

/** What a ship needs to be let into the port, such as "IB 2000", for a time. */
export interface Period {
    from: number;
    /** Undefined when it has no end yet. */
    to?: number;
    text: string;
}

/** The answer of the integration's `sea_ice` command, the newest winter first and each in the order of time. */
export interface Winters {
    winters: { winter: number; measurements: { time: string; ice: number; snow: number | null }[] }[];
}

export function winterOf(time: number): number {
    const date = new Date(time);
    return date.getUTCMonth() >= WINTER_STARTS ? date.getUTCFullYear() : date.getUTCFullYear() - 1;
}

/** The winter's name, such as "26–27". */
export function winterName(winter: number): string {
    return [winter, winter + 1].map((year) => String(year % 100).padStart(2, "0")).join("–");
}

/** The time a winter is drawn for, from November to the middle of May. */
export function spanOf(winter: number): [number, number] {
    return [Date.UTC(winter, 10, 1), Date.UTC(winter + 1, 4, 16)];
}

/** How far along the winter's span the time is, from 0 to 1. */
export function shareOf(winter: number, time: number): number {
    const [from, to] = spanOf(winter);
    return (time - from) / (to - from);
}

/** The first of each month inside the span, but the span's own first day. */
export function monthsOf(winter: number): number[] {
    return [0, 1, 2, 3, 4, 5].map((month) => Date.UTC(winter, 11 + month, 1));
}

export function measurementsByWinter({ winters }: Winters): Map<number, Measurement[]> {
    return new Map(
        winters.map(({ winter, measurements }) => [
            winter,
            measurements.map(({ time, ice, snow }) => ({ time: Date.parse(time), ice, ...(snow === null ? {} : { snow }) })),
        ]),
    );
}

/** The periods in the port sensor's `restrictions` attribute. */
export function periodsOf(attribute: unknown): Period[] {
    if (!Array.isArray(attribute)) return [];
    return (attribute as { start: string; end: string | null; restriction: string }[]).map(({ start, end, restriction }) => ({
        from: Date.parse(start),
        ...(end ? { to: Date.parse(end) } : {}),
        text: restriction,
    }));
}

export function periodAt(periods: Period[], time: number): Period | undefined {
    return periods.find(({ from, to }) => from <= time && (to === undefined || time < to));
}

/** A period with where its drawing ends, which is now for one without an end. */
export type DrawnPeriod = Period & { until: number };

export function periodsIn(periods: Period[], winter: number, now: number): DrawnPeriod[] {
    const [from, to] = spanOf(winter);
    return periods
        .map((period) => ({ ...period, until: period.to ?? Math.max(now, period.from) }))
        .filter((period) => period.from < to && period.until > from);
}

export type Restriction =
    | { kind: "in_force" | "coming"; text: string; from: number }
    /** `last` is the last day it was in force. */
    | { kind: "over"; last: number }
    | { kind: "none" };

/** What the winter's restrictions come to now: the one in force, the next one coming, or that they are over. */
export function restrictionNow(periods: Period[], winter: number, now: number): Restriction {
    const ofWinter = periodsIn(periods, winter, now);
    const current = periodAt(periods, now);
    if (current) return { kind: "in_force", text: current.text, from: current.from };
    const coming = ofWinter.find(({ from }) => from > now);
    if (coming) return { kind: "coming", text: coming.text, from: coming.from };
    return ofWinter.length ? { kind: "over", last: lastDay(Math.max(...ofWinter.map(({ until }) => until))) } : { kind: "none" };
}

/** A period ends at midnight, which belongs to the day after its last one. */
export function lastDay(end: number): number {
    return end - 1;
}

export function isFresh(measurement: Measurement, now: number): boolean {
    return now - measurement.time <= FRESH_MS;
}

export function thickest(measurements: Measurement[]): number | undefined {
    return measurements.length ? Math.max(...measurements.map(({ ice }) => ice)) : undefined;
}

export function nearest(measurements: Measurement[], time: number): number {
    const gap = (index: number) => Math.abs(measurements[index]!.time - time);
    return measurements.reduce((best, _, index) => (gap(index) < gap(best) ? index : best), 0);
}
