import { readFileSync, writeFileSync } from "node:fs";

const atomVersion = JSON.parse(
  readFileSync(new URL("../atom-version.json", import.meta.url), "utf8"),
);

const signingCertificateThumbprint = (process.env.ATOM_CODESIGN_CERT_THUMBPRINT ?? "").replace(/\s+/g, "").toUpperCase();
if (signingCertificateThumbprint && !/^[A-F0-9]{40}$/.test(signingCertificateThumbprint)) {
  throw new Error("ATOM_CODESIGN_CERT_THUMBPRINT must be a 40-character SHA-1 certificate thumbprint.");
}

const output = {
  version: "v" + (process.env.ATOM_APP_VERSION ?? atomVersion.version),
  branch: process.env.ATOM_BUILD_BRANCH ?? process.env.GITHUB_REF_NAME ?? "local",
  commit: process.env.ATOM_BUILD_COMMIT ?? process.env.GITHUB_SHA ?? "development",
  builtAt: new Date().toISOString(),
  signingCertificateThumbprint: signingCertificateThumbprint || null,
};

writeFileSync(
  new URL("../build-info.json", import.meta.url),
  JSON.stringify(output, null, 2) + "\n",
  "utf8",
);

process.stdout.write(
  "Wrote Atom build metadata for " + output.version + " (" + output.branch + ").\n",
);
