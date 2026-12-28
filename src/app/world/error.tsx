"use client";

import { RouteError } from "@/components/RouteError";

export default function WorldError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteError
      title="The living world could not be opened"
      description="Atom could not load the world view. Your saved world data has not been changed. Retry the page to reconnect."
      reset={reset}
    />
  );
}
