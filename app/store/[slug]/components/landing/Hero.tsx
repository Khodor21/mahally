"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";

interface HeroBanner {
  id: string;
  image: string;
  title: string | null;
  subtitle: string | null;
  active: boolean;
  order: number;
  mobile_image?: string | null;
}

interface HeroSectionProps {
  banners: HeroBanner[];
  variant?: "carousel" | "overlay";
  lang?: "en" | "ar";
}

export default function HeroSection({
  banners,
  variant = "carousel",
  lang = "ar",
}: HeroSectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    if (!isAutoPlaying || banners.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isAutoPlaying, banners.length]);

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % banners.length);
    setIsAutoPlaying(false);
  };

  const goToPrev = () => {
    setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length);
    setIsAutoPlaying(false);
  };

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setIsAutoPlaying(false);
  };

  // If API returned banners, use carousel (multi-banner mode)
  if (banners.length > 0) {
    const currentBanner = banners[currentIndex];
    if (variant === "overlay") {
      return (
        <section
          dir={dir}
          className="relative w-full h-[80svh] md:h-[75svh] rounded-none overflow-hidden group bg-black"
        >
          {banners.map((banner, index) => {
            const isActive = index === currentIndex;

            return (
              <div
                key={banner.id}
                aria-hidden={!isActive}
                className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
                  isActive
                    ? "opacity-100 scale-100 z-10 pointer-events-auto"
                    : "opacity-0 scale-105 z-0 pointer-events-none"
                }`}
              >
                {/* Mobile Image */}
                <div className="block md:hidden absolute inset-0">
                  <Image
                    src={banner.mobile_image || banner.image}
                    alt={banner.title || `Hero Banner ${index + 1}`}
                    fill
                    className="object-cover object-center"
                    priority={index === 0}
                  />
                </div>
                {/* Desktop Image */}
                <div className="hidden md:block absolute inset-0">
                  <Image
                    src={banner.image}
                    alt={banner.title || `Hero Banner ${index + 1}`}
                    fill
                    className="object-cover object-center"
                    priority={index === 0}
                  />
                </div>
                <div className="absolute inset-0 bg-black/40" />
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center z-10">
                  <div
                    className={`max-w-[320px] md:max-w-lg mx-auto flex flex-col items-center gap-[2px] transition-all duration-700 delay-150 ${
                      isActive
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-3"
                    }`}
                  >
                    {banner.title && (
                      <h1 className="text-white text-base md:text-xl font-bold leading-snug">
                        {banner.title}
                      </h1>
                    )}
                    {banner.subtitle && (
                      <p className="text-white/80 text-lg md:text-2xl">
                        {banner.subtitle}
                      </p>
                    )}
                    <a
                      href="/products"
                      className="mt-4 px-3.5 py-2 bg-white text-[rgb(var(--color-brand-primary))] text-sm font-medium rounded hover:bg-white/90 transition"
                    >
                      {lang === "ar" ? "كل المنتجات" : "All Products"}
                    </a>
                  </div>
                </div>
              </div>
            );
          })}

          {banners.length > 1 && (
            <>
              <button
                onClick={goToPrev}
                className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/80 backdrop-blur-sm items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-white hover:scale-105 active:scale-95 z-20 shadow-sm"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-6 h-6 text-gray-800" />
              </button>

              <button
                onClick={goToNext}
                className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/80 backdrop-blur-sm items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-white hover:scale-105 active:scale-95 z-20 shadow-sm"
                aria-label="Next slide"
              >
                <ChevronRight className="w-6 h-6 text-gray-800" />
              </button>

              <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1 z-20">
                {banners.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => goToSlide(index)}
                    className="p-2 cursor-pointer group/dot"
                    aria-label={`Go to slide ${index + 1}`}
                  >
                    <div
                      className={`h-1.5 md:h-2 rounded-full transition-all duration-300 ${
                        index === currentIndex
                          ? "w-6 md:w-8 bg-white shadow-sm"
                          : "w-1.5 md:w-2 bg-white/50 group-hover/dot:bg-white/80"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      );
    }
    // Single banner from API
    if (banners.length === 1) {
      return (
        <section
          dir={dir}
          className="relative w-full aspect-[2.2/1] md:aspect-[3/1] rounded-none md:rounded-xs overflow-hidden bg-gray-50"
        >
          <Image
            src={currentBanner.image}
            alt="Hero Banner"
            fill
            className="object-cover object-center"
            priority
          />
        </section>
      );
    }

    // Multiple banners - Slider
    return (
      <section
        dir={dir}
        className="relative w-full aspect-[2.2/1] md:aspect-[3/1] rounded-none md:rounded-xs overflow-hidden group bg-gray-50"
      >
        {/* Slides */}
        <div className="relative w-full h-full">
          {banners.map((banner, index) => {
            const isActive = index === currentIndex;

            return (
              <div
                key={banner.id}
                className={`absolute inset-0 transition-all duration-700 ease-in-out ${
                  isActive
                    ? "opacity-100 translate-x-0 z-10"
                    : "opacity-0 translate-x-full z-0"
                }`}
              >
                <Image
                  src={banner.image}
                  alt={`Hero Banner ${index + 1}`}
                  fill
                  className="object-cover object-center"
                  priority={index === 0}
                />
              </div>
            );
          })}
        </div>

        {/* Prev Button - Hidden on mobile, hover on desktop */}
        <button
          onClick={goToPrev}
          className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/80 backdrop-blur-sm items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-white hover:scale-105 active:scale-95 z-20 shadow-sm"
          aria-label="Previous slide"
        >
          <ChevronLeft className="w-6 h-6 text-gray-800" />
        </button>

        {/* Next Button - Hidden on mobile, hover on desktop */}
        <button
          onClick={goToNext}
          className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/80 backdrop-blur-sm items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-white hover:scale-105 active:scale-95 z-20 shadow-sm"
          aria-label="Next slide"
        >
          <ChevronRight className="w-6 h-6 text-gray-800" />
        </button>

        {/* Dots - Enhanced touch targets for mobile */}
        <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1 z-20">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className="p-2 cursor-pointer group/dot"
              aria-label={`Go to slide ${index + 1}`}
            >
              <div
                className={`h-1.5 md:h-2 rounded-full transition-all duration-300 ${
                  index === currentIndex
                    ? "w-6 md:w-8 bg-white shadow-sm"
                    : "w-1.5 md:w-2 bg-white/50 group-hover/dot:bg-white/80"
                }`}
              />
            </button>
          ))}
        </div>
      </section>
    );
  }

  return null;
}
