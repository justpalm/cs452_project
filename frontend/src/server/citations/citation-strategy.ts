// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";

export interface CitationStrategy<Input, Output> {
  build(input: Input): Output;
}

/** Inject source strategies; no source-specific branching or URL guessing here. */
export function createCitationService<Strategies extends Record<string, CitationStrategy<never, unknown>>>(
  strategies: Strategies,
) {
  // Capture registrations so a caller cannot replace a strategy on the input map.
  const registered = { ...strategies };
  return {
    build<Source extends keyof Strategies & string>(
      source: Source,
      input: Parameters<Strategies[Source]["build"]>[0],
    ): ReturnType<Strategies[Source]["build"]> {
      if (!Object.hasOwn(registered, source)) {
        throw new RangeError(`No citation strategy registered for ${source}`);
      }
      // The generic source key ties each input/output to its own strategy.
      return registered[source].build(input as never) as ReturnType<Strategies[Source]["build"]>;
    },
  };
}
