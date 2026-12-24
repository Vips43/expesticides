"use client";

import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";

import "swiper/css";
import "swiper/css/effect-fade";

import { images } from "@/data/herosectionData";

function SlideImage({ slide, index, variant }) {
  const src = variant === "mobile" ? slide.sm : slide.lg;
  const isStatic = typeof src !== "string";

  return (
    <Image
      src={src}
      alt={slide.alt ?? `Hero banner ${index + 1}`}
      fill
      priority={index === 0}
      placeholder={isStatic ? "blur" : "empty"}
      className="object-cover"
      sizes={variant === "mobile" ? "100vw" : "(min-width: 1024px) 100vw, 0px"}
    />
  );
}

export default function HeroSection() {
  return (
    <section className="w-full relative bg-black overflow-hidden">
      <Swiper
        modules={[Autoplay, EffectFade]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        speed={900}
        autoplay={{
          delay: 4500,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        loop={images.length > 1}
        className="w-full"
      >
        {images.map((slide, index) => (
          <SwiperSlide key={slide.id ?? index} className="w-full">
            {/* Mobile & Tablet (< 1024px) */}
            <div className="block lg:hidden w-full aspect-video relative">
              <SlideImage slide={slide} index={index} variant="mobile" />
            </div>

            {/* Desktop (>= 1024px) */}
            <div className="hidden lg:block w-full aspect-[12/5] max-h-[85vh] relative">
              <SlideImage slide={slide} index={index} variant="desktop" />
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}