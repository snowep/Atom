import { runHeadlessNpcSimulation } from "../src/jianghu/npc-simulation";

type CliOptions = {
  episodes: number;
  days: number;
  seed: number;
  format: "jsonl";
  help: boolean;
};

const usage = `Atom headless NPC simulation

Usage:
  pnpm sim:npc -- [options]

Options:
  --episodes <n>   Number of independent seeded episodes (1-100). Default: 1.
  --days <n>       Simulated game days per episode (1-365). Default: 1.
  --seed <n>       First unsigned 32-bit world seed. Default: 739391.
  --format jsonl   Emit decision records and episode summaries as JSON Lines.
  --help           Show this help.

Example:
  pnpm sim:npc -- --episodes 8 --days 30 --seed 1200 > npc-traces.jsonl
`;

function parseInteger(value: string, name: string): number {
  if (!/^(0|[1-9][0-9]*)$/.test(value)) throw new Error(name + " must be a non-negative whole number.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) throw new Error(name + " is outside the safe integer range.");
  return parsed;
}

function parseArgs(args: readonly string[]): CliOptions {
  const options: CliOptions = { episodes: 1, days: 1, seed: 739_391, format: "jsonl", help: false };

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    const [flag, inlineValue] = argument.split("=", 2);
    if (flag === "--help" || flag === "-h") {
      options.help = true;
      continue;
    }
    if (flag === "--episodes" || flag === "--days" || flag === "--seed" || flag === "--format") {
      const value = inlineValue ?? args[++index];
      if (!value || value.startsWith("--")) throw new Error(flag + " requires a value.");
      if (flag === "--episodes") options.episodes = parseInteger(value, "episodes");
      else if (flag === "--days") options.days = parseInteger(value, "days");
      else if (flag === "--seed") options.seed = parseInteger(value, "seed");
      else if (value !== "jsonl") throw new Error("Only --format jsonl is currently supported.");
      continue;
    }
    throw new Error("Unknown option: " + argument);
  }

  return options;
}

function main(args: readonly string[]): void {
  try {
    const options = parseArgs(args);
    if (options.help) {
      process.stdout.write(usage);
      return;
    }

    runHeadlessNpcSimulation({
      episodes: options.episodes,
      gameDays: options.days,
      startingSeed: options.seed,
      onTrace(record) {
        process.stdout.write(JSON.stringify({ type: "decision", ...record }) + "\n");
      },
      onEpisodeComplete(summary) {
        process.stdout.write(JSON.stringify({ type: "episode-summary", ...summary }) + "\n");
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(message + "\n\n" + usage);
    process.exitCode = 1;
  }
}

main(process.argv.slice(2));
