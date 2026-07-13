import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./styles.css";

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

document.querySelector("[data-year]").textContent = String(new Date().getFullYear());

const header = document.querySelector("[data-header]");
let headerTicking = false;

const updateHeader = () => {
  header.classList.toggle("scrolled", window.scrollY > 24);
  headerTicking = false;
};

window.addEventListener(
  "scroll",
  () => {
    if (!headerTicking) {
      window.requestAnimationFrame(updateHeader);
      headerTicking = true;
    }
  },
  { passive: true },
);
updateHeader();

const accordionItems = [...document.querySelectorAll(".accordion-item")];

const setAccordionState = (item, open) => {
  const button = item.querySelector("button");
  const content = item.querySelector(".accordion-content");

  item.classList.toggle("open", open);
  button.setAttribute("aria-expanded", String(open));
  content.setAttribute("aria-hidden", String(!open));
  content.style.maxHeight = open ? `${content.scrollHeight}px` : "0px";
};

accordionItems.forEach((item, index) => {
  const button = item.querySelector("button");
  const content = item.querySelector(".accordion-content");
  const contentId = `answer-${index + 1}`;

  content.id = contentId;
  button.setAttribute("aria-controls", contentId);
  setAccordionState(item, item.classList.contains("open"));

  button.addEventListener("click", () => {
    const shouldOpen = !item.classList.contains("open");
    accordionItems.forEach((candidate) => setAccordionState(candidate, candidate === item && shouldOpen));
  });
});

window.addEventListener("resize", () => {
  const openItem = document.querySelector(".accordion-item.open");
  if (openItem) setAccordionState(openItem, true);
});

const founderAvailability = document.querySelector("#founder-remaining");
const availabilityController = new AbortController();
const availabilityTimeout = window.setTimeout(() => availabilityController.abort(), 5000);

fetch("https://apifreelancer.centralee.com/v1/public/billing/founder-availability", {
  signal: availabilityController.signal,
})
  .then((response) => {
    if (!response.ok) throw new Error("Availability request failed");
    return response.json();
  })
  .then(({ remaining, total, available }) => {
    if (!Number.isFinite(remaining) || !Number.isFinite(total)) return;
    founderAvailability.textContent = available === false
      ? "Founder Edition is fully claimed"
      : `${remaining} of ${total} founder seats remain`;
  })
  .catch(() => {
    founderAvailability.textContent = "Limited to the first 50 founder seats";
  })
  .finally(() => window.clearTimeout(availabilityTimeout));

if (finePointer) {
  const cursorGlow = document.querySelector(".cursor-glow");
  const xTo = gsap.quickTo(cursorGlow, "x", { duration: 0.55, ease: "power3.out" });
  const yTo = gsap.quickTo(cursorGlow, "y", { duration: 0.55, ease: "power3.out" });

  window.addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      xTo(clientX - 170);
      yTo(clientY - 170);
    },
    { passive: true },
  );

  document.querySelectorAll(".magnetic").forEach((button) => {
    button.addEventListener("pointermove", ({ clientX, clientY }) => {
      const bounds = button.getBoundingClientRect();
      const x = (clientX - bounds.left - bounds.width / 2) * 0.12;
      const y = (clientY - bounds.top - bounds.height / 2) * 0.16;
      gsap.to(button, { x, y, duration: 0.3, ease: "power2.out", overwrite: true });
    });
    button.addEventListener("pointerleave", () => {
      gsap.to(button, { x: 0, y: 0, duration: 0.55, ease: "elastic.out(1, 0.42)", overwrite: true });
    });
  });
}

const activateChapter = (chapterNumber) => {
  document.querySelectorAll("[data-rail]").forEach((railItem) => {
    railItem.classList.toggle("active", railItem.dataset.rail === chapterNumber);
  });
};

const activateSystemStep = (stepNumber) => {
  document.querySelectorAll("[data-system-step]").forEach((step) => {
    step.classList.toggle("active", step.dataset.systemStep === stepNumber);
  });
  document.querySelectorAll("[data-panel]").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === stepNumber);
  });
  document.querySelectorAll("[data-product-nav]").forEach((navItem) => {
    const active = navItem.dataset.productNav === stepNumber;
    navItem.classList.toggle("active", active);
    navItem.setAttribute("aria-pressed", String(active));
  });
};

document.querySelectorAll("[data-product-nav]").forEach((navItem) => {
  navItem.addEventListener("click", () => activateSystemStep(navItem.dataset.productNav));
});

if (!reducedMotion) {
  const threadPaths = document.querySelectorAll(".thread-line, .thread-shadow");
  threadPaths.forEach((path) => {
    const length = path.getTotalLength();
    gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
  });

  const heroTimeline = gsap.timeline({ defaults: { ease: "power3.out" } });
  heroTimeline
    .from(".site-header", { y: -24, opacity: 0, duration: 0.7 })
    .from(".hero-eyebrow", { y: 18, opacity: 0, duration: 0.6 }, 0.16)
    .from(".hero h1", { y: 70, opacity: 0, duration: 1.05 }, 0.22)
    .from(".hero-lede", { y: 24, opacity: 0, duration: 0.75 }, 0.5)
    .from(".hero-actions", { y: 20, opacity: 0, duration: 0.7 }, 0.62)
    .from(".hero-foot > *", { y: 14, opacity: 0, stagger: 0.08, duration: 0.55 }, 0.72)
    .to(threadPaths, { strokeDashoffset: 0, duration: 2.4, ease: "power2.inOut" }, 0.28);

  gsap.to(".hero-image", {
    yPercent: 10,
    scale: 1.12,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1 },
  });

  gsap.from(".display-statement", {
    y: 80,
    opacity: 0,
    duration: 1.2,
    ease: "power3.out",
    scrollTrigger: { trigger: ".declaration", start: "top 70%", once: true },
  });
  gsap.from(".declaration-note > *", {
    y: 28,
    opacity: 0,
    stagger: 0.12,
    duration: 0.8,
    ease: "power3.out",
    scrollTrigger: { trigger: ".declaration-note", start: "top 83%", once: true },
  });
  gsap.from(".scatter-field span", {
    y: 70,
    opacity: 0,
    stagger: 0.08,
    duration: 0.8,
    ease: "back.out(1.5)",
    scrollTrigger: { trigger: ".scatter-field", start: "top 92%", once: true },
  });

  document.querySelectorAll(".story-heading h2, .system-heading h2, .handoffs-heading h2, .plans-heading h2, .questions-heading h2").forEach((heading) => {
    gsap.from(heading, {
      y: 62,
      opacity: 0,
      duration: 1.05,
      ease: "power3.out",
      scrollTrigger: { trigger: heading, start: "top 84%", once: true },
    });
  });

  document.querySelectorAll("[data-chapter]").forEach((chapter) => {
    const chapterNumber = chapter.dataset.chapter;
    ScrollTrigger.create({
      trigger: chapter,
      start: "top center",
      end: "bottom center",
      onEnter: () => activateChapter(chapterNumber),
      onEnterBack: () => activateChapter(chapterNumber),
    });
    gsap.from(chapter.querySelectorAll(".chapter-meta, .chapter-copy, .artifact, .fragment-cloud, .leak-ledger"), {
      y: 45,
      opacity: 0,
      stagger: 0.12,
      duration: 0.85,
      ease: "power3.out",
      scrollTrigger: { trigger: chapter, start: "top 72%", once: true },
    });
  });

  gsap.to(".rail-progress span", {
    width: "100%",
    ease: "none",
    scrollTrigger: { trigger: ".story-chapters", start: "top center", end: "bottom center", scrub: true },
  });

  document.querySelectorAll(".chapter-image > img, .founder-reason > img, .finale > img").forEach((image) => {
    gsap.fromTo(
      image,
      { scale: 1.08, yPercent: -4 },
      {
        scale: 1.08,
        yPercent: 5,
        ease: "none",
        scrollTrigger: { trigger: image.parentElement, start: "top bottom", end: "bottom top", scrub: 1 },
      },
    );
  });

  const turnPath = document.querySelector(".turn-path");
  const turnPathLength = turnPath.getTotalLength();
  gsap.set(turnPath, { strokeDasharray: turnPathLength, strokeDashoffset: turnPathLength });
  gsap.from(".turn h2", {
    y: 65,
    opacity: 0,
    duration: 1,
    ease: "power3.out",
    scrollTrigger: { trigger: ".turn", start: "top 68%", once: true },
  });
  gsap.to(turnPath, {
    strokeDashoffset: 0,
    ease: "none",
    scrollTrigger: { trigger: ".turn", start: "top 55%", end: "bottom 48%", scrub: 1 },
  });

  document.querySelectorAll("[data-system-step]").forEach((step) => {
    const stepNumber = step.dataset.systemStep;
    ScrollTrigger.create({
      trigger: step,
      start: "top 48%",
      end: "bottom 48%",
      onEnter: () => activateSystemStep(stepNumber),
      onEnterBack: () => activateSystemStep(stepNumber),
    });
  });

  gsap.from(".product-shell", {
    y: 48,
    rotate: 1.2,
    opacity: 0,
    duration: 1,
    ease: "power3.out",
    scrollTrigger: { trigger: ".product-shell", start: "top 82%", once: true },
  });

  gsap.from(".handoff-grid > *", {
    y: 54,
    opacity: 0,
    stagger: 0.13,
    duration: 0.9,
    ease: "power3.out",
    scrollTrigger: { trigger: ".handoff-grid", start: "top 78%", once: true },
  });
  gsap.from(".handoff-flow > *", {
    x: -18,
    opacity: 0,
    stagger: 0.08,
    duration: 0.55,
    ease: "power2.out",
    scrollTrigger: { trigger: ".handoff-flow", start: "top 82%", once: true },
  });

  gsap.from(".founder-reason-inner > *", {
    y: 46,
    opacity: 0,
    stagger: 0.12,
    duration: 0.9,
    ease: "power3.out",
    scrollTrigger: { trigger: ".founder-reason-inner", start: "top 72%", once: true },
  });

  gsap.from(".founder-offer", {
    y: 54,
    opacity: 0,
    duration: 0.95,
    ease: "power3.out",
    scrollTrigger: { trigger: ".pricing-layout", start: "top 78%", once: true },
  });
  gsap.from(".plan-row", {
    y: 38,
    opacity: 0,
    stagger: 0.11,
    duration: 0.75,
    ease: "power3.out",
    scrollTrigger: { trigger: ".plan-stack", start: "top 80%", once: true },
  });

  gsap.from(".finale-inner > *", {
    y: 50,
    opacity: 0,
    stagger: 0.13,
    duration: 0.9,
    ease: "power3.out",
    scrollTrigger: { trigger: ".finale", start: "top 62%", once: true },
  });
}

window.addEventListener("load", () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
