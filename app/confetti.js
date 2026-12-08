"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const Confetti = dynamic(() => import("react-confetti"), { ssr: false });

export default function ConfettiOnLoad() {
  const [size, setSize] = useState(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    function updateSize() {
      setSize({ width: window.innerWidth, height: window.innerHeight });
    }

    updateSize();
    window.addEventListener("resize", updateSize);

    const timeout = window.setTimeout(() => {
      window.removeEventListener("resize", updateSize);
      setSize(null);
    }, 8000);

    return () => {
      window.removeEventListener("resize", updateSize);
      window.clearTimeout(timeout);
    };
  }, []);

  if (size === null) {
    return null;
  }

  return (
    <Confetti
      width={size.width}
      height={size.height}
      numberOfPieces={300}
      recycle={false}
      style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
    />
  );
}
