"use client";

import { motion } from "framer-motion";
import lantern from "@/assets/images/festiveTheme/lantern.png";
import candy from "@/assets/images/festiveTheme/candy-cane.png";
import bell from "@/assets/images/festiveTheme/christmas-bell.png";
import hat from "@/assets/images/festiveTheme/santa-hat.png";

const THEMES = {
  diwali: {
    items: [lantern],
    stringColor: "bg-amber-400/50",
    alt: "Diwali Lantern",
  },
  christmas: {
    items: [candy, bell, hat],
    stringColor: "bg-red-400/50", // Or "bg-slate-300/60" for silver tinsel
    alt: "Christmas Ornament",
  },
};

const hangingCount = Array.from({ length: 6 });

export default function FestiveHangingOrnaments({ theme = "christmas" }) {
  const activeTheme = THEMES[theme] || THEMES.christmas;

  return (
    <div className="fixed inset-x-0 top-8 h-48 pointer-events-none overflow-hidden z-50 flex justify-around">
      {hangingCount.map((_, index) => {
        const duration = 3 + (index % 3) * 1.5;
        const stringHeight = 40 + ((index * 15) % 40);

        // Pick 1 ornament per string in rotation (candy -> bell -> hat -> candy...)
        const currentAsset =
          activeTheme.items[index % activeTheme.items.length];
        const imgSrc =
          typeof currentAsset === "string" ? currentAsset : currentAsset.src;

        return (
          <div key={index} className="flex flex-col items-center">
            {/* Hanging string/wire */}
            <div
              className={`w-[1px] ${activeTheme.stringColor}`}
              style={{ height: `${stringHeight}px` }}
            />

            {/* Swinging ornament container */}
            <motion.div
              style={{ transformOrigin: "top center" }}
              animate={{
                rotate: [-8, 8, -8],
              }}
              transition={{
                duration,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 drop-shadow-md">
                <img
                  src={imgSrc}
                  alt={activeTheme.alt}
                  className="w-full h-full object-contain"
                />
              </div>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}
