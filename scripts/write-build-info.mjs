import { readFileSync, writeFileSync } from "node:fs";

const atomVersion = JSON.parse(
  readFileSync(new URL("../atom-version.json", import.meta.url), "utf8"),
);

const output = {
  version: "v" + (process.env.ATOM_APP_VERSION ?? atomVersion.version),
  branch: process.env.ATOM_BUILD_BRANCH ?? process.env.GITHUB_REF_NAME ?? "local",
  commit: process.env.ATOM_BUILD_COMMIT ?? process.env.GITHUB_SHA ?? "development",
  builtAt: new Date().toISOString(),
};

writeFileSync(
  new URL("../build-info.json", import.meta.url),
  JSON.stringify(output, null, 2) + "\n",
  "utf8",
);

process.stdout.write(
  "Wrote Atom build metadata for " + output.version + " (" + output.branch + ").\n",
);
