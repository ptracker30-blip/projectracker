import { ratioFor, GRADES, type Grade, type Ratio } from "@/lib/rmc/calc";
import type { RmcCalc, RmcInput } from "@/lib/rmc/api";
import { num, shortDay, todayYmd } from "../labour-simple/shared";

/*
 * The calculation being typed. Numbers are kept as the text in the boxes (so "0." can be typed) and turned into
 * numbers only for the sums and for saving. Each pour has its own grade.
 */
export type RatioText = [string, string, string];
export type PourDraft = { key: string; name: string; l: string; w: string; d: string; c: string; grade: Grade; ratio: RatioText };
export type Draft = { title: string; wastagePct: string; note: string; pours: PourDraft[] };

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

export const blankDraft = (): Draft => ({ title: "", wastagePct: "5", note: "", pours: [blankPour()] });

/** A saved calculation, opened to change */
export const draftOf = (c: RmcCalc): Draft => ({
    title: c.title,
    wastagePct: String(c.wastagePct),
    note: c.note,
    pours: c.pours.map((p) => ({ key: newKey(), name: p.name, l: String(p.lengthM), w: String(p.widthM), d: String(p.depthM), c: String(p.count), grade: p.grade, ratio: text(p.ratio) })),
});

/** A pour in numbers, ready for the sums */
export const pourOf = (p: PourDraft) => ({
    name: p.name.trim(),
    lengthM: num(p.l),
    widthM: num(p.w),
    depthM: num(p.d),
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
    pours: d.pours.filter(typed).map(pourOf),
});

/** The first thing to fix before it can be saved, or null when it can */
export function problemOf(d: Draft): string | null {
    const pours = d.pours.filter(typed).map(pourOf);
    if (pours.length === 0) return "Add a pour with its size.";
    if (pours.some((p) => !p.name)) return "Give each pour a name.";
    if (pours.some((p) => !(p.lengthM > 0 && p.widthM > 0 && p.depthM > 0))) return "Each pour needs a length, width and depth above 0.";
    if (pours.some((p) => !(p.ratio[0] > 0))) return "The cement part of a custom mix must be more than 0.";
    if (num(d.wastagePct) > 50) return "Wastage can be up to 50%.";
    return null;
}