import gsap from 'gsap';

export interface SeamlessLoopResult {
  seamlessLoop: gsap.core.Timeline;
  rawSequence: gsap.core.Timeline;
  cycleDuration: number;
  wrapTime: (value: number) => number;
}

/**
 * Builds a truly seamless, infinitely wrapping GSAP timeline for horizontal card carousels.
 * Uses `gsap.timeline()` + `gsap.fromTo()` + `gsap.utils.wrap()` over overlapping card animations
 * so cards enter smoothly from the right, scale cleanly at center, and exit left with zero seam.
 */
export function buildSeamlessLoop<T extends gsap.TweenTarget>(
  items: T[],
  spacing: number,
  animateFunc: (element: T) => gsap.core.Animation
): SeamlessLoopResult {
  const overlap = Math.ceil(1 / spacing);
  const totalCopies = items.length + overlap * 2;
  const cycleDuration = items.length * spacing;
  const startTime = overlap * spacing + 0.5;

  const rawSequence = gsap.timeline({ paused: true });

  for (let i = 0; i < totalCopies; i++) {
    const index = i % items.length;
    const time = i * spacing;
    rawSequence.add(animateFunc(items[index]), time);
  }

  rawSequence.time(startTime);

  const seamlessLoop = gsap.timeline({
    paused: true,
    repeat: -1,
    onRepeat() {
      // Prevent rare GSAP edge-case frame drift when scrubbing backwards across repeat boundary
      if (this._time === this._dur) {
        this._tTime += this._dur - 0.01;
      }
    },
  });

  for (let i = 0; i <= items.length; i++) {
    seamlessLoop.add(`card-${i}`, i * spacing);
  }

  seamlessLoop.fromTo(
    rawSequence,
    { time: startTime },
    {
      time: startTime + cycleDuration,
      duration: cycleDuration,
      ease: 'none',
      immediateRender: false,
    }
  );

  return {
    seamlessLoop,
    rawSequence,
    cycleDuration,
    wrapTime: gsap.utils.wrap(0, cycleDuration),
  };
}
