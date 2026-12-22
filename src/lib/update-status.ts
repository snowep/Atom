export type UpdateChange = {
  category: string;
  title: string;
  description: string;
};

export type UpdateStatus = {
  available: boolean;
  currentVersion: string;
  targetVersion: string;
  targetCommit: string;
  changelog: UpdateChange[];
  checkedAt: string;
  applying: boolean;
  appliedVersion?: string;
  error?: string;
  blockedReason?: string;
};

export function createEmptyUpdateStatus(): UpdateStatus {
  return {
    available: false,
    currentVersion: "unknown",
    targetVersion: "unknown",
    targetCommit: "",
    changelog: [],
    checkedAt: "",
    applying: false,
  };
}
