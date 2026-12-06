"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { X, ChevronUp, ChevronDown } from "lucide-react";

export interface RadialMenuItem {
  id: string;
  label: string;
  sublabel?: string;
  icon: LucideIcon;
  iconColorClass: string;
  pillBgClass: string;
  isActive?: boolean;
  onSelect: () => void;
}

interface AdminRadialMenuProps {
  open: boolean;
  onClose: () => void;
  items: RadialMenuItem[];
}

export function AdminRadialMenu({ open, onClose, items }: AdminRadialMenuProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const wheelAccumRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const initialIndex = Math.max(
    0,
    items.findIndex((item) => item.isActive)
  );
  const [focusedIndex, setFocusedIndex] = useState(initialIndex);

  useEffect(() => {
    if (open) {
      const activeIdx = items.findIndex((item) => item.isActive);
      setFocusedIndex(activeIdx >= 0 ? activeIdx : 0);
    }
  }, [open, items]);

  const stepFocus = useCallback(
    (delta: number) => {
      if (items.length === 0) return;
      setFocusedIndex((prev) => (prev + delta + items.length) % items.length);
    },
    [items.length]
  );

  // STRICT SCROLL-LOCK on body & documentElement while menu is open
  useEffect(() => {
    if (!open) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyTouch = document.body.style.touchAction;
    const prevHtmlTouch = document.documentElement.style.touchAction;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.body.style.touchAction = "none";
    document.documentElement.style.touchAction = "none";

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.touchAction = prevBodyTouch;
      document.documentElement.style.touchAction = prevHtmlTouch;
    };
  }, [open]);

  // Non-passive wheel & touchmove listeners to prevent background scroll & rotate wheel
  useEffect(() => {
    if (!open) return;
    const el = overlayRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      wheelAccumRef.current += e.deltaY;
      if (Math.abs(wheelAccumRef.current) >= 28) {
        stepFocus(wheelAccumRef.current > 0 ? 1 : -1);
        wheelAccumRef.current = 0;
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (touchStartYRef.current === null || e.touches.length === 0) return;
      const currentY = e.touches[0].clientY;
      const diff = touchStartYRef.current - currentY;
      if (Math.abs(diff) >= 26) {
        stepFocus(diff > 0 ? 1 : -1);
        touchStartYRef.current = currentY;
      }
    };

    const handleTouchEnd = () => {
      touchStartYRef.current = null;
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    el.addEventListener("touchstart", handleTouchStart, { passive: true });
    el.addEventListener("touchmove", handleTouchMove, { passive: false });
    el.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("wheel", handleWheel);
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
    };
  }, [open, stepFocus]);

  // Keyboard navigation: Escape, ArrowUp, ArrowDown, Enter
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        stepFocus(-1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        stepFocus(1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const active = items[focusedIndex];
        if (active) {
          onClose();
          active.onSelect();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, focusedIndex, items, onClose, stepFocus]);

  if (!open) return null;

  const activeItem = items[focusedIndex] || items[0];

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Navigation Admin"
      className="fixed inset-0 z-[75] bg-zinc-950/55 backdrop-blur-md flex items-center justify-end overflow-hidden touch-none select-none no-print"
      onClick={onClose}
    >
      {/* Close Button Top-Right */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Fermer le menu"
        className="fixed top-5 right-5 z-30 w-11 h-11 rounded-full bg-white/95 dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xl border border-white/40 flex items-center justify-center hover:scale-105 transition"
      >
        <X className="w-5 h-5" strokeWidth={2.2} />
      </button>

      {/* Centered Dark Indicator Pill on the Left of the Arc */}
      {activeItem && (
        <div
          className="fixed right-[112px] sm:right-[132px] top-1/2 -translate-y-1/2 z-20 flex flex-col items-end gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              onClose();
              activeItem.onSelect();
            }}
            className="group flex items-center gap-3 pl-5 pr-4 py-3 rounded-full bg-zinc-950 text-white shadow-2xl border border-white/15 hover:bg-zinc-900 transition"
          >
            <div className="text-right">
              <p className="text-sm font-bold tracking-tight leading-tight">
                {activeItem.label}
              </p>
              {activeItem.sublabel && (
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {activeItem.sublabel}
                </p>
              )}
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-[#D9F94B] shadow-[0_0_10px_#D9F94B]" />
          </button>

          <div className="flex items-center gap-1.5 text-[11px] text-white/80 pr-2">
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Faites défiler ou cliquez</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </div>
        </div>
      )}

      {/* Right-Side Curved Radial Wheel Surface */}
      <div
        className="relative h-[460px] w-[132px] sm:w-[148px] flex items-center justify-end pr-4 sm:pr-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative Curved Arc Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-170px] top-1/2 -translate-y-1/2 w-[310px] h-[440px] rounded-full bg-gradient-to-b from-[#1652F0]/95 via-[#1245D6]/95 to-[#0B2C94]/95 border border-white/25 shadow-[0_20px_60px_rgba(11,44,148,0.55)]"
        />

        {/* Radial Icon Pills */}
        <div className="relative w-full h-full">
          {items.map((item, idx) => {
            const Icon = item.icon;
            // Shortest circular offset relative to focusedIndex
            let offset = idx - focusedIndex;
            const half = items.length / 2;
            if (offset > half) offset -= items.length;
            if (offset < -half) offset += items.length;

            const isCentered = offset === 0;
            const isVisible = Math.abs(offset) <= 2.5;
            if (!isVisible) return null;

            const angleRad = offset * 0.44;
            const radius = 152;
            const yOffset = Math.sin(angleRad) * radius;
            const xCurve = (1 - Math.cos(angleRad)) * 78;
            const scale = isCentered ? 1.18 : Math.max(0.78, 1 - Math.abs(offset) * 0.14);
            const opacity = isCentered ? 1 : Math.max(0.45, 1 - Math.abs(offset) * 0.22);

            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                onClick={() => {
                  onClose();
                  item.onSelect();
                }}
                onMouseEnter={() => setFocusedIndex(idx)}
                style={{
                  transform: `translate3d(${xCurve}px, calc(-50% + ${yOffset}px), 0) scale(${scale})`,
                  opacity,
                }}
                className={`absolute right-3 sm:right-4 top-1/2 w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-200 ease-out shadow-lg ${
                  isCentered
                    ? "bg-white ring-4 ring-[#D9F94B] shadow-[0_12px_30px_rgba(0,0,0,0.35)] z-20"
                    : "bg-white/90 hover:bg-white z-10"
                }`}
              >
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.pillBgClass}`}
                >
                  <Icon className={`w-5 h-5 ${item.iconColorClass}`} strokeWidth={2.1} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
