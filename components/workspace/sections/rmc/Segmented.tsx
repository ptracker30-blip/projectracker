"use client";

/** A two-way switch with a white pill that slides to the chosen side (like the iPhone's segmented control) */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label: string }) {
    const index = Math.max(0, options.findIndex(([k]) => k === value));
    return (
        <div role="radiogroup" aria-label={label} className="relative inline-grid rounded-xl bg-[#EFEFED] p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
            <span
                aria-hidden
                className="absolute bottom-1 left-1 top-1 rounded-lg bg-white shadow-[0_1px_3px_rgba(17,17,17,0.12)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
                style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
            />
            {options.map(([k, text]) => (
                <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={k === value}
                    onClick={() => onChange(k)}
                    className={`relative z-10 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${k === value ? "text-[#111111]" : "text-[#666666] hover:text-[#111111]"
                        }`}
                >
                    {text}
                </button>
            ))}
        </div>
    );
}