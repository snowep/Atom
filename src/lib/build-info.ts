import rawBuildInfo from "../../build-info.json";

export type BuildInfo = {
  version: string;
  branch: string;
  commit: string;
  builtAt: string | null;
  signingCertificateThumbprint?: string | null;
};

export const buildInfo: BuildInfo = {
  version: rawBuildInfo.version,
  branch: rawBuildInfo.branch,
  commit: rawBuildInfo.commit,
  builtAt: rawBuildInfo.builtAt,
  signingCertificateThumbprint: rawBuildInfo.signingCertificateThumbprint ?? null,
};
