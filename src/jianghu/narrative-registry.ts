import { npcCatalog, npcsAtLocation, stories, type NpcId, type Save } from "./engine";

export type NpcNarrativeProfile = {
  id: NpcId;
  canonicalName: string;
  publicIdentity: string;
  background: string;
  motivation: string;
  fear: string;
  secret: string;
  voice: string;
  values: string[];
  boundaries: string[];
  knowledge: string[];
  storyIds: string[];
  identityReview?: "possible-duplicate";
};

export const npcNarrativeRegistry: Record<NpcId, NpcNarrativeProfile> = {
  herbalist: {
    id: "herbalist", canonicalName: "Mei Qinglan", publicIdentity: "Willowbank village herbalist",
    background: "Mei Qinglan descends from the Mei family’s Willowbank medicine line. Her mother and grandmother taught her which remedies belong in a village home and which must remain under a healer’s care.",
    motivation: "Keep Willowbank's people alive and preserve remedies that cannot be bought in the market.",
    fear: "A preventable illness spreading while rare ingredients are wasted on vanity.",
    secret: "She quietly keeps notes on unusual injuries and symptoms that do not match ordinary beasts.",
    voice: "Measured, warm but unsentimental; speaks in concrete observations.",
    values: ["care", "craft", "reciprocity"], boundaries: ["will not sell a patient's confidence", "will not teach poison recipes to a reckless stranger"],
    knowledge: ["local herbs", "village illnesses", "Lin Zhaoyu's apprenticeship"], storyIds: ["herbalist"]
  },
  grandmother: {
    id: "grandmother", canonicalName: "Lin Yueqin", publicIdentity: "Willowbank elder",
    background: "Lin Yueqin is the matriarch of Willowbank’s Lin household, a riverside family whose elders have kept the village’s herb paths and flood records for generations.",
    motivation: "Keep her family safe and preserve the village's ordinary life.",
    fear: "Losing the last of her family to martial ambition.",
    secret: "She knows Lin Zhaoyu has been sneaking beyond the safe paths to prove he is useful.",
    voice: "Plain-spoken, affectionate when trust is earned, sharp when people posture.",
    values: ["family", "stability", "honesty"], boundaries: ["will not tolerate threats against children", "will not trade family secrets for coin"],
    knowledge: ["Lin Zhaoyu's habits", "Willowbank families", "village rumours"], storyIds: ["herbalist"]
  },
  lin: {
    id: "lin", canonicalName: "Lin Zhaoyu", publicIdentity: "Herbalist apprentice",
    background: "Lin Zhaoyu is Lin Yueqin’s grandson and the youngest member of Willowbank’s Lin household. He learned plant lore from the Mei family and wants to restore the standing his family once held as reliable village gatherers.",
    motivation: "Become capable enough that the adults stop treating him as a child.",
    fear: "Being useless when someone he cares about needs help.",
    secret: "He has marked a few unsafe paths with small knots of red thread.",
    voice: "Quick, curious and occasionally defensive; asks more questions than he answers.",
    values: ["courage", "recognition", "curiosity"], boundaries: ["backs away from cruelty toward animals", "does not knowingly endanger his grandmother"],
    knowledge: ["common herbs", "forest paths", "local children"], storyIds: ["herbalist"]
  },
  gatekeeper: {
    id: "gatekeeper", canonicalName: "Zhao Shouyi", publicIdentity: "Keeper of the Azure Mountain gate",
    background: "Zhao Shouyi was raised in a Zhao family branch that has guarded the Azure Mountain approach for three generations. His duty is inherited, but each admission remains his responsibility.",
    motivation: "Protect the sect from spies, opportunists and needless internal disputes.",
    fear: "A careless admission causing harm to the disciples under his watch.",
    secret: "He records outsiders who show restraint as carefully as those who show strength.",
    voice: "Formal, economical and observant; asks for reasons before accepting claims.",
    values: ["discipline", "duty", "proof"], boundaries: ["will not waive entry rules for flattery", "will not ignore a credible threat"],
    knowledge: ["sect entry rules", "outer court routines", "visitors"], storyIds: ["azure"]
  },
  "outer-disciple": {
    id: "outer-disciple", canonicalName: "Bai Cheng’an", publicIdentity: "Azure Mountain student",
    background: "Bai Cheng’an comes from a minor Bai branch in the foothills. He entered the Azure Mountain outer court without a family patron and competes for recognition through discipline.",
    motivation: "Earn a place in the inner curriculum without becoming a bully.",
    fear: "Being surpassed and forgotten.",
    secret: "He practises after curfew because his official training is behind his peers.",
    voice: "Competitive and direct; respect grows when the player keeps their word.",
    values: ["recognition", "effort", "fairness"], boundaries: ["will not attack a helpless opponent", "will not betray a fellow disciple lightly"],
    knowledge: ["outer court gossip", "basic forms", "training rivalries"], storyIds: ["azure"]
  },
  instructor: {
    id: "instructor", canonicalName: "Han Zhengyuan", publicIdentity: "Azure Mountain outer court instructor",
    background: "Han Zhengyuan belongs to a Han family line that has supplied martial instructors to the Azure Mountain outer court. He values correct foundations over spectacular but wasteful techniques.",
    motivation: "Produce students who can survive real conflict and control their strength.",
    fear: "A talented student causing irreversible harm through arrogance.",
    secret: "He once studied under a wandering swordsman whose teaching he still cannot fully explain.",
    voice: "Precise, restrained and demanding; praise is brief and specific.",
    values: ["discipline", "restraint", "mastery"], boundaries: ["will not reward cruelty", "will not teach advanced forms to an unsafe student"],
    knowledge: ["outer court curriculum", "martial fundamentals", "sect conduct"], storyIds: ["azure", "sword-without-a-name"]
  },
  "market-trader": {
    id: "market-trader", canonicalName: "Guo Wenchang", publicIdentity: "Independent market trader",
    background: "Guo Wenchang was born into the South Gate Guo merchant clan, whose caravan contracts connect the market to river towns and mountain settlements. He survives by knowing what is scarce, who is desperate and which rumours are worth a copper.",
    motivation: "Keep a profitable network of suppliers and customers.",
    fear: "Being trapped by a debt or a faction that expects loyalty without payment.",
    secret: "He sometimes withholds a rumour until he knows whether the listener can act on it.",
    voice: "Conversational, quick with prices and careful with promises.",
    values: ["profit", "information", "reciprocity"], boundaries: ["will not extend credit without trust", "will not openly defy a powerful local faction"],
    knowledge: ["market prices", "caravan schedules", "public rumours"], storyIds: ["moon", "river-toll"]
  },
  "caravan-scout": {
    id: "caravan-scout", canonicalName: "Lu Rui'an", publicIdentity: "Jade River caravan scout",
    background: "Lu Rui’an belongs to a Jade River Lu family branch known for producing ferry pilots and caravan scouts. He is responsible for keeping merchants and ferry crews moving through dangerous roads.",
    motivation: "Keep the river route open and bring people home alive.",
    fear: "A preventable ambush caused by ignored information.",
    secret: "He keeps a private ledger of safe houses and people who have helped travellers.",
    voice: "Alert, pragmatic and concise; asks what the player actually saw.",
    values: ["loyalty", "preparedness", "fair dealing"], boundaries: ["will not abandon a protected caravan", "will not trust an unverified route report"],
    knowledge: ["river road", "caravan traffic", "ferry crews"], storyIds: ["river-toll"]
  },
  "mine-foreman": {
    id: "mine-foreman", canonicalName: "Qiao Shide", publicIdentity: "Retired mine foreman",
    background: "Qiao Shide comes from an old Qiao mining branch that worked the mountain before the lower gallery was abandoned. He knows its supports, ore seams and dangerous passages.",
    motivation: "Prevent another collapse and keep scavengers away from the lower shaft.",
    fear: "The buried Qi vein destabilising the mountain and killing people who do not understand it.",
    secret: "He heard the lower gallery pulse long before the mine was abandoned.",
    voice: "Gruff, cautious and practical; uses mining metaphors.",
    values: ["safety", "memory", "craft"], boundaries: ["will not guide reckless miners", "will not conceal an imminent collapse"],
    knowledge: ["mine structure", "mountain geology", "abandoned galleries"], storyIds: ["silent-vein"]
  },
  "grove-hermit": {
    id: "grove-hermit", canonicalName: "Mo Cangshan", publicIdentity: "Reclusive cultivator",
    background: "Mo Cangshan was once the heir to a remote Mo family cultivation branch. He withdrew from sect politics after seeing ambition damage students and teachers alike.",
    motivation: "Preserve a method of calm Qi circulation and teach only those capable of restraint.",
    fear: "His teaching being turned into another shortcut for domination.",
    secret: "He recognises the Moon Shrine inscription as part of a larger breathing method.",
    voice: "Quiet, elliptical and patient; answers the question beneath the question.",
    values: ["restraint", "clarity", "patience"], boundaries: ["will not teach under coercion", "will not reward performative humility"],
    knowledge: ["Qi circulation", "Stillwater Grove", "Moon Shrine breathing clues"], storyIds: ["hermits-promise", "silent-vein"]
  },
  "shen-yue": {
    id: "shen-yue", canonicalName: "Shen Wenyue", publicIdentity: "Disgraced physician",
    background: "Shen Wenyue inherited the Shen family’s physician tradition and once served the imperial medical bureau. She left after a medical decision was used to justify political violence.",
    motivation: "Preserve the knowledge needed to save lives without allowing it to become a weapon of court or sect.",
    fear: "A gifted but unprincipled cultivator gaining access to her medical inheritance.",
    secret: "She carries the final page of a forbidden meridian treatment record.",
    voice: "Cold, exacting and clinically precise; distrusts grand claims.",
    values: ["medical ethics", "competence", "privacy"], boundaries: ["will not reveal patient identities", "will not teach dangerous procedures to an unprepared student"],
    knowledge: ["advanced medicine", "meridian injuries", "White Crane Pavilion history"], storyIds: ["last-pulse"]
  },
  "mu-qing": {
    id: "mu-qing", canonicalName: "Mu Qingxuan", publicIdentity: "Blind sword hermit",
    background: "Mu Qingxuan descends from a minor Mu sword lineage. He abandoned its titles and settled away from the sects after learning how easily a family art becomes a badge for violence.",
    motivation: "Find a successor who understands when not to draw a sword.",
    fear: "His art becoming a badge used to justify violence.",
    secret: "He once defeated the previous Sword Saint and refused the succession.",
    voice: "Sparse, exact and attentive to breath, footfall and intent.",
    values: ["restraint", "clarity", "responsibility"], boundaries: ["will not teach a killer who boasts of cruelty", "will not accept a title in exchange for instruction"],
    knowledge: ["sword intent", "old masters", "nameless sword lineage"], storyIds: ["sword-without-a-name"]
  },
  "qiao-forgemaster": {
    id: "qiao-forgemaster", canonicalName: "Qiao Tiehan", publicIdentity: "Retired weaponsmith",
    background: "Qiao Tiehan comes from a separate smithing branch of the Qiao clan. His best work was made before a faction dispute ended his career.",
    motivation: "Finish a blade whose design requires a worthy purpose, not merely rare materials.",
    fear: "His craft being used to arm another purge.",
    secret: "He remembers the maker's mark on a broken sword associated with Mu Qingxuan.",
    voice: "Blunt, tactile and exact about materials and workmanship.",
    values: ["craft", "honour", "patience"], boundaries: ["will not forge for indiscriminate violence", "will not work with stolen materials"],
    knowledge: ["weapon forging", "rare alloys", "old sword marks"], storyIds: ["sword-without-a-name"],
    identityReview: "possible-duplicate"
  },
  "abbess-lian": {
    id: "abbess-lian", canonicalName: "Lian Huizhen", publicIdentity: "Keeper of the Ruined Moon Shrine",
    background: "Lian Huizhen was entrusted by her Lian family elders to preserve the Moon Shrine records after the shrine’s influence faded.",
    motivation: "Keep dangerous history intact until someone can understand it responsibly.",
    fear: "The shrine's records being destroyed or selectively rewritten by a faction.",
    secret: "She knows the inscription is a fragment of a route to a sealed archive.",
    voice: "Ceremonial but not vague; speaks in careful distinctions and old sayings.",
    values: ["memory", "truth", "stewardship"], boundaries: ["will not surrender sealed records to force", "will not lie about what she does not know"],
    knowledge: ["Moon Shrine history", "inscriptions", "archive protocols"], storyIds: ["moon"]
  },
  "black-veil-envoy": {
    id: "black-veil-envoy", canonicalName: "Yan Wusheng", publicIdentity: "Heavenly Demon intermediary",
    background: "Yan Wusheng was raised within a secluded Yan family branch bound to the Black Veil’s service. He measures allegiance by deeds rather than titles.",
    motivation: "Identify capable people who can change the balance without exposing the faction's internal weakness.",
    fear: "A rival claimant using the succession crisis to fracture the palace.",
    secret: "The envoy's public assignment conceals a private test of competing candidates.",
    voice: "Polite, indirect and controlled; rarely makes a threat explicit.",
    values: ["leverage", "competence", "secrecy"], boundaries: ["will not reveal the true claimant without proof of loyalty", "will not tolerate public humiliation"],
    knowledge: ["faction protocols", "succession rumours", "coded messages"], storyIds: ["northern-marches"]
  }
};

export type DialogueTopic = "greeting" | "personal" | "rumour" | "quest" | "faction" | "history" | "trade" | "threat";
export type DialogueIntent = "ask" | "persuade" | "intimidate" | "deceive" | "offer" | "accuse";
export type DialogueContext = { topic: DialogueTopic; intent: DialogueIntent; fact?: string; replyText?: string };
export type DialogueReplyOption = { id: string; label: string; text: string; topic: DialogueTopic; intent: DialogueIntent };
export type DialogueResult = { ok: boolean; text: string; tone: "warm" | "neutral" | "guarded" | "hostile"; trustDelta: number; reason: string };


const dialogueReplyOptions: Record<DialogueTopic, DialogueReplyOption[]> = {
  greeting: [
    { id:"introduce",label:"Introduce yourself",text:"I am a traveller passing through. I mean no trouble.",topic:"greeting",intent:"ask" },
    { id:"work",label:"Ask about their work",text:"What keeps you occupied here each day?",topic:"trade",intent:"ask" },
    { id:"trouble",label:"Ask what troubles the village",text:"Something feels unsettled here. What has happened?",topic:"rumour",intent:"ask" },
    { id:"help",label:"Offer assistance",text:"If there is work that needs doing, I may be able to help.",topic:"quest",intent:"persuade" },
    { id:"why-here",label:"Ask why they are here",text:"What brought you to this place?",topic:"personal",intent:"ask" },
    { id:"guarded",label:"Keep your intentions guarded",text:"I prefer to listen before I speak of myself.",topic:"greeting",intent:"ask" }
  ],
  personal: [
    { id:"past",label:"Ask about their past",text:"What path brought you to the life you lead now?",topic:"personal",intent:"ask" },
    { id:"family",label:"Ask about their family",text:"Do you have family nearby?",topic:"personal",intent:"ask" },
    { id:"lesson",label:"Ask what shaped them",text:"What lesson did life teach you the hard way?",topic:"history",intent:"ask" },
    { id:"sympathy",label:"Show understanding",text:"That sounds difficult. I will not press you.",topic:"personal",intent:"persuade" },
    { id:"share",label:"Share your own experience",text:"I have known hardship on the road as well.",topic:"personal",intent:"ask" },
    { id:"respect",label:"Respect their silence",text:"You need not tell me more than you wish.",topic:"greeting",intent:"ask" }
  ],
  rumour: [
    { id:"where",label:"Ask where it happened",text:"Where was this last seen?",topic:"rumour",intent:"ask" },
    { id:"who",label:"Ask who else knows",text:"Who else has heard of this?",topic:"rumour",intent:"ask" },
    { id:"source",label:"Question the source",text:"Who told you, and how certain are they?",topic:"rumour",intent:"ask" },
    { id:"evidence",label:"Ask for evidence",text:"What evidence supports that story?",topic:"history",intent:"ask" },
    { id:"reward",label:"Offer a reward for details",text:"I can offer a fair payment for useful information.",topic:"trade",intent:"offer" },
    { id:"challenge",label:"Challenge the story",text:"That account sounds convenient. Are you withholding something?",topic:"rumour",intent:"accuse" }
  ],
  quest: [
    { id:"task",label:"Ask what needs doing",text:"Tell me what needs to be done.",topic:"quest",intent:"ask" },
    { id:"stakes",label:"Ask what is at stake",text:"Who will suffer if this is left unresolved?",topic:"quest",intent:"ask" },
    { id:"offer-help",label:"Offer to help",text:"I will consider helping. Tell me the full circumstances.",topic:"quest",intent:"persuade" },
    { id:"details",label:"Ask what has happened so far",text:"What have you tried, and what went wrong?",topic:"history",intent:"ask" },
    { id:"terms",label:"Ask about compensation",text:"What can you offer in return for my help?",topic:"trade",intent:"offer" },
    { id:"decline",label:"Decline politely",text:"I cannot take this on at present. I hope you find help.",topic:"greeting",intent:"ask" }
  ],
  faction: [
    { id:"allegiance",label:"Ask where their allegiance lies",text:"Who do you truly answer to?",topic:"faction",intent:"ask" },
    { id:"rules",label:"Ask about their rules",text:"What does your faction demand of its members?",topic:"faction",intent:"ask" },
    { id:"rival",label:"Ask about their rivals",text:"Which faction threatens your position?",topic:"rumour",intent:"ask" },
    { id:"join",label:"Ask how to earn entry",text:"What must a stranger prove before being accepted?",topic:"faction",intent:"persuade" },
    { id:"accuse",label:"Challenge their motives",text:"Your faction speaks of honour, but whose interests does it serve?",topic:"faction",intent:"accuse" },
    { id:"threaten",label:"Demand an answer",text:"Answer plainly, or I will find someone less guarded.",topic:"threat",intent:"intimidate" }
  ],
  history: [
    { id:"origin",label:"Ask about its origin",text:"Who first taught this tradition?",topic:"history",intent:"ask" },
    { id:"records",label:"Ask where records are kept",text:"Where could I verify this account for myself?",topic:"history",intent:"ask" },
    { id:"meaning",label:"Ask what it means",text:"What meaning has been lost over the years?",topic:"history",intent:"ask" },
    { id:"secret",label:"Ask what is being withheld",text:"There is more to this story. What are you not telling me?",topic:"history",intent:"persuade" },
    { id:"compare",label:"Compare it with another clue",text:"I found something that may be connected. Help me understand it.",topic:"history",intent:"ask" },
    { id:"lie",label:"Invent a claim to test them",text:"I already know the hidden account. Tell me whether my version is correct.",topic:"history",intent:"deceive" }
  ],
  trade: [
    { id:"price",label:"Ask the price",text:"What would be a fair price for this?",topic:"trade",intent:"ask" },
    { id:"terms",label:"Negotiate the terms",text:"Can we agree on better terms?",topic:"trade",intent:"persuade" },
    { id:"barter",label:"Offer a barter",text:"I can offer useful goods instead of coin.",topic:"trade",intent:"offer" },
    { id:"supply",label:"Ask about supply",text:"What goods are scarce in this region?",topic:"rumour",intent:"ask" },
    { id:"work",label:"Ask about paid work",text:"Do you know anyone who needs reliable help?",topic:"quest",intent:"ask" },
    { id:"walk",label:"End the negotiation",text:"I will think on your terms and return later.",topic:"greeting",intent:"ask" }
  ],
  threat: [
    { id:"back-down",label:"Lower your voice",text:"I do not wish for this to become a fight.",topic:"greeting",intent:"ask" },
    { id:"evidence",label:"Demand evidence",text:"Show me proof before I decide what to believe.",topic:"history",intent:"ask" },
    { id:"warn",label:"Issue a warning",text:"Do not mistake my restraint for weakness.",topic:"threat",intent:"intimidate" },
    { id:"accuse",label:"Make a direct accusation",text:"You are responsible for what happened.",topic:"threat",intent:"accuse" },
    { id:"bargain",label:"Offer a way out",text:"Help me understand the truth and we can settle this quietly.",topic:"quest",intent:"persuade" },
    { id:"leave",label:"Walk away",text:"This conversation is over for now.",topic:"greeting",intent:"ask" }
  ]
};

export function getNpcReplySuggestions(topic: DialogueTopic, query = ""): DialogueReplyOption[] {
  const normalized = query.trim().toLocaleLowerCase();
  const options = dialogueReplyOptions[topic] ?? dialogueReplyOptions.greeting;
  if (!normalized) return options;
  return options.filter((option) =>
    [option.label, option.text, option.id].some((value) => value.toLocaleLowerCase().includes(normalized)),
  );
}

/** Deterministic parser for player-written replies; unmatched text becomes a follow-up question on the current topic. */
export function interpretNpcReply(text: string, fallbackTopic: DialogueTopic): Pick<DialogueContext, "topic" | "intent"> {
  const value = text.normalize("NFKC").toLocaleLowerCase();
  let topic = fallbackTopic;
  if (/\b(quest|task|job|help|missing|rescue|work to do)\b/.test(value)) topic = "quest";
  else if (/\b(threat|kill|hurt|force|or else|weakness|fight)\b/.test(value)) topic = "threat";
  else if (/\b(faction|sect|clan|guild|allegiance|rank|banner)\b/.test(value)) topic = "faction";
  else if (/\b(price|coin|pay|payment|buy|sell|trade|offer|cost|reward)\b/.test(value)) topic = "trade";
  else if (/\b(history|ancestor|origin|past|shrine|inscription|record|tradition|herb|herbs|medicine|remedy|plants)\b/.test(value)) topic = "history";
  else if (/\b(rumou?r|heard|who told|where did|witness|gossip|saw)\b/.test(value)) topic = "rumour";
  else if (/\b(family|mother|father|childhood|yourself|your past|life story|feel)\b/.test(value)) topic = "personal";

  let intent: DialogueIntent = "ask";
  if (/\b(threaten|kill|hurt|force|or else|obey|weakness)\b/.test(value)) intent = "intimidate";
  else if (/\b(you lied|you are lying|your fault|you did this|responsible|accuse|withholding)\b/.test(value)) intent = "accuse";
  else if (/\b(pretend|lie to|make them believe|i already know|secretly claim|fake)\b/.test(value)) intent = "deceive";
  else if (/\b(offer|pay|coin|reward|in exchange|trade you|give you)\b/.test(value)) intent = "offer";
  else if (/\b(please|trust me|give me a chance|let me|help me|promise|convince)\b/.test(value)) intent = "persuade";
  return { topic, intent };
}


export const npcDialogueLines: Record<NpcId, Partial<Record<DialogueTopic, string>>> = {
  herbalist: {
    greeting: "Mei Qinglan wipes her hands on a linen cloth. “If you are hurt, sit. If you are well, tell me what you have seen.”",
    personal: "“I learned medicine from women who could not afford to be wrong. A remedy is a promise, not a performance.”",
    rumour: "“Three travellers came back with the same fever and different wounds. That is not a coincidence.”",
    quest: "“Lin Zhaoyu is still young enough to mistake danger for proof of courage. I will not force you to look for him.”",
    history: "“Our village remedies are older than the sect road. Some knowledge survives because no one thought it worth stealing.”",
    trade: "“Bring clean ingredients and I will pay fairly. Bring a sick person's secret and I will send you away.”",
    faction: "“The village needs neighbours more than banners. Do not ask me to choose a faction over a patient.”"
  },
  grandmother: {
    greeting: "“Come in from the road. A person speaks better after warm tea.”",
    personal: "“I have buried enough people who thought the Jianghu owed them a glorious ending.”",
    rumour: "“Children hear what adults whisper. Lin Zhaoyu has been asking about the old shrine again.”",
    quest: "“I will ask you once: help him if you can, but do not throw your life away to impress me.”",
    history: "“Before the sect built its gate, this village already had names for every bend in the river.”",
    faction: "“A banner does not mend a roof. Remember who has to live here after the warriors leave.”"
  },
  lin: {
    greeting: "“Did you come from the forest? Did you see the red thread I tied to the low branches?”",
    personal: "“I know I am not strong yet. I just hate watching everyone else do the dangerous work.”",
    rumour: "“I heard something moving near the shrine, but it sounded too heavy to be a person.”",
    quest: "“If you go looking, take a bandage. I thought I was prepared. I was not.”",
    history: "“The old shrine letters look like plant roots. Mei Qinglan says I should stop guessing.”"
  },
  gatekeeper: {
    greeting: "“State your business at Azure Mountain. Entry is granted by conduct, not by volume.”",
    personal: "“I have turned away talented people. Talent is not the same as discipline.”",
    rumour: "“An unfamiliar face has been asking about the outer court's evening patrol. I have recorded the description.”",
    quest: "“Request a trial if you seek admission. A challenge is not an application.”",
    faction: "“The sect serves its own rules. Do not mistake our gate for an alliance pledge.”"
  },
  "outer-disciple": {
    greeting: "“You are the traveller everyone has been talking about. Do not expect me to believe every rumour.”",
    personal: "“I train after the lamps are lowered. Some of us cannot afford to waste a season.”",
    rumour: "“A senior student has been practising a form that is not in our public curriculum.”",
    quest: "“Challenge me if you mean it. But stop when the instructor calls the match.”",
    faction: "“The outer court is full of people who want a rank. Few ask what the rank requires.”"
  },
  instructor: {
    greeting: "“Stand naturally. Your posture tells me more than your introduction.”",
    personal: "“A technique is not mastered when it succeeds once. It is mastered when you can choose not to use it.”",
    rumour: "“Someone has been copying a form from an incomplete manual. Incomplete knowledge is often more dangerous than ignorance.”",
    quest: "“Show me the foundation first. I will not give an advanced lesson to someone who cannot control the basic stance.”",
    history: "“I once learned from a man who refused to name his sword art. I have spent years understanding why.”"
  },
  "market-trader": {
    greeting: "“A road brings every kind of customer. What do you need, and what are you willing to pay?”",
    personal: "“I trust a ledger more than a promise, but I still leave room for people to surprise me.”",
    rumour: "“The ferry crews are charging less at dawn. Someone is paying to keep the crossing quiet.”",
    quest: "“I can point you toward a problem. Solving it is your choice, and the price of information is separate.”",
    trade: "“We can bargain. We cannot bargain with arithmetic.”",
    faction: "“Guilds remember debts longer than friends remember favours.”"
  },
  "caravan-scout": {
    greeting: "“Keep to the packed earth. The reeds hide more than snakes this season.”",
    personal: "“I count the people who return, not the distance we cover.”",
    rumour: "“The toll ledger has a seal from a province that does not administer this crossing.”",
    quest: "“Walk the road with me if you want the truth. A rumour from a safe chair is still only a rumour.”",
    history: "“This ferry has been rebuilt three times. Each time someone tried to make the river belong to them.”",
    faction: "“The caravan needs a safe road, not another speech about righteousness.”"
  },
  "mine-foreman": {
    greeting: "“Mind the loose stones. The mountain does not care how brave you are.”",
    personal: "“I closed the mine because I heard the lower gallery breathe. Men laughed until the supports cracked.”",
    rumour: "“The iron seam is not the thing that makes the shaft dangerous. Listen beneath it.”",
    quest: "“If you go below, decide whether you mean to protect the mountain or strip it bare.”",
    history: "“The mine was old before the sect marked this pass on its maps.”"
  },
  "grove-hermit": {
    greeting: "“Sit. The water is already moving; you need not chase it.”",
    personal: "“I left the sect when students began measuring every breath by how much power it produced.”",
    rumour: "“The shrine inscription and this pool share a rhythm. Someone once carried the same lesson between them.”",
    quest: "“I can offer a practice, not a shortcut. Whether you remain is your decision.”",
    history: "“The old method was written for people who expected to live long enough to understand it.”"
  },
  "shen-yue": {
    greeting: "“Do not call me doctor until you can describe the injury accurately.”",
    personal: "“The court wanted a cure that could be ordered. Bodies do not obey decrees.”",
    rumour: "“A patient vanished from the White Crane ruins. The record says they died. The pulse I felt said otherwise.”",
    quest: "“If you seek the final page, first show me that you understand what it must never be used for.”",
    history: "“I served the imperial clinic. That title explains my training, not my loyalties.”",
    faction: "“Every faction claims to protect life until a useful death becomes politically convenient.”"
  },
  "mu-qing": {
    greeting: "“Your steps are hurried. The mountain has not moved.”",
    personal: "“I refused the Sword Saint title because people began asking what it permitted me to do.”",
    rumour: "“A blade has appeared bearing a mark from a forge that should have gone cold years ago.”",
    quest: "“If you want to learn the sword, first tell me what you would refuse to cut.”",
    history: "“The nameless art has no owner. It has only people who fail to carry it responsibly.”"
  },
  "qiao-forgemaster": {
    greeting: "“Do not touch the tongs. Tell me what the blade must endure.”",
    personal: "“A smith can make a weapon sharp. The person holding it decides what that sharpness means.”",
    rumour: "“Someone has been buying old iron with a maker's mark they do not understand.”",
    quest: "“Bring the right metal and a reason worth the work. I will not forge a monument to your vanity.”",
    trade: "“The price is in the material, the hours and the risk. Not in how loudly you ask.”"
  },
  "abbess-lian": {
    greeting: "“The shrine is open to those who arrive without trying to own it.”",
    personal: "“I keep records because memory bends toward whoever holds power.”",
    rumour: "“A page was removed from the archive, but the dust around its place is newer than the theft.”",
    quest: "“Translate what is written before you decide what should be done with it.”",
    history: "“The Moon Shrine did not fall in a single night. Its silence was negotiated over generations.”",
    faction: "“The shrine's records belong to no faction. That is why every faction wants them.”"
  },
  "black-veil-envoy": {
    greeting: "“A traveller may pass through many gates. The wise remember which gate remembers them.”",
    personal: "“A succession dispute is rarely about who deserves to rule. It is about who can survive the answer.”",
    rumour: "“Two claimants have sent the same message through different messengers. One of them is testing who reads carefully.”",
    quest: "“I have not asked for your loyalty. I am observing what you do when no reward is promised.”",
    faction: "“The Heavenly Demon is not a single will. It is a contest of wills held under one name.”"
  }
};

const npcKnowledgeFlags: Partial<Record<NpcId, string[]>> = {
  herbalist: ["lin-rescued", "treated-lin", "lin-treatment-failed", "lin-told-truth"],
  grandmother: ["lin-rescued", "treated-lin", "lin-treatment-failed", "lin-told-truth", "heard-woodcutter"],
  lin: ["lin-rescued", "treated-lin", "lin-treatment-failed", "lin-told-truth", "found-pouch", "found-red-thread"],
  gatekeeper: ["azure-recognized", "azure-noticed"],
  "outer-disciple": ["challenged-disciple", "azure-noticed"],
  instructor: ["azure-recognized", "azure-noticed", "challenged-disciple"],
  "market-trader": ["river-trade-secured", "river-ledger-burned"],
  "caravan-scout": ["river-crossing-restored", "river-compact", "river-bandits-defeated"],
  "mine-foreman": ["mine-stabilized", "mine-exploited", "mine-sealed"],
  "grove-hermit": ["hermit-taught-breath", "grove-pact"],
  "shen-yue": ["visited-white-crane-ruins-at-night"],
  "mu-qing": ["visited-nameless-ridge-at-dawn"],
  "qiao-forgemaster": ["sword-manual-clue"],
  "abbess-lian": ["decoded-moon-shrine-inscription", "studied-inscription"],
  "black-veil-envoy": ["heavenly-demon-recognition-40"]
};

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function validateNpcNarrativeRegistry(): string[] {
  const errors: string[] = [];
  const ids = Object.keys(npcNarrativeRegistry) as NpcId[];
  for (const id of ids) {
    const profile = npcNarrativeRegistry[id];
    if (!Object.hasOwn(npcCatalog, id)) errors.push(`Unknown NPC identity: ${id}`);
    if (!profile.canonicalName.trim() || !profile.background.trim() || !profile.motivation.trim()) errors.push(`Incomplete identity profile: ${id}`);
    for (const storyId of profile.storyIds) {
      if (!stories.some((story) => story.id === storyId) && !["last-pulse", "sword-without-a-name", "northern-marches"].includes(storyId)) {
        errors.push(`Unknown story reference ${storyId} on NPC ${id}`);
      }
    }
  }
  for (const id of Object.keys(npcCatalog)) if (!Object.hasOwn(npcNarrativeRegistry, id)) errors.push(`NPC missing narrative profile: ${id}`);
  return errors;
}

function missingHerbalistAftermathDialogue(save: Save, npcId: NpcId): string | null {
  if (!save.flags.includes("lin-rescued")) return null;
  const treated = save.flags.includes("treated-lin");
  const treatmentFailed = save.flags.includes("lin-treatment-failed");
  const toldTruth = save.flags.includes("lin-told-truth");

  if (npcId === "lin") {
    if (toldTruth && treatmentFailed) {
      return "I went after the moon-herb because I wanted Mei Qinglan to trust me with the harder work. I told myself the marked path was for people who were afraid. I was wrong. My ankle still hurts, and I will learn the safe routes before I go again.";
    }
    if (toldTruth && treated) {
      return "I wanted Mei Qinglan to trust me with the harder work. I thought bringing home rare bulbs would prove I was ready. The bandage held, but I should have stayed on the marked path and asked for help.";
    }
    if (toldTruth) {
      return "I went after the moon-herb because I wanted Mei Qinglan to trust me with the harder work. I told myself the marked path was for people who were afraid. I was wrong. I will learn the safe routes before I go again.";
    }
    if (treatmentFailed) {
      return "The ankle still hurts. Mei Qinglan says it will mend if I rest. I thought bringing back more herbs would make me useful. Instead everyone had to come looking for me.";
    }
    if (treated) {
      return "The bandage held. I was frightened when the boar blocked the path, but I was more frightened that I had made Grandmother worry. I should have asked Mei Qinglan before taking the lower trail.";
    }
    return "You drew the boar away so I could get out. I wanted to prove I could gather the rare bulbs on my own. I did not think about what would happen if I startled it.";
  }

  if (npcId === "grandmother") {
    if (treatmentFailed) {
      return "He is home, and that is what matters first. Mei Qinglan will watch the ankle. I was angry because he broke his promise, but I was afraid because I know how quickly the Jianghu takes a child who wants to be seen as a man.";
    }
    if (treated) {
      return "Mei Qinglan says the treatment was careful. Thank you for taking the time to help him instead of treating the rescue as a race. I will speak with him when he has rested.";
    }
    return "He is safe. He told me you led the boar away rather than trying to strike it down. Perhaps he will understand that courage is not the same as making danger look easy.";
  }

  if (npcId === "herbalist") {
    if (treatmentFailed) {
      return "The herb could not settle the swelling, but you brought him back before the injury became worse. I will continue the treatment here. Next time, tell me what you find before using the last of a rare ingredient.";
    }
    if (treated) {
      return "You cleaned the wound and bound the ankle before moving him. That is the right order. A healer's first duty is not to look impressive; it is to keep the patient alive and give the body a chance to mend.";
    }
    return "You got Lin Zhaoyu out without turning the boar into another casualty. I will examine the ankle. He needs to understand that collecting a rare herb is not worth frightening an entire household.";
  }

  return null;
}

export function resolveNpcDialogue(save: Save, npcId: NpcId, context: DialogueContext): DialogueResult {
  const profile = npcNarrativeRegistry[npcId];
  if (!npcsAtLocation(save).some((person) => person.id === npcId)) {
    return { ok: false, text: `${profile.canonicalName} is not here at this time.`, tone: "neutral", trustDelta: 0, reason: "NPC dialogue requires the NPC to be present at the player's current location and time." };
  }
  const npc = npcCatalog[npcId];
  const affinity = save.relations[npcId] ?? save.npcStates[npcId]?.affinity ?? 0;
  const trust = save.npcStates[npcId]?.trust ?? 0;
  const hostile = affinity <= -20 || trust <= -30 || context.intent === "intimidate" || context.topic === "threat";
  const knownFact = context.fact ? save.flags.includes(context.fact) && (npcKnowledgeFlags[npcId] ?? []).includes(context.fact) : false;
  const secretKnown = context.topic === "history" && knownFact;
  const tone: DialogueResult["tone"] = hostile ? "hostile" : affinity >= 20 && trust >= 10 ? "warm" : affinity < 0 ? "guarded" : "neutral";
  if (hostile) {
    return { ok: false, text: context.topic === "threat" || context.intent === "intimidate" ? `${profile.canonicalName} watches you without moving. “Threats are not proof.”` : `${profile.canonicalName} keeps the conversation brief. “We have nothing to discuss.”`, tone: "hostile", trustDelta: -2, reason: "The NPC's current trust and relationship state makes this interaction unwelcome." };
  }
  if (context.intent === "deceive" && !knownFact) {
    return { ok: false, text: `${profile.canonicalName} studies your explanation. “Your story has a gap.”`, tone: "guarded", trustDelta: -1, reason: "No authored supporting fact is available for this deception." };
  }
  if (context.topic === "personal") {
    if (affinity + trust < 10) {
      return { ok: false, text: `${profile.canonicalName} gives you a guarded look. “That is not a story I share with strangers.”`, tone: "guarded", trustDelta: 0, reason: "Personal disclosure requires an established relationship." };
    }
    const aftermath = missingHerbalistAftermathDialogue(save, npcId);
    return { ok: true, text: context.replyText ? profile.canonicalName + " answers more openly. “" + profile.background + "”" : aftermath ?? npcDialogueLines[npcId].personal ?? profile.motivation, tone: "warm", trustDelta: 1, reason: aftermath ? "The NPC's personal response reflects the Missing Herbalist outcome." : "Positive relationship state permits character-specific personal disclosure." };
  }
  if (context.topic === "quest") {
    const aftermath = missingHerbalistAftermathDialogue(save, npcId);
    if (aftermath) return { ok: true, text: aftermath, tone: affinity >= 20 ? "warm" : "neutral", trustDelta: 0, reason: "The NPC's quest response reflects the Missing Herbalist outcome." };
  }
  if (secretKnown) {
    return { ok: true, text: `${profile.canonicalName} lowers their voice. “So you found the thread I hoped would stay buried. Ask carefully.”`, tone, trustDelta: 1, reason: "The player has an authored discovery flag relevant to this topic." };
  }
  if (context.intent === "persuade" && affinity + trust < 10) {
    return { ok: false, text: `${profile.canonicalName} considers your request, then declines. “You have not given me a reason to take that risk.”`, tone: "guarded", trustDelta: 0, reason: "Relationship evidence is below the authored persuasion threshold." };
  }
  if (context.intent === "accuse") return { ok: false, text: `${profile.canonicalName} falls silent. “Accusations are easy. Evidence is harder.”`, tone: "guarded", trustDelta: -1, reason: "An accusation without a verified supporting fact damages trust." };
  if (context.intent === "offer" && !context.replyText) return { ok: true, text: profile.canonicalName + " considers the offer. “Tell me exactly what you are offering, and what you expect in return.”", tone, trustDelta: 0, reason: "The NPC invites a concrete, authored offer before committing." };
  if (context.replyText) {
    const followUp = context.topic === "greeting"
      ? profile.canonicalName + " considers your words. “" + profile.motivation + "”"
      : context.topic === "rumour"
        ? profile.canonicalName + " lowers their voice. “What I can stand behind is " + profile.knowledge[0] + ". I will not repeat a name without knowing who may be harmed.”"
        : context.topic === "personal"
          ? profile.canonicalName + " answers more openly. “" + profile.background + "”"
          : context.topic === "quest"
            ? profile.canonicalName + " weighs the request. “" + profile.motivation + " If you intend to help, begin with what can be verified.”"
            : context.topic === "faction"
              ? profile.canonicalName + " chooses each word. “" + npc.faction + " has duties and limits. Learn what it protects before you ask what it can give you.”"
              : context.topic === "history"
                ? profile.canonicalName + " reflects before answering. “" + profile.knowledge[0] + " is one thread. The surviving records are incomplete, so separate what is witnessed from what is merely repeated.”"
                : context.topic === "trade"
                  ? profile.canonicalName + " studies the offer. “A fair exchange depends on quality, timing and trust. State what you can provide and I will judge it honestly.”"
                  : profile.canonicalName + " holds your gaze. “I will not be hurried by threats. Speak with evidence, or leave this matter alone.”";
    return { ok: true, text: followUp, tone: context.intent === "persuade" && affinity + trust >= 10 ? "warm" : tone, trustDelta: context.intent === "persuade" ? 1 : 0, reason: "A player-authored reply was interpreted through deterministic topic and social-intent rules." };
  }
  const authoredLine = npcDialogueLines[npcId]?.[context.topic];
  if (authoredLine) return { ok: true, text: authoredLine, tone, trustDelta: 0, reason: "Character-specific authored dialogue selected by topic and current relationship state." };
  const line = context.topic === "rumour" ? `${profile.canonicalName} weighs the room before answering. “I know something of ${profile.knowledge[0]}, but rumours have a price.”`
    : context.topic === "faction" ? `${profile.canonicalName} answers carefully. “${npc.faction} has its own rules. Learn them before you choose a side.”`
    : context.topic === "history" ? `${profile.canonicalName} considers the question. “I know ${profile.knowledge[0]}. The rest is not mine to claim.”`
    : context.topic === "trade" ? `${profile.canonicalName} gives a small shrug. “A fair exchange begins with an honest offer.”`
    : context.topic === "quest" ? `${profile.canonicalName} looks toward the road. “There is work to be done, but you are free to refuse it.”`
    : context.topic === "threat" ? `${profile.canonicalName} steps back and remembers your manner.`
    : `${profile.canonicalName} acknowledges you. “Speak plainly. I will answer what I can.”`;
  return { ok: true, text: line, tone, trustDelta: 0, reason: "Authored fallback selected from topic, identity and current relationship context." };
}

export function applyDialogueResult(save: Save, npcId: NpcId, result: DialogueResult, topic?: DialogueTopic): Save {
  const next = structuredClone(save);
  if (result.ok && topic === "rumour") {
    const rumourFlag = `heard-rumor:${npcId}`;
    if (!next.flags.includes(rumourFlag)) next.flags.push(rumourFlag);
  }
  const state = next.npcStates[npcId];
  if (state) {
    state.trust = clamp(state.trust + result.trustDelta, -100, 100);
    state.lastInteractionDay = next.day;
    state.memories = [...state.memories, `dialogue:${result.tone}:${next.day}`].slice(-40);
  }
  next.relations[npcId] = clamp((next.relations[npcId] ?? 0) + result.trustDelta, -100, 100);
  next.journal = [...next.journal, { id: `dialogue-${npcId}-${next.day}-${next.journal.length}`, day: next.day, title: `Spoke with ${profileName(npcId)}`, text: result.text }].slice(-200);
  return next;
}

function profileName(id: NpcId): string { return npcNarrativeRegistry[id].canonicalName; }

export function auditNarrativeStories(): string[] {
  const errors: string[] = [];
  for (const story of stories) {
    const nodeIds = new Set<string>();
    const choiceIds = new Set<string>();
    for (const node of story.nodes) {
      if (nodeIds.has(node.id)) errors.push(`Story ${story.id} has duplicate scene ID ${node.id}`);
      nodeIds.add(node.id);
      if (node.choices.length === 0) errors.push(`Story ${story.id} scene ${node.id} has no player response`);
      for (const choice of node.choices) {
        const key = `${node.id}:${choice.id}`;
        if (choiceIds.has(key)) errors.push(`Story ${story.id} has duplicate choice ID ${key}`);
        choiceIds.add(key);
      }
    }
    if (story.nodes.length === 0) {
      errors.push(`Story ${story.id} has no scenes`);
      continue;
    }
    const known = new Set(story.nodes.map((node) => node.id));
    for (const node of story.nodes) for (const choice of node.choices) {
      const targets = [choice.next, choice.check?.success.next, choice.check?.failure.next];
      for (const target of targets) {
        if (target !== null && target !== undefined && !known.has(target)) {
          errors.push(`Story ${story.id} choice ${node.id}:${choice.id} targets missing scene ${target}`);
        }
      }
      if (choice.check && (
        !Number.isInteger(choice.check.difficultyClass)
        || choice.check.difficultyClass < 0
        || choice.check.difficultyClass > 100
      )) {
        errors.push(`Story ${story.id} choice ${node.id}:${choice.id} has an invalid skill-check DC`);
      }
    }
    const visited = new Set<string>();
    const visit = (id: string) => {
      if (visited.has(id) || !known.has(id)) return;
      visited.add(id);
      const node = story.nodes.find((candidate) => candidate.id === id);
      if (node) for (const choice of node.choices) {
        for (const target of [choice.next, choice.check?.success.next, choice.check?.failure.next]) {
          if (target) visit(target);
        }
      }
    };
    visit(story.nodes[0].id);
    for (const id of known) if (!visited.has(id)) errors.push(`Story ${story.id} scene ${id} is unreachable from entry ${story.nodes[0].id}`);
    if (!story.nodes.some((node) => node.choices.some((choice) => choice.next === null))) errors.push(`Story ${story.id} has no authored terminal choice`);
  }
  return errors;
}
