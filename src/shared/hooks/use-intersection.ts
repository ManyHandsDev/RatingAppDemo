/**
 * useIntersection Hook
 *
 * IntersectionObserver hook for infinite scroll and lazy loading.
 * Returns a ref to attach to the sentinel element and a boolean
 * indicating whether the element is currently visible.
 *
 * Usage:
 *   const { ref, isIntersecting } = useIntersection({ threshold: 0.1 });
 *   useEffect(() => { if (isIntersecting) loadMore(); }, [isIntersecting]);
 *   return <div ref={ref} />;
 */

import { useRef, useState, useEffect, type RefObject } from "react";

interface UseIntersectionOptions {
  threshold?: number;
  rootMargin?: string;
  root?: Element | null;
}

interface UseIntersectionReturn {
  ref: RefObject<HTMLDivElement | null>;
  isIntersecting: boolean;
}

export function useIntersection(
  options: UseIntersectionOptions = {}
): UseIntersectionReturn {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isIntersecting, setIsIntersecting] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsIntersecting(entry.isIntersecting),
      {
        threshold: options.threshold ?? 0,
        rootMargin: options.rootMargin ?? "0px",
        root: options.root ?? null,
      }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [options.threshold, options.rootMargin, options.root]);

  return { ref, isIntersecting };
}
