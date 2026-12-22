import { npcNarrativeRegistry } from "./narrative-registry";

const ACTION_VERBS = "listen|listens|listened|nod|nods|nodded|smile|smiles|smiled|consider|considers|considered|pause|pauses|paused|look|looks|looked|turn|turns|turned|shrug|shrugs|shrugged|frown|frowns|frowned|lean|leans|leaned|laugh|laughs|laughed|sigh|sighs|sighed";

/**
 * The AI provider may polish dialogue, but Atom's authored response remains
 * authoritative. Reject rewrites that add pronoun-led action narration or
 * remove any named NPC fact that the deterministic reply explicitly included.
 */
export function isFaithfulNpcDialogueRewrite(dialogue: string, canonicalReply: string): boolean {
  const rewritten = dialogue.trim();
  const canonical = canonicalReply.trim();
  if (!rewritten || !canonical || rewritten.length > 1000) return false;

  const narrationBeforeSpeech = rewritten.split(/[“"']/u, 1)[0];
  const pronounLedAction = new RegExp(`\\b(?:I|he|she|they)\\s+(?:${ACTION_VERBS})\\b`, "i");
  if (pronounLedAction.test(narrationBeforeSpeech)) return false;

  const requiredNames = Object.values(npcNarrativeRegistry)
    .map((profile) => profile.canonicalName)
    .filter((name) => canonical.toLocaleLowerCase().includes(name.toLocaleLowerCase()));
  return requiredNames.every((name) => rewritten.toLocaleLowerCase().includes(name.toLocaleLowerCase()));
}
