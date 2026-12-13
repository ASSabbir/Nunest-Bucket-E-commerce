"use client";
import "swiper/css";
import "swiper/css/navigation";
import { A11y, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Product } from "@/types";
import { ProductCard } from "./ProductCard";

/** Swipeable product row (arrows on desktop, finger-swipe on phones). Loaded lazily by ProductRail. */
export default function ProductSlider({ products }: { products: Product[] }) {
  return (
    <Swiper
      modules={[Navigation, A11y]} navigation slidesPerView={2.15} spaceBetween={12}
      breakpoints={{ 640: { slidesPerView: 3, spaceBetween: 16 }, 1024: { slidesPerView: 4, spaceBetween: 20 } }}
      className="product-slider !overflow-visible sm:!overflow-hidden"
    >
      {products.map((p, i) => (
        <SwiperSlide key={p.id}><ProductCard product={p} priority={i < 2} /></SwiperSlide>
      ))}
    </Swiper>
  );
}
