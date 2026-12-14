"use client";

import type { ReactNode } from "react";

/**
 * Opens and closes its content smoothly (the height glides instead of jumping). The content stays in the page while
 * closed, but can't be reached with Tab or a screen reader until it opens.
 */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
    return (
        <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
            inert={!open}
        >
            <div className="min-h-0 overflow-hidden">{children}</div>
        </div>
    );
}