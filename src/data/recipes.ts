export const TIERS = ["base", "common", "rare", "legendary", "mythic"] as const;
export type Tier = (typeof TIERS)[number];

export type ItemId =
  | "bronzeMirror"
  | "beastBone"
  | "limestone"
  | "bronzeDagger"
  | "stoneHammer"
  | "boneSaw"
  | "puppetDoll"
  | "beastTotem"
  | "assemblyFlag"
  | "tribalGoblet"
  | "boneScepter"
  | "mithrilAxe"
  | "broadsword"
  | "buckler"
  | "dragonSeal"
  | "memorialSlate"
  | "rubyCup"
  | "heartOfCleansing"
  | "tideblade"
  | "arcaneKey"
  | "nightTwinblades"
  | "spikedArmor"
  | "soulcalmGem"
  | "chargeShield"
  | "bootsOfHaste"
  | "pendantOfPurity"
  | "arcaneCloak"
  | "silverblade";

export type Item = {
  id: ItemId;
  name: string;
  tier: Tier;
};

export type Inventory = Record<ItemId, number>;

export const ITEMS: Item[] = [
  { id: "bronzeMirror", name: "Bronze Mirror", tier: "base" },
  { id: "beastBone", name: "Beast Bone", tier: "base" },
  { id: "limestone", name: "Limestone", tier: "base" },
  { id: "bronzeDagger", name: "Bronze Dagger", tier: "common" },
  { id: "stoneHammer", name: "Stone Hammer", tier: "common" },
  { id: "boneSaw", name: "Bone Saw", tier: "common" },
  { id: "puppetDoll", name: "Puppet Doll", tier: "rare" },
  { id: "beastTotem", name: "Beast Totem", tier: "rare" },
  { id: "assemblyFlag", name: "Assembly Flag", tier: "rare" },
  { id: "tribalGoblet", name: "Tribal Goblet", tier: "rare" },
  { id: "boneScepter", name: "Bone Scepter", tier: "rare" },
  { id: "mithrilAxe", name: "Mithril Axe", tier: "rare" },
  { id: "broadsword", name: "Broadsword", tier: "legendary" },
  { id: "buckler", name: "Buckler", tier: "legendary" },
  { id: "dragonSeal", name: "Dragon Seal", tier: "legendary" },
  { id: "memorialSlate", name: "Memorial Slate", tier: "legendary" },
  { id: "rubyCup", name: "Ruby Cup", tier: "legendary" },
  { id: "heartOfCleansing", name: "Heart of Cleansing", tier: "legendary" },
  { id: "tideblade", name: "Tideblade", tier: "legendary" },
  { id: "arcaneKey", name: "Arcane Key", tier: "legendary" },
  { id: "nightTwinblades", name: "Night Twinblades", tier: "mythic" },
  { id: "spikedArmor", name: "Spiked Armor", tier: "mythic" },
  { id: "soulcalmGem", name: "Soulcalm Gem", tier: "mythic" },
  { id: "chargeShield", name: "Charge Shield", tier: "mythic" },
  { id: "bootsOfHaste", name: "Boots of Haste", tier: "mythic" },
  { id: "pendantOfPurity", name: "Pendant of Purity", tier: "mythic" },
  { id: "arcaneCloak", name: "Arcane Cloak", tier: "mythic" },
  { id: "silverblade", name: "Silverblade", tier: "mythic" },
];

export const ITEM_BY_ID: Record<ItemId, Item> = Object.fromEntries(
  ITEMS.map((item) => [item.id, item]),
) as Record<ItemId, Item>;

export const ITEMS_BY_TIER: Record<Tier, Item[]> = {
  base: ITEMS.filter((item) => item.tier === "base"),
  common: ITEMS.filter((item) => item.tier === "common"),
  rare: ITEMS.filter((item) => item.tier === "rare"),
  legendary: ITEMS.filter((item) => item.tier === "legendary"),
  mythic: ITEMS.filter((item) => item.tier === "mythic"),
};

/** One recipe per craftable item. Mythic drops are chest rewards, not crafts. */
export const CRAFT_RECIPES: Partial<Record<ItemId, Partial<Record<ItemId, number>>>> = {
  bronzeDagger: { bronzeMirror: 4, beastBone: 2 },
  stoneHammer: { bronzeMirror: 2, limestone: 4 },
  boneSaw: { beastBone: 4, limestone: 2 },
  puppetDoll: { bronzeDagger: 2, boneSaw: 1 },
  beastTotem: { bronzeDagger: 1, boneSaw: 2 },
  assemblyFlag: { boneSaw: 2, stoneHammer: 1 },
  tribalGoblet: { boneSaw: 1, stoneHammer: 2 },
  boneScepter: { bronzeDagger: 2, stoneHammer: 1 },
  mithrilAxe: { bronzeDagger: 1, stoneHammer: 2 },
  broadsword: { puppetDoll: 1, beastTotem: 1, tribalGoblet: 1 },
  buckler: { puppetDoll: 1, assemblyFlag: 1, mithrilAxe: 1 },
  dragonSeal: { puppetDoll: 1, tribalGoblet: 1, mithrilAxe: 1 },
  memorialSlate: { beastTotem: 1, assemblyFlag: 1, tribalGoblet: 1 },
  rubyCup: { beastTotem: 1, boneScepter: 1, mithrilAxe: 1 },
  heartOfCleansing: { assemblyFlag: 1, tribalGoblet: 1, boneScepter: 1 },
  tideblade: { assemblyFlag: 1, boneScepter: 1, mithrilAxe: 1 },
  arcaneKey: { puppetDoll: 1, beastTotem: 1, boneScepter: 1 },
};

export const LEGENDARIES_A = [
  "broadsword",
  "buckler",
  "dragonSeal",
  "memorialSlate",
] as const satisfies readonly ItemId[];

export const LEGENDARIES_B = [
  "rubyCup",
  "heartOfCleansing",
  "tideblade",
  "arcaneKey",
] as const satisfies readonly ItemId[];

export const DROPS_A = [
  "nightTwinblades",
  "spikedArmor",
  "soulcalmGem",
  "chargeShield",
] as const satisfies readonly ItemId[];

export const DROPS_B = [
  "bootsOfHaste",
  "pendantOfPurity",
  "arcaneCloak",
  "silverblade",
] as const satisfies readonly ItemId[];

export type ChestGroup = "A" | "B";

export type ChestRecipe = {
  id: string;
  group: ChestGroup;
  name: string;
  ingredients: Partial<Record<ItemId, number>>;
};

export const CHEST_RECIPES_A: ChestRecipe[] = [
  {
    id: "a-omit-buckler",
    group: "A",
    name: "Broadsword + Dragon Seal + Memorial Slate",
    ingredients: { broadsword: 1, dragonSeal: 1, memorialSlate: 1 },
  },
  {
    id: "a-omit-broadsword",
    group: "A",
    name: "Buckler + Dragon Seal + Memorial Slate",
    ingredients: { buckler: 1, dragonSeal: 1, memorialSlate: 1 },
  },
  {
    id: "a-omit-dragon-seal",
    group: "A",
    name: "Broadsword + Buckler + Memorial Slate",
    ingredients: { broadsword: 1, buckler: 1, memorialSlate: 1 },
  },
  {
    id: "a-omit-memorial-slate",
    group: "A",
    name: "Broadsword + Buckler + Dragon Seal",
    ingredients: { broadsword: 1, buckler: 1, dragonSeal: 1 },
  },
];

export const CHEST_RECIPES_B: ChestRecipe[] = [
  {
    id: "b-omit-heart",
    group: "B",
    name: "Ruby Cup + Tideblade + Arcane Key",
    ingredients: { rubyCup: 1, tideblade: 1, arcaneKey: 1 },
  },
  {
    id: "b-omit-ruby-cup",
    group: "B",
    name: "Heart of Cleansing + Tideblade + Arcane Key",
    ingredients: { heartOfCleansing: 1, tideblade: 1, arcaneKey: 1 },
  },
  {
    id: "b-omit-tideblade",
    group: "B",
    name: "Ruby Cup + Heart of Cleansing + Arcane Key",
    ingredients: { rubyCup: 1, heartOfCleansing: 1, arcaneKey: 1 },
  },
  {
    id: "b-omit-arcane-key",
    group: "B",
    name: "Ruby Cup + Heart of Cleansing + Tideblade",
    ingredients: { rubyCup: 1, heartOfCleansing: 1, tideblade: 1 },
  },
];

export const CHEST_RECIPES: ChestRecipe[] = [
  ...CHEST_RECIPES_A,
  ...CHEST_RECIPES_B,
];

export const DROP_CHANCE = 0.25;

export const INPUT_MAX = 9999;

export function emptyInventory(): Inventory {
  return Object.fromEntries(ITEMS.map((item) => [item.id, 0])) as Inventory;
}

export function itemsInTier(tier: Tier): Item[] {
  return ITEMS_BY_TIER[tier];
}

export function groupForDrop(id: ItemId): ChestGroup | null {
  if ((DROPS_A as readonly ItemId[]).includes(id)) return "A";
  if ((DROPS_B as readonly ItemId[]).includes(id)) return "B";
  return null;
}

export function recipeIngredientList(
  recipe: Partial<Record<ItemId, number>>,
): { item: Item; qty: number }[] {
  return Object.entries(recipe)
    .filter(([, qty]) => (qty ?? 0) > 0)
    .map(([id, qty]) => ({ item: ITEM_BY_ID[id as ItemId], qty: qty as number }));
}
