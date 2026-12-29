"use client";

import { RouteError } from "@/components/RouteError";

export default function CharactersError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteError
      title="The character workspace could not be loaded"
      description="Atom could not load the character workspace. Saved characters remain on disk. Retry to continue."
      reset={reset}
    />
  );
}
