export class GooSliderEngine {
    /**
     * @param {{ root: HTMLElement, track: HTMLElement, fill: HTMLElement, knob: HTMLElement, drop: HTMLElement, num: HTMLElement, handle: HTMLElement }} parts the slider's elements
     * @param {{ min?: number, max?: number, value?: number, onChange?: (value: number) => void }} [options]
     */
    constructor(parts: {
        root: HTMLElement;
        track: HTMLElement;
        fill: HTMLElement;
        knob: HTMLElement;
        drop: HTMLElement;
        num: HTMLElement;
        handle: HTMLElement;
    }, { min, max, value, onChange }?: {
        min?: number;
        max?: number;
        value?: number;
        onChange?: (value: number) => void;
    });
    reduce: MediaQueryList;
    value: number;
    pressed: boolean;
    W: any;
    kx: {
        x: number;
        v: number;
    };
    dx: {
        x: number;
        v: number;
    };
    lift: {
        x: number;
        v: number;
    };
    swell: {
        x: number;
        v: number;
    };
    tx: number;
    tick(now: any): void;
    onDown: (e: any) => void;
    onKey: (e: any) => void;
    ro: ResizeObserver;
    /** stop everything (call when the slider leaves the page) */
    destroy(): void;
    /** new limits (keeps the value inside them) */
    setRange(min: any, max: any): void;
    min: any;
    max: any;
    /** silent: a value set from code (onChange isn't told). */
    set(v: any, { glide, silent }?: {
        glide?: boolean;
        silent?: boolean;
    }): void;
    keyHold: boolean;
    keyT: NodeJS.Timeout;
    last: any;
    raf: number;
    #private;
}
