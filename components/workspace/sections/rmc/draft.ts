import { ratioFor, GRADES, type Grade, type Ratio } from "@/lib/rmc/calc";
import type { RmcCalc, RmcInput } from "@/lib/rmc/api";
import { num, shortDay, todayYmd } from "../labour-simple/shared";

/*
 * The calculation being typed. Numbers are kept as the text in the boxes (so "0." can be typed) and turned into
 * numbers only for the sums and for saving. Each pour has its own grade.
 */
export type RatioText = [string, string, string];
export type PourDraft = { key: string; name: string; l: string; w: string; d: string; c: string; grade: Grade; ratio: RatioText };
/** The unit the sizes are typed in. Everything is saved in metres; feet are turned into metres for the sums. */
export type Unit = "m" | "ft";
export type Draft = { title: string; wastagePct: string; note: string; unit: Unit; pours: PourDraft[] };

const FT = 0.3048; // metres in a foot
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const toM = (v: number, unit: Unit) => (unit === "ft" ? r3(v * FT) : v);
const fromM = (v: number, unit: Unit) => (unit === "ft" ? r3(v / FT) : v);

/** The unit last used on this phone or computer (metres the first time) */
export function savedUnit(): Unit {
    try {
        return typeof window !== "undefined" && window.localStorage.getItem("rmc.unit") === "ft" ? "ft" : "m";
    } catch {
        return "m";
    }
}
export function rememberUnit(unit: Unit) {
    try {
        window.localStorage.setItem("rmc.unit", unit);
    } catch {
        /* private browsing: just not remembered */
    }
}

/** Switch every pour's typed sizes to the other unit, so each pour stays the same real size */
export function switchUnit(d: Draft, unit: Unit): Draft {
    if (unit === d.unit) return d;
    const conv = (v: string) => (v.trim() === "" ? v : String(fromM(toM(num(v), d.unit), unit)));
    return { ...d, unit, pours: d.pours.map((p) => ({ ...p, l: conv(p.l), w: conv(p.w), d: conv(p.d) })) };
}

let n = 0;
export const newKey = () => `p${Date.now()}${n++}`;
const text = (r: readonly number[]) => r.map(String) as RatioText;
export const gradeRatioText = (g: Grade, typed: RatioText): RatioText => {
    const fixed = GRADES[g as keyof typeof GRADES];
    return fixed ? text(fixed.ratio) : typed;
};

/** A new, empty pour: the same grade as the one before it (several beams in a row keep their grade) */
export const blankPour = (like?: PourDraft): PourDraft => ({
    key: newKey(),
    name: "",
    l: "",
    w: "",
    d: "",
    c: "1",
    grade: like?.grade ?? "M20",
    ratio: like ? [...like.ratio] : ["1", "1.5", "3"],
});

export const blankDraft = (unit: Unit = "m"): Draft => ({ title: "", wastagePct: "5", note: "", unit, pours: [blankPour()] });

/** A saved calculation, opened to change (sizes shown in the chosen unit) */
export const draftOf = (c: RmcCalc, unit: Unit = "m"): Draft => ({
    title: c.title,
    wastagePct: String(c.wastagePct),
    note: c.note,
    unit,
    pours: c.pours.map((p) => ({
        key: newKey(),
        name: p.name,
        l: String(fromM(p.lengthM, unit)),
        w: String(fromM(p.widthM, unit)),
        d: String(fromM(p.depthM, unit)),
        c: String(p.count),
        grade: p.grade,
        ratio: text(p.ratio),
    })),
});

/** A pour in numbers (always metres), ready for the sums */
export const pourOf = (p: PourDraft, unit: Unit = "m") => ({
    name: p.name.trim(),
    lengthM: toM(num(p.l), unit),
    widthM: toM(num(p.w), unit),
    depthM: toM(num(p.d), unit),
    count: Math.max(1, Math.round(num(p.c))),
    grade: p.grade,
    ratio: ratioFor(p.grade, p.ratio.map(num) as Ratio),
});

const typed = (p: PourDraft) => p.name.trim() || num(p.l) || num(p.w) || num(p.d);

/** What is sent when saving: empty pours left out; with no name, the calculation is called after the day */
export const inputOf = (d: Draft): RmcInput => ({
    title: d.title.trim() || `Concrete ${shortDay(todayYmd())}`,
    wastagePct: num(d.wastagePct),
    note: d.note.trim(),
    pours: d.pours.filter(typed).map((p) => pourOf(p, d.unit)),
});

/** The first thing to fix before it can be saved, or null when it can */
export function problemOf(d: Draft): string | null {
    const pours = d.pours.filter(typed).map((p) => pourOf(p, d.unit));
    if (pours.length === 0) return "Add a pour with its size.";
    if (pours.some((p) => !p.name)) return "Give each pour a name.";
    if (pours.some((p) => !(p.lengthM > 0 && p.widthM > 0 && p.depthM > 0))) return "Each pour needs a length, width and depth above 0.";
    if (pours.some((p) => !(p.ratio[0] > 0))) return "The cement part of a custom mix must be more than 0.";
    if (num(d.wastagePct) > 50) return "Wastage can be up to 50%.";
    return null;
}