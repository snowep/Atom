let worldStateCacheRevision = 0;

export function getWorldStateCacheRevision(): number {
  return worldStateCacheRevision;
}

export function invalidateWorldStateCache(): void {
  worldStateCacheRevision += 1;
}
