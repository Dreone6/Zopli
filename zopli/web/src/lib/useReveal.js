import { useCallback, useEffect, useState } from "react";

function shouldSkipAnimation() {
  if (typeof window === "undefined") return true;
  if (typeof IntersectionObserver === "undefined") return true;
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

/**
 * Smooth scroll-reveal observer for crisp Partake / Pure Cycles-style section entrances.
 */
export function useReveal(threshold = 0.08) {
  // Callback ref: the observed element often mounts later (for example after the
  // drop is unwrapped), so the observer must attach whenever the node appears.
  const [node, setNode] = useState(null);
  const ref = useCallback((el) => setNode(el), []);
  const [visible, setVisible] = useState(shouldSkipAnimation);

  useEffect(() => {
    if (visible || !node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin: "0px 0px -32px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, threshold, visible]);

  return { ref, node, visible };
}

/**
 * Subtle pointer parallax tilt for hero visual stage and unwrap parcel.
 */
export function useParallaxTilt(maxDeg = 3.5) {
  const [style, setStyle] = useState({});

  function onMouseMove(e) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setStyle({
      transform: `perspective(1000px) rotateX(${(-y * maxDeg).toFixed(2)}deg) rotateY(${(x * maxDeg).toFixed(2)}deg) scale(1.01)`,
    });
  }

  function onMouseLeave() {
    setStyle({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)",
    });
  }

  return { style, onMouseMove, onMouseLeave };
}
