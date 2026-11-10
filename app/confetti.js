"use client";

import { useEffect, useState } from "react";
import Confetti from "react-confetti";

export default function ConfettiOnLoad() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [active, setActive] = useState(true);

  useEffect(() => {
    function updateSize() {
      setSize({ width: window.innerWidth, height: window.innerHeight });
    }

    updateSize();
    window.addEventListener("resize", updateSize);

    const timeout = window.setTimeout(() => setActive(false), 8000);

    return () => {
      window.removeEventListener("resize", updateSize);
      window.clearTimeout(timeout);
    };
  }, []);

  if (!active || size.width === 0) {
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
