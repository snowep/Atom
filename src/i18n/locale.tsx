"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

export type AtomLocale = "en" | "zh-CN";
const messages = {
  en: {
    "English": "English", "简体中文": "简体中文",
    "Local Wuxia / Murim simulation": "Local Wuxia / Murim simulation",
    "A persistent world that continues to change while you are away.": "A persistent world that continues to change while you are away.",
    "Living world": "Living world",
    "NPCs act on schedules, pursue goals, travel, gather resources, work, train and form relationships. World state is saved locally.": "NPCs act on schedules, pursue goals, travel, gather resources, work, train and form relationships. World state is saved locally.",
    "Enter the living world": "Enter the living world",
    "Character and rules": "Character and rules",
    "Create and persist a character, review equipment, and exercise the deterministic SRD-derived rules engine. The interface uses React with vanilla MUI v9 components.": "Create and persist a character, review equipment, and exercise the deterministic SRD-derived rules engine. The interface uses React with vanilla MUI v9 components.",
    "Open character workspace": "Open character workspace",
    "Gameplay results are calculated and saved by the local game engine. Narrative presentation cannot change authoritative state.": "Gameplay results are calculated and saved by the local game engine. Narrative presentation cannot change authoritative state.",
    "Save management": "Save management", "Update notifications": "Update notifications",
    "Atom checks GitHub main and reports newer commits. Update installation requires your action.": "Atom checks GitHub main and reports newer commits. Update installation requires your action.",
    "Export a complete SQLite save or replace the current save from a previously exported Atom file. Import validates the database and creates a rollback backup first.": "Export a complete SQLite save or replace the current save from a previously exported Atom file. Import validates the database and creates a rollback backup first.",
    "Export save": "Export save", "Import save": "Import save",
    "Save export failed.": "Save export failed.", "Save import failed.": "Save import failed.",
    "Save exported. Keep the file somewhere separate from the Atom data folder.": "Save exported. Keep the file somewhere separate from the Atom data folder.",
    "Importing replaces the current Atom save. A safety backup will be created first. Continue?": "Importing replaces the current Atom save. A safety backup will be created first. Continue?",
    "Save imported. Reload the application to refresh the current screen.": "Save imported. Reload the application to refresh the current screen.",
    "The Atom save could not be exported.": "The Atom save could not be exported.",
    "The Atom save could not be imported.": "The Atom save could not be imported.",
    "The Atom save could not be imported. The previous save was preserved.": "The Atom save could not be imported. The previous save was preserved.",
    "Live updates": "Live updates", "Connecting…": "Connecting…", "Reconnecting…": "Reconnecting…",
    "Simulating…": "Simulating…", "Advance 6 world hours": "Advance 6 world hours",
    "Last simulated": "Last simulated", "Live updates are reconnecting. The last loaded world state remains visible.": "Live updates are reconnecting. The last loaded world state remains visible.",
    "Locations and resources": "Locations and resources", "People living in the world": "People living in the world",
    "Factions and sects": "Factions and sects", "NPC relationships": "NPC relationships",
    "Local market": "Local market", "Recent world events": "Recent world events",
    "No tracked resource nodes.": "No tracked resource nodes.", "No world events recorded yet.": "No world events recorded yet.",
    "Relationships form through shared social activity.": "Relationships form through shared social activity.",
    "Equipment and inventory": "Equipment and inventory", "Inventory is empty.": "Inventory is empty.",
    "Loading inventory…": "Loading inventory…", "Add item": "Add item",
    "Quantity": "Quantity", "Equipment item": "Equipment item",
    "Loading saved characters…": "Loading saved characters…",
    "Atom advances up to 72 elapsed hours after restart; excess offline time is skipped to keep catch-up bounded. This view refreshes when the saved world changes.": "Atom advances up to 72 elapsed hours after restart; excess offline time is skipped to keep catch-up bounded. This view refreshes when the saved world changes.",
    "locations": "locations",
    "autonomous NPCs": "autonomous NPCs",
    "factions": "factions",
    "relationships": "relationships",
    "Offline cap": "Offline cap",
    "Location:": "Location:",
    "Goal:": "Goal:",
    "Fatigue": "Fatigue",
    "Hunger": "Hunger",
    "Qi": "Qi",
    "Profession": "Profession",
    "Martial": "Martial",
    "Memories": "Memories",
    "Influence": "Influence",
    "Treasury": "Treasury",
    "Stock": "Stock",
    "coins": "coins",
    "AC": "AC",
    "kg carried": "kg carried",
    "coins total": "coins total",
    "kg": "kg",
    "each": "each",
    "Equipped": "Equipped",
    "Equip": "Equip",
    "Unequip": "Unequip",
    "Remove": "Remove",
    "Quantity must be an integer between 1 and 9,999.": "Quantity must be an integer between 1 and 9,999.",
    "Inventory could not be loaded.": "Inventory could not be loaded.",
    "Inventory could not be updated.": "Inventory could not be updated.",
    "World live": "World live",
    "Character": "Character",
    "M3 · First playable": "M3 · First playable",
    "Day": "Day",
    "copper": "copper",
    "people nearby": "people nearby",
    "active quests": "active quests",
    "Live world updates are reconnecting. Your last loaded state remains available.": "Live world updates are reconnecting. Your last loaded state remains available.",
    "Saving your action and refreshing the world state…": "Saving your action and refreshing the world state…",
    "Travel": "Travel",
    "Travel · 2 hours": "Travel · 2 hours",
    "No connected routes.": "No connected routes.",
    "People nearby": "People nearby",
    "Affinity": "Affinity",
    "Trust": "Trust",
    "No one is nearby. Try another location.": "No one is nearby. Try another location.",
    "Gathering": "Gathering",
    "Available:": "Available:",
    "Gather 1 · 1 hour": "Gather 1 · 1 hour",
    "No gatherable resource nodes here.": "No gatherable resource nodes here.",
    "Quests": "Quests",
    "Definition v": "Definition v",
    "Objective:": "Objective:",
    "Progress:": "Progress:",
    "Reward:": "Reward:",
    "Failed:": "Failed:",
    "deadline expired": "deadline expired",
    "No quests accepted. Speak with Li Xue in Kaifeng to find work.": "No quests accepted. Speak with Li Xue in Kaifeng to find work.",
    "Inventory": "Inventory",
    "Your inventory is empty.": "Your inventory is empty.",
    "The action could not be completed.": "The action could not be completed.",
    "Character world state could not be loaded.": "Character world state could not be loaded.",
    "Say something": "Say something",
    "Write to this character…": "Write to this character…",
    "What work do you have?": "What work do you have?",
    "Tell me about yourself": "Tell me about yourself",
    "Who are you?": "Who are you?",
    "What is happening nearby?": "What is happening nearby?",
    "Send": "Send",
  },
  "zh-CN": {
    "English": "English", "简体中文": "简体中文",
    "Local Wuxia / Murim simulation": "本地武侠 / 武林模拟",
    "A persistent world that continues to change while you are away.": "即使你离开，世界也会持续演变。",
    "Living world": "动态世界",
    "NPCs act on schedules, pursue goals, travel, gather resources, work, train and form relationships. World state is saved locally.": "NPC 会按照日程行动、追求目标、旅行、采集资源、工作、修炼并建立关系。世界状态保存在本地。",
    "Enter the living world": "进入动态世界",
    "Character and rules": "角色与规则",
    "Create and persist a character, review equipment, and exercise the deterministic SRD-derived rules engine. The interface uses React with vanilla MUI v9 components.": "创建并保存角色、查看装备，并使用确定性的 SRD 规则引擎。界面基于 React 与 MUI v9。",
    "Open character workspace": "打开角色工作区",
    "Gameplay results are calculated and saved by the local game engine. Narrative presentation cannot change authoritative state.": "游戏结果由本地引擎计算并保存。叙事展示不会改变权威游戏状态。",
    "Save management": "存档管理", "Update notifications": "更新通知",
    "Atom checks GitHub main and reports newer commits. Update installation requires your action.": "Atom 会检查 GitHub 的 main 分支并提示新版本。安装更新需要你确认。",
    "Export a complete SQLite save or replace the current save from a previously exported Atom file. Import validates the database and creates a rollback backup first.": "导出完整 SQLite 存档，或使用之前导出的 Atom 文件替换当前存档。导入前会验证数据库并创建回滚备份。",
    "Export save": "导出存档", "Import save": "导入存档",
    "Save export failed.": "存档导出失败。", "Save import failed.": "存档导入失败。",
    "Save exported. Keep the file somewhere separate from the Atom data folder.": "存档已导出。请将文件保存在 Atom 数据目录之外。",
    "Importing replaces the current Atom save. A safety backup will be created first. Continue?": "导入将替换当前 Atom 存档，并先创建安全备份。是否继续？",
    "Save imported. Reload the application to refresh the current screen.": "存档已导入。请重新加载应用以刷新当前界面。",
    "The Atom save could not be exported.": "无法导出 Atom 存档。",
    "The Atom save could not be imported.": "无法导入 Atom 存档。",
    "The Atom save could not be imported. The previous save was preserved.": "无法导入 Atom 存档。原有存档已保留。",
    "Live updates": "实时更新", "Connecting…": "正在连接…", "Reconnecting…": "正在重新连接…",
    "Simulating…": "模拟中…", "Advance 6 world hours": "推进 6 个世界小时",
    "Last simulated": "上次模拟时间", "Live updates are reconnecting. The last loaded world state remains visible.": "实时更新正在重新连接。仍会显示最近一次加载的世界状态。",
    "Locations and resources": "地点与资源", "People living in the world": "世界中的人物",
    "Factions and sects": "势力与门派", "NPC relationships": "NPC 关系",
    "Local market": "本地市场", "Recent world events": "近期世界事件",
    "No tracked resource nodes.": "没有可追踪的资源点。", "No world events recorded yet.": "暂时没有世界事件记录。",
    "Relationships form through shared social activity.": "关系会在共同的社交活动中逐渐形成。",
    "Equipment and inventory": "装备与背包", "Inventory is empty.": "背包为空。",
    "Loading inventory…": "正在加载背包…", "Add item": "添加物品",
    "Quantity": "数量", "Equipment item": "装备物品",
    "Loading saved characters…": "正在加载已保存的角色…",
    "Atom advances up to 72 elapsed hours after restart; excess offline time is skipped to keep catch-up bounded. This view refreshes when the saved world changes.": "Atom 重启后最多推进 72 小时的离线时间；超出部分会跳过，以限制追赶计算量。世界状态保存后，此界面会自动刷新。",
    "locations": "个地点",
    "autonomous NPCs": "名自主 NPC",
    "factions": "个势力",
    "relationships": "条关系",
    "Offline cap": "离线推进上限",
    "Location:": "地点：",
    "Goal:": "目标：",
    "Fatigue": "疲劳",
    "Hunger": "饥饿",
    "Qi": "气",
    "Profession": "职业",
    "Martial": "武学",
    "Memories": "记忆",
    "Influence": "影响力",
    "Treasury": "资金",
    "Stock": "库存",
    "coins": "金币",
    "AC": "护甲等级",
    "kg carried": "千克负重",
    "coins total": "金币总值",
    "kg": "千克",
    "each": "每件",
    "Equipped": "已装备",
    "Equip": "装备",
    "Unequip": "卸下",
    "Remove": "移除",
    "Quantity must be an integer between 1 and 9,999.": "数量必须为 1 到 9,999 之间的整数。",
    "Inventory could not be loaded.": "无法加载背包。",
    "Inventory could not be updated.": "无法更新背包。",
    "World live": "世界实时在线",
    "Character": "角色",
    "M3 · First playable": "M3 · 首个可玩版本",
    "Day": "第",
    "copper": "铜币",
    "people nearby": "位附近人物",
    "active quests": "个进行中的任务",
    "Live world updates are reconnecting. Your last loaded state remains available.": "世界实时更新正在重新连接。最近加载的状态仍然可用。",
    "Saving your action and refreshing the world state…": "正在保存行动并刷新世界状态…",
    "Travel": "旅行",
    "Travel · 2 hours": "旅行 · 2 小时",
    "No connected routes.": "没有可通行的路线。",
    "People nearby": "附近人物",
    "Affinity": "好感",
    "Trust": "信任",
    "No one is nearby. Try another location.": "附近没有人物。请尝试前往其他地点。",
    "Gathering": "采集",
    "Available:": "可用数量：",
    "Gather 1 · 1 hour": "采集 1 个 · 1 小时",
    "No gatherable resource nodes here.": "这里没有可采集的资源点。",
    "Quests": "任务",
    "Definition v": "任务定义版本 ",
    "Objective:": "目标：",
    "Progress:": "进度：",
    "Reward:": "奖励：",
    "Failed:": "失败：",
    "deadline expired": "期限已过",
    "No quests accepted. Speak with Li Xue in Kaifeng to find work.": "尚未接受任务。前往开封与李雪交谈以寻找工作。",
    "Inventory": "背包",
    "Your inventory is empty.": "背包为空。",
    "The action could not be completed.": "无法完成此操作。",
    "Character world state could not be loaded.": "无法加载角色世界状态。",
    "Say something": "说点什么",
    "Write to this character…": "给这位人物留言…",
    "What work do you have?": "你有什么工作？",
    "Tell me about yourself": "介绍一下你自己",
    "Who are you?": "你是谁？",
    "What is happening nearby?": "附近发生了什么？",
    "Send": "发送",
  }
} as const;

type MessageKey = keyof typeof messages.en;
type LocaleContextValue = {
  locale: AtomLocale;
  setLocale: (locale: AtomLocale) => void;
  t: (key: MessageKey) => string;
};
const LocaleContext = createContext<LocaleContextValue | null>(null);

function subscribeLocale(onChange: () => void) {
  window.addEventListener("atom-locale-change", onChange);
  return () => window.removeEventListener("atom-locale-change", onChange);
}

function getClientLocale(): AtomLocale {
  return window.localStorage.getItem("atom.locale") === "zh-CN" ? "zh-CN" : "en";
}

function getServerLocale(): AtomLocale {
  return "en";
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribeLocale, getClientLocale, getServerLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function setLocale(next: AtomLocale) {
    window.localStorage.setItem("atom.locale", next);
    document.documentElement.lang = next;
    window.dispatchEvent(new Event("atom-locale-change"));
  }

  function t(key: MessageKey): string {
    return messages[locale][key] ?? messages.en[key];
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale must be used within LocaleProvider.");
  return value;
}

export function LocaleText({ messageKey }: { messageKey: MessageKey }) {
  const { t } = useLocale();
  return <>{t(messageKey)}</>;
}
