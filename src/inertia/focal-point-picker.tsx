import type { KeyboardEvent, MouseEvent } from 'react';

type Props = {
    src: string;
    x: number;
    y: number;
    onChange: (x: number, y: number) => void;
    disabled?: boolean;
};

const STEP = 0.05;
const clamp = (value: number) => Math.min(1, Math.max(0, Math.round(value * 1000) / 1000));

export function FocalPointPicker({ src, x, y, onChange, disabled = false }: Props) {
    const pick = (event: MouseEvent<HTMLDivElement>) => {
        if (disabled) return;
        const box = event.currentTarget.getBoundingClientRect();
        onChange(
            clamp((event.clientX - box.left) / box.width),
            clamp((event.clientY - box.top) / box.height),
        );
    };

    const nudge = (event: KeyboardEvent<HTMLDivElement>) => {
        const moves: Record<string, [number, number]> = {
            ArrowLeft: [-STEP, 0],
            ArrowRight: [STEP, 0],
            ArrowUp: [0, -STEP],
            ArrowDown: [0, STEP],
        };
        const move = moves[event.key];
        if (!move || disabled) return;
        event.preventDefault();
        onChange(clamp(x + move[0]), clamp(y + move[1]));
    };

    return (
        <div
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-label="Punkt ostrości"
            aria-valuetext={`${Math.round(x * 100)}% od lewej, ${Math.round(y * 100)}% od góry`}
            aria-valuenow={Math.round(x * 100)}
            onClick={pick}
            onKeyDown={nudge}
            className="relative inline-block cursor-crosshair rounded border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <img src={src} alt="" className="block max-h-72 w-auto" draggable={false} />
            <span
                aria-hidden
                className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary/70 shadow"
                style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
            />
        </div>
    );
}
