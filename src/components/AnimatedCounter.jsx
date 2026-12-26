import { animate, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

function AnimatedCounter({ value, suffix = "" }) {
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const previousRef = useRef(value);

  useEffect(() => {
    if (shouldReduceMotion) {
      previousRef.current = value;
      return;
    }

    const from = previousRef.current;
    previousRef.current = value;

    const controls = animate(from, value, {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayValue(Math.round(latest));
      },
    });

    return () => controls.stop();
  }, [value, shouldReduceMotion]);

  const rendered = shouldReduceMotion ? value : displayValue;

  return (
    <>
      {rendered}
      {suffix}
    </>
  );
}

export default AnimatedCounter;
