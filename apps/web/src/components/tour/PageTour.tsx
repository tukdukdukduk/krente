import type { AppRoutePath } from "@centralee/config";
import { useEffect, useMemo, useState, useRef, useLayoutEffect } from "react";
import { MessageSquare, Sparkles } from "lucide-react";
import { pageTourRegistry, type PageTourStep } from "../../lib/pageTourRegistry";
import { hasSeenPageTour, markPageTourSeen } from "../../lib/pageTours";

type Rect = { top: number; left: number; width: number; height: number };

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}



function bubblePosition(rect: Rect, placement: PageTourStep["placement"], actualBubbleHeight: number) {
  const bubbleWidth = Math.min(340, window.innerWidth - 32);
  const gap = 18;
  const preferred = placement ?? "bottom";

  const options = {
    bottom: {
      top: rect.top + rect.height + gap,
      left: rect.left + rect.width / 2 - bubbleWidth / 2
    },
    top: {
      top: rect.top - actualBubbleHeight - gap,
      left: rect.left + rect.width / 2 - bubbleWidth / 2
    },
    left: {
      top: rect.top + rect.height / 2 - actualBubbleHeight / 2,
      left: rect.left - bubbleWidth - gap
    },
    right: {
      top: rect.top + rect.height / 2 - actualBubbleHeight / 2,
      left: rect.left + rect.width + gap
    }
  };

  const selected = options[preferred];

  return {
    width: bubbleWidth,
    top: clamp(selected.top, 16, window.innerHeight - actualBubbleHeight - 16),
    left: clamp(selected.left, 16, window.innerWidth - bubbleWidth - 16)
  };
}

export function PageTour({ route, userId }: { route: AppRoutePath; userId: string }) {
  const steps = pageTourRegistry[route] ?? [];
  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  
  // Track dynamic bubble height to prevent clipping
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [actualBubbleHeight, setActualBubbleHeight] = useState(250); // safe default

  useEffect(() => {
    if (!steps.length) {
      setIsOpen(false);
      return;
    }

    setStepIndex(0);
    setIsOpen(!hasSeenPageTour(userId, route));
  }, [route, steps.length, userId]);

  useEffect(() => {
    if (!isOpen || !steps[stepIndex]) {
      return;
    }

    let frame = 0;
    let hasScrolled = false;

    const update = () => {
      const currentTarget = steps[stepIndex].target;
      const element = document.querySelector(currentTarget) as HTMLElement | null;
      
      if (element) {
        if (!hasScrolled) {
          element.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
          hasScrolled = true;
        }
        
        const rect = element.getBoundingClientRect();
        const nextRect = {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height
        };
        
        setTargetRect((prev) => {
          if (!prev) return nextRect;
          if (
            prev.top === nextRect.top &&
            prev.left === nextRect.left &&
            prev.width === nextRect.width &&
            prev.height === nextRect.height
          ) {
            return prev;
          }
          return nextRect;
        });
      } else {
        setTargetRect(null);
      }

      frame = window.requestAnimationFrame(update);
    };

    frame = window.requestAnimationFrame(update);

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [isOpen, stepIndex, steps]);

  useLayoutEffect(() => {
    if (bubbleRef.current) {
      setActualBubbleHeight(bubbleRef.current.offsetHeight);
    }
  }, [isOpen, stepIndex, steps]);

  const currentStep = steps[stepIndex];
  const bubble = useMemo(
    () => (targetRect && currentStep ? bubblePosition(targetRect, currentStep.placement, actualBubbleHeight) : null),
    [currentStep, targetRect, actualBubbleHeight]
  );

  if (!isOpen || !currentStep || !targetRect || !bubble) {
    return null;
  }

  const isLastStep = stepIndex === steps.length - 1;

  function finishTour() {
    markPageTourSeen(userId, route);
    setIsOpen(false);
  }

  return (
    <div className="fixed inset-0 z-[120]">
      <div className="absolute inset-0 bg-slate-950/50" />
      <div
        className="pointer-events-none absolute rounded-3xl border-2 border-primary/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.55)] transition-all duration-200"
        style={{
          top: targetRect.top - 8,
          left: targetRect.left - 8,
          width: targetRect.width + 16,
          height: targetRect.height + 16
        }}
      />

      <div
        ref={bubbleRef}
        className="pointer-events-auto absolute rounded-[28px] border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
        style={{
          top: bubble.top,
          left: bubble.left,
          width: bubble.width
        }}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  Guided Tour
                </div>
                <h3 className="mt-2 text-base font-extrabold">{currentStep.title}</h3>
              </div>
              <div className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                {stepIndex + 1}/{steps.length}
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{currentStep.message}</p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          {steps.map((step, index) => (
            <span
              key={`${route}-${step.target}`}
              className={`h-2 rounded-full transition-all ${index === stepIndex ? "w-7 bg-primary" : "w-2 bg-slate-300"}`}
            />
          ))}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            className="rounded-xl px-3 sm:px-2 py-3 sm:py-2 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-900"
            onClick={finishTour}
            type="button"
          >
            Skip page tour
          </button>
          <div className="flex gap-2">
            <button
              className="rounded-xl border border-slate-200 px-5 sm:px-4 py-3 sm:py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((current) => Math.max(current - 1, 0))}
              type="button"
            >
              Back
            </button>
            <button
              className="rounded-xl bg-primary px-5 sm:px-4 py-3 sm:py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              onClick={() => (isLastStep ? finishTour() : setStepIndex((current) => Math.min(current + 1, steps.length - 1)))}
              type="button"
            >
              {isLastStep ? "Finish" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
