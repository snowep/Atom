import CharacterImageSlot from "@/components/CharacterImageSlot";
import type { Save } from "@/jianghu/engine";

export default function CharacterPortrait({ save, size = 190 }: { save: Save; size?: number }) {
  return <CharacterImageSlot parts={save.appearance.parts} size={size} label={`Jianghu half-body portrait of ${save.name}`} characterName={save.name} view="half" />;
}
