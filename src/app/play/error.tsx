"use client";

import { RouteError } from "@/components/RouteError";

export default function PlayError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteError
      title="Your journey could not be loaded"
      description="Atom could not load this character's world state. Your saved progress has not been changed. Retry to load it again."
      reset={reset}
    />
  );
}
