import { z } from 'zod';

/** Where in the official manual a statement comes from. `quote` is copied verbatim. */
export const Cite = z.object({
  page: z.number().int(), quote: z.string(),
  /** Set when the text layer hides a digit of the quote, so that digit was read from the page picture. */
  picture: z.boolean().optional(),
});
export const Fact = z.object({ title: z.string(), text: z.string(), cite: Cite });
/** What the display shows during a step. */
export const Screen = z.object({
  top: z.string(), main: z.string(), small: z.string(),
  marks: z.array(z.string()), blink: z.enum(['none', 'top', 'main', 'small']),
});
export const Press = z.enum(['tap', 'hold', 'turn', 'pull', 'push', 'none']);
export const Step = z.object({
  text: z.string(), button: z.string().nullable(), press: Press,
  times: z.number().int(), screen: Screen.nullable(), cite: Cite,
});
export const Lesson = z.object({
  id: z.string(), title: z.string(),
  group: z.enum(['Time', 'Alarm', 'Stopwatch', 'Timer', 'Display', 'Other']),
  steps: z.array(Step),
  /** The maker's warnings about this procedure, such as hours when the date must not be set. */
  cautions: z.array(z.object({ text: z.string(), cite: Cite })).optional(),
});
export const Button = z.object({
  id: z.string(), label: z.string(), name: z.string(),
  side: z.enum(['left', 'right']), at: z.number(), summary: z.string(),
  uses: z.array(z.object({ when: z.string(), does: z.string(), cite: Cite })),
});
export const Manual = z.object({
  buttons: z.array(Button),
  lessons: z.array(Lesson),
  symbols: z.array(z.object({ symbol: z.string(), meaning: z.string(), cite: Cite })),
  modes: z.array(Fact), special: z.array(Fact), battery: z.array(Fact), water: z.array(Fact),
  troubleshooting: z.array(z.object({ problem: z.string(), steps: z.array(z.object({ text: z.string(), cite: Cite })) })),
});
export const Identity = z.object({
  id: z.string(), brand: z.string(), model: z.string(), module: z.string(),
  alsoCalled: z.array(z.string()), kind: z.string(), intro: z.string(), caveat: z.string(),
  face: z.enum(['digital', 'anadigi', 'analog']), shape: z.enum(['square', 'octagon', 'round']),
  features: z.array(z.string()),
  /** Read from the text alone, so where the buttons sit is unknown and no watch is drawn with them. */
  unplaced: z.boolean().optional(),
  source: z.object({
    title: z.string(), url: z.string().url(), textChecked: z.boolean(),
    /** Set when the maker's PDF was last looked at. */
    link: z.enum(['ok', 'changed', 'dead']).optional(),
  }),
});
export const Watch = Identity.extend(Manual.shape);

/** A fashion watch known to run on another maker's movement. Never added without proof. */
export const ModelLink = z.object({
  brand: z.string(), model: z.string(), maker: z.string(), calibre: z.string(),
  evidence: z.object({ kind: z.enum(['maker', 'photo']), note: z.string().min(10) }),
});

export type Cite = z.infer<typeof Cite>;
export type Fact = z.infer<typeof Fact>;
export type Screen = z.infer<typeof Screen>;
export type Step = z.infer<typeof Step>;
export type Lesson = z.infer<typeof Lesson>;
export type Button = z.infer<typeof Button>;
export type Manual = z.infer<typeof Manual>;
export type Watch = z.infer<typeof Watch>;
