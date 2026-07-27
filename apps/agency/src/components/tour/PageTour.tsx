import type { AppRoutePath } from "@centralee/config";
import { useEffect, useMemo, useState, useRef, useLayoutEffect } from "react";
import { useReducedMotion } from "motion/react";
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
  const reduceMotion = useReducedMotion();
  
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

    const currentTarget = steps[stepIndex].target;
    let element: HTMLElement | null = null;
    let frame = 0;
    let settleTimer = 0;
    let missingTimer = 0;
    let resizeObserver: ResizeObserver | null = null;
    const mutationObserver = new MutationObserver(() => attachTarget());

    const measure = () => {
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const nextRect = { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
      setTargetRect((previous) =>
        previous &&
        previous.top === nextRect.top &&
        previous.left === nextRect.left &&
        previous.width === nextRect.width &&
        previous.height === nextRect.height
          ? previous
          : nextRect,
      );
    };
    const requestMeasure = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    };

    function attachTarget() {
      if (element) return;
      const candidate = document.querySelector(currentTarget) as HTMLElement | null;
      if (!candidate) return;
      element = candidate;
      mutationObserver.disconnect();
      window.clearTimeout(missingTimer);
      element.scrollIntoView({ block: "center", inline: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
      requestMeasure();
      settleTimer = window.setTimeout(requestMeasure, reduceMotion ? 0 : 160);
      resizeObserver = new ResizeObserver(requestMeasure);
      resizeObserver.observe(element);
      window.addEventListener("resize", requestMeasure);
      window.addEventListener("scroll", requestMeasure, true);
    }

    const cancelLateTour = () => {
      if (!element) setIsOpen(false);
    };

    setTargetRect(null);
    attachTarget();
    if (!element) {
      mutationObserver.observe(document.body, { childList: true, subtree: true });
      missingTimer = window.setTimeout(() => setIsOpen(false), 900);
      document.addEventListener("pointerdown", cancelLateTour, { once: true });
      document.addEventListener("keydown", cancelLateTour, { once: true });
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      window.clearTimeout(missingTimer);
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", requestMeasure);
      window.removeEventListener("scroll", requestMeasure, true);
      document.removeEventListener("pointerdown", cancelLateTour);
      document.removeEventListener("keydown", cancelLateTour);
    };
  }, [isOpen, reduceMotion, stepIndex, steps]);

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
      <div
        className="pointer-events-none absolute rounded-[14px] border-2 border-[#D8F06F] shadow-[0_0_0_9999px_rgba(3,23,19,0.68)] transition-all duration-200"
        style={{
          top: targetRect.top - 8,
          left: targetRect.left - 8,
          width: targetRect.width + 16,
          height: targetRect.height + 16
        }}
      />

      <div
        ref={bubbleRef}
        className="pointer-events-auto absolute rounded-[14px] border border-white/10 bg-[#0B3429] p-5 text-[#FFFEF8] shadow-[0_24px_70px_rgba(3,23,19,0.34)]"
        style={{
          top: bubble.top,
          left: bubble.left,
          width: bubble.width
        }}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#D8F06F] text-[#031713]">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#D8F06F]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Guided Tour
                </div>
                <h3 className="mt-2 text-base font-extrabold">{currentStep.title}</h3>
              </div>
              <div className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#D7E8DE]">
                {stepIndex + 1}/{steps.length}
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#D7E8DE]">{currentStep.message}</p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          {steps.map((step, index) => (
            <span
              key={`${route}-${step.target}`}
              className={`h-1.5 rounded-full transition-all ${index === stepIndex ? "w-7 bg-[#D8F06F]" : "w-2 bg-white/25"}`}
            />
          ))}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            className="rounded-lg px-3 py-3 text-sm font-semibold text-[#A8D9BF] transition-colors hover:text-white sm:px-2 sm:py-2"
            onClick={finishTour}
            type="button"
          >
            Skip page tour
          </button>
          <div className="flex gap-2">
            <button
              className="rounded-lg border border-white/15 px-5 py-3 text-sm font-semibold text-[#FFFEF8] transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45 sm:px-4 sm:py-2"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((current) => Math.max(current - 1, 0))}
              type="button"
            >
              Back
            </button>
            <button
              className="rounded-lg bg-[#D8F06F] px-5 py-3 text-sm font-semibold text-[#031713] transition-colors hover:bg-[#E8F89A] sm:px-4 sm:py-2"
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
