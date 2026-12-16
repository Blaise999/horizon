"use client";

import { MotionConfig } from "framer-motion";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig transition={{ duration: 0.6, ease: "easeOut" }} reducedMotion="user">
      {children}
    </MotionConfig>
  );
}
