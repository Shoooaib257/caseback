/** The search for the beat takes a moment, so it happens off the page's thread. */
import { analyse, type Options } from '@/lib/ticks/analyse';
import { trace } from '@/lib/ticks/trace';

export interface Job { id: number; values: Float32Array; rate: number; options: Options }

self.onmessage = ({ data: { id, values, rate, options } }: MessageEvent<Job>) => {
  const result = analyse(values, rate, options);
  const dots = result.ok && !options.quartz ? trace(values, rate, result.bph, result.rate) : [];
  self.postMessage({ id, result, dots });
};
