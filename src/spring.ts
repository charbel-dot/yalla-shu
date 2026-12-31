export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where a flick would come to rest (Apple's exponential-decay projection). */
export const project = (velocity: number, rate = 0.99) => ((velocity / 1000) * rate) / (1 - rate);

/** One spring value: retargets from its live position and velocity, so it can be grabbed mid-flight. */
export class Spring {
  x: number;
  v = 0;
  private frame = 0;
  constructor(x: number, private onChange: (x: number) => void) {
    this.x = x;
  }
  set(x: number) {
    this.stop();
    this.x = x;
    this.onChange(x);
  }
  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
  to(target: number, { velocity = this.v, damping = 1, response = 0.35 } = {}, done?: () => void) {
    this.stop();
    this.v = velocity;
    const k = (2 * Math.PI / response) ** 2;
    const c = (4 * Math.PI * damping) / response;
    let last = performance.now();
    const tick = (now: number) => {
      let dt = Math.min((now - last) / 1000, 0.064);
      last = now;
      for (; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        this.v += (k * (target - this.x) - c * this.v) * h;
        this.x += this.v * h;
      }
      if (Math.abs(target - this.x) < 0.4 && Math.abs(this.v) < 8) {
        this.v = 0;
        this.x = target;
        this.onChange(target);
        done?.();
        return;
      }
      this.onChange(this.x);
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
}
