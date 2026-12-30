"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";
import FeatureCard from "./feature-card";

const FEATURES: Array<{ title: string; description: string; icon: string }> = [
  {
    title: "Spot the big stuff",
    description:
      "See which everyday habits make the biggest difference. No guesswork, no spreadsheet required.",
    icon: "⏱️",
  },
  {
    title: "Find swaps that work for you",
    description:
      "Get a clearer picture of where you could cut back, then try small changes that fit your life.",
    icon: "🔎",
  },
  {
    title: "Progress, not perfection",
    description:
      "Log your habits in a few taps and keep an eye on how things change over time. Every little bit helps.",
    icon: "🌱",
  },
];

function getCarouselOffset(carousel: HTMLDivElement, element: HTMLElement) {
  return element.getBoundingClientRect().left - carousel.getBoundingClientRect().left + carousel.scrollLeft;
}

export default function ReasonSection() {
  const carouselRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const carousel = carouselRef.current;
    const middleSet = carousel?.querySelector<HTMLElement>('[data-feature-set="1"]');
    if (carousel && middleSet) {
      carousel.scrollLeft = getCarouselOffset(carousel, middleSet);
    }

    return () => {
      if (scrollTimeoutRef.current !== null) {
        window.clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  function scrollCarousel(direction: -1 | 1) {
    const carousel = carouselRef.current;
    if (!carousel) return;

    carousel.scrollBy({
      left: direction * carousel.clientWidth * 0.9,
      behavior: "smooth",
    });
  }

  function handleCarouselScroll() {
    if (scrollTimeoutRef.current !== null) {
      window.clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = window.setTimeout(() => {
      const carousel = carouselRef.current;
      const firstSet = carousel?.querySelector<HTMLElement>('[data-feature-set="0"]');
      const middleSet = carousel?.querySelector<HTMLElement>('[data-feature-set="1"]');
      if (!carousel || !firstSet || !middleSet) return;

      const firstSetOffset = getCarouselOffset(carousel, firstSet);
      const middleStart = getCarouselOffset(carousel, middleSet);
      const setWidth = middleStart - firstSetOffset;
      if (setWidth <= 0) return;
      let nextScrollLeft = carousel.scrollLeft;

      while (nextScrollLeft < middleStart) {
        nextScrollLeft += setWidth;
      }
      while (nextScrollLeft >= middleStart + setWidth) {
        nextScrollLeft -= setWidth;
      }

      if (nextScrollLeft !== carousel.scrollLeft) {
        carousel.style.scrollBehavior = "auto";
        carousel.scrollLeft = nextScrollLeft;
        carousel.style.scrollBehavior = "";
      }
    }, 120);
  }

  return (
    <section id="features" className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mb-8 max-w-3xl sm:mb-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
          A little perspective goes a long way
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 md:text-4xl">
          So, why get to know your footprint?
        </h2>
        <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg">
          It’s not about being perfect or changing everything overnight. It’s about
          seeing where your impact comes from and finding a few changes that feel doable.
        </p>
      </div>

      <div>
        <div className="mb-2 flex justify-end gap-2 sm:mb-0 sm:gap-3">
          <button
            type="button"
            aria-label="Show previous card"
            onClick={() => scrollCarousel(-1)}
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-800 shadow-sm transition hover:border-emerald-600 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 sm:size-11"
          >
            <ChevronLeft aria-hidden="true" size={22} />
          </button>

          <button
            type="button"
            aria-label="Show next card"
            onClick={() => scrollCarousel(1)}
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-800 shadow-sm transition hover:border-emerald-600 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 sm:size-11"
          >
            <ChevronRight aria-hidden="true" size={22} />
          </button>
        </div>
        <div
          ref={carouselRef}
          aria-label="Why knowing your footprint matters"
          aria-roledescription="carousel"
          className="min-w-0 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={handleCarouselScroll}
          role="region"
          tabIndex={0}
        >
          <div className="flex gap-4 py-5 pr-4 sm:gap-6 sm:py-10 sm:pr-6">
            {[0, 1, 2].flatMap((set) =>
              FEATURES.map((feature, index) => (
                <div
                  key={`${set}-${feature.title}`}
                  data-feature-set={index === 0 ? set : undefined}
                  aria-hidden={set !== 1}
                  className="w-[92%] shrink-0 snap-start md:w-[78%]"
                >
                  <FeatureCard
                    title={feature.title}
                    description={feature.description}
                    icon={feature.icon}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
