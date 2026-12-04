import {
  CHEST_RECIPES,
  CRAFT_RECIPES,
  DROP_CHANCE,
  DROPS_A,
  DROPS_B,
  ITEM_BY_ID,
  ITEMS,
  type ChestGroup,
  type Inventory,
  type ItemId,
  type ChestRecipe,
} from "../data/recipes.ts";

export type Preference = "none" | ItemId;

export type CraftStep = {
  itemId: ItemId;
  name: string;
  count: number;
  ingredients: { name: string; qty: number }[];
};

export type ChestPlan = {
  recipe: ChestRecipe;
  count: number;
};

export type ExpectedDrop = {
  itemId: ItemId;
  name: string;
  group: ChestGroup;
  expected: number;
};

export type SolveResult = {
  chestsA: number;
  chestsB: number;
  totalChests: number;
  chestPlans: ChestPlan[];
  crafts: CraftStep[];
  leftover: Inventory;
  expectedDrops: ExpectedDrop[];
};

const ITEM_IDS = ITEMS.map((item) => item.id);
const INDEX: Record<ItemId, number> = Object.fromEntries(
  ITEM_IDS.map((id, index) => [id, index]),
) as Record<ItemId, number>;
const ITEM_COUNT = ITEM_IDS.length;

const COMMON_IDS: ItemId[] = ["bronzeDagger", "stoneHammer", "boneSaw"];
const RARE_IDS: ItemId[] = [
  "puppetDoll",
  "beastTotem",
  "assemblyFlag",
  "tribalGoblet",
  "boneScepter",
  "mithrilAxe",
];
const LEGENDARY_IDS: ItemId[] = [
  "broadsword",
  "buckler",
  "dragonSeal",
  "memorialSlate",
  "rubyCup",
  "heartOfCleansing",
  "tideblade",
  "arcaneKey",
];
const BASE_IDS: ItemId[] = ["bronzeMirror", "beastBone", "limestone"];

type Vec = Int32Array;

function toVec(owned: Inventory): Vec {
  const vec = new Int32Array(ITEM_COUNT);
  for (const id of ITEM_IDS) {
    const value = owned[id] ?? 0;
    vec[INDEX[id]] = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  }
  return vec;
}

function fromVec(vec: Vec): Inventory {
  const owned = {} as Inventory;
  for (const id of ITEM_IDS) {
    owned[id] = vec[INDEX[id]];
  }
  return owned;
}

function clone8(values: number[]): number[] {
  return [
    values[0],
    values[1],
    values[2],
    values[3],
    values[4],
    values[5],
    values[6],
    values[7],
  ];
}

function sumA(values: number[]): number {
  return values[0] + values[1] + values[2] + values[3];
}

function sumB(values: number[]): number {
  return values[4] + values[5] + values[6] + values[7];
}

type EvalOk = {
  feasible: true;
  leftover: Vec;
  craft: Vec;
};

type EvalFail = { feasible: false };

function evaluate(owned: Vec, chestCounts: number[]): EvalOk | EvalFail {
  const leftover = owned.slice() as Vec;
  const craft = new Int32Array(ITEM_COUNT);

  const usedLeg = new Int32Array(ITEM_COUNT);
  for (let i = 0; i < CHEST_RECIPES.length; i += 1) {
    const n = chestCounts[i];
    if (n <= 0) continue;
    const ingredients = CHEST_RECIPES[i].ingredients;
    for (const [id, qty] of Object.entries(ingredients)) {
      usedLeg[INDEX[id as ItemId]] += n * (qty ?? 0);
    }
  }

  for (const id of LEGENDARY_IDS) {
    const idx = INDEX[id];
    const used = usedLeg[idx];
    const have = leftover[idx];
    if (used > have) {
      craft[idx] = used - have;
      leftover[idx] = 0;
    } else {
      leftover[idx] = have - used;
    }
  }

  const neededRare = new Int32Array(ITEM_COUNT);
  for (const id of LEGENDARY_IDS) {
    const made = craft[INDEX[id]];
    if (made <= 0) continue;
    const recipe = CRAFT_RECIPES[id];
    if (!recipe) continue;
    for (const [ing, qty] of Object.entries(recipe)) {
      neededRare[INDEX[ing as ItemId]] += made * (qty ?? 0);
    }
  }

  for (const id of RARE_IDS) {
    const idx = INDEX[id];
    const used = neededRare[idx];
    const have = leftover[idx];
    if (used > have) {
      craft[idx] = used - have;
      leftover[idx] = 0;
    } else {
      leftover[idx] = have - used;
    }
  }

  const neededCommon = new Int32Array(ITEM_COUNT);
  for (const id of RARE_IDS) {
    const made = craft[INDEX[id]];
    if (made <= 0) continue;
    const recipe = CRAFT_RECIPES[id];
    if (!recipe) continue;
    for (const [ing, qty] of Object.entries(recipe)) {
      neededCommon[INDEX[ing as ItemId]] += made * (qty ?? 0);
    }
  }

  for (const id of COMMON_IDS) {
    const idx = INDEX[id];
    const used = neededCommon[idx];
    const have = leftover[idx];
    if (used > have) {
      craft[idx] = used - have;
      leftover[idx] = 0;
    } else {
      leftover[idx] = have - used;
    }
  }

  const neededBase = new Int32Array(ITEM_COUNT);
  for (const id of COMMON_IDS) {
    const made = craft[INDEX[id]];
    if (made <= 0) continue;
    const recipe = CRAFT_RECIPES[id];
    if (!recipe) continue;
    for (const [ing, qty] of Object.entries(recipe)) {
      neededBase[INDEX[ing as ItemId]] += made * (qty ?? 0);
    }
  }

  for (const id of BASE_IDS) {
    const idx = INDEX[id];
    const used = neededBase[idx];
    const have = leftover[idx];
    if (used > have) return { feasible: false };
    leftover[idx] = have - used;
  }

  return { feasible: true, leftover, craft };
}

function isFeasible(owned: Vec, chestCounts: number[]): boolean {
  return evaluate(owned, chestCounts).feasible;
}

function isolatedMax(owned: Vec, recipeIndex: number): number {
  let lo = 0;
  let hi = 1;
  const counts = [0, 0, 0, 0, 0, 0, 0, 0];
  while (true) {
    counts[recipeIndex] = hi;
    if (!isFeasible(owned, counts)) break;
    if (hi >= 1_000_000) break;
    lo = hi;
    hi *= 2;
  }
  while (lo < hi) {
    const mid = lo + Math.ceil((hi - lo) / 2);
    counts[recipeIndex] = mid;
    if (isFeasible(owned, counts)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function constructPoint(
  low: number[],
  high: number[],
  targetA: number,
  targetB: number,
): number[] {
  const point = clone8(low);
  let needA = targetA - sumA(point);
  for (let i = 0; i < 4 && needA > 0; i += 1) {
    const add = Math.min(needA, high[i] - point[i]);
    point[i] += add;
    needA -= add;
  }
  let needB = targetB - sumB(point);
  for (let i = 4; i < 8 && needB > 0; i += 1) {
    const add = Math.min(needB, high[i] - point[i]);
    point[i] += add;
    needB -= add;
  }
  return point;
}

function existsCounts(
  owned: Vec,
  targetA: number,
  targetB: number,
  isolated: number[],
): number[] | null {
  const low = [0, 0, 0, 0, 0, 0, 0, 0];
  const high = [
    Math.min(targetA, isolated[0]),
    Math.min(targetA, isolated[1]),
    Math.min(targetA, isolated[2]),
    Math.min(targetA, isolated[3]),
    Math.min(targetB, isolated[4]),
    Math.min(targetB, isolated[5]),
    Math.min(targetB, isolated[6]),
    Math.min(targetB, isolated[7]),
  ];

  const search = (curLow: number[], curHigh: number[]): number[] | null => {
    if (sumA(curLow) > targetA || sumA(curHigh) < targetA) return null;
    if (sumB(curLow) > targetB || sumB(curHigh) < targetB) return null;
    if (!isFeasible(owned, curLow)) return null;

    const same = curLow.every((value, index) => value === curHigh[index]);
    if (same) {
      return sumA(curLow) === targetA && sumB(curLow) === targetB ? curLow : null;
    }

    if (isFeasible(owned, curHigh)) {
      return constructPoint(curLow, curHigh, targetA, targetB);
    }

    let splitAt = 0;
    let gap = -1;
    for (let i = 0; i < 8; i += 1) {
      const size = curHigh[i] - curLow[i];
      if (size > gap) {
        gap = size;
        splitAt = i;
      }
    }
    const mid = Math.floor((curLow[splitAt] + curHigh[splitAt]) / 2);
    const leftHigh = clone8(curHigh);
    leftHigh[splitAt] = mid;
    const left = search(curLow, leftHigh);
    if (left) return left;
    const rightLow = clone8(curLow);
    rightLow[splitAt] = mid + 1;
    return search(rightLow, curHigh);
  };

  return search(low, high);
}

function maxChestsForTargets(
  owned: Vec,
  mode: "preferA" | "preferB" | "total",
): { a: number; b: number; counts: number[] } {
  const isolated = CHEST_RECIPES.map((_, index) => isolatedMax(owned, index));
  const maxABound = isolated[0] + isolated[1] + isolated[2] + isolated[3];
  const maxBBound = isolated[4] + isolated[5] + isolated[6] + isolated[7];
  const exists = (targetA: number, targetB: number) =>
    existsCounts(owned, targetA, targetB, isolated);

  const binaryMax = (
    lo: number,
    hi: number,
    can: (mid: number) => boolean,
  ): number => {
    let best = lo;
    while (lo <= hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (can(mid)) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return best;
  };

  if (mode === "preferA") {
    const a = binaryMax(0, maxABound, (mid) => exists(mid, 0) !== null);
    const b = binaryMax(0, maxBBound, (mid) => exists(a, mid) !== null);
    const counts = exists(a, b) ?? [0, 0, 0, 0, 0, 0, 0, 0];
    return { a, b, counts };
  }

  if (mode === "preferB") {
    const b = binaryMax(0, maxBBound, (mid) => exists(0, mid) !== null);
    const a = binaryMax(0, maxABound, (mid) => exists(mid, b) !== null);
    const counts = exists(a, b) ?? [0, 0, 0, 0, 0, 0, 0, 0];
    return { a, b, counts };
  }

  const total = binaryMax(0, maxABound + maxBBound, (mid) => {
    const aLo = Math.max(0, mid - maxBBound);
    const aHi = Math.min(mid, maxABound);
    for (let a = aLo; a <= aHi; a += 1) {
      if (exists(a, mid - a) !== null) return true;
    }
    return false;
  });

  let bestA = 0;
  let bestB = total;
  for (let a = Math.max(0, total - maxBBound); a <= Math.min(total, maxABound); a += 1) {
    const b = total - a;
    if (exists(a, b) !== null) {
      bestA = a;
      bestB = b;
      break;
    }
  }
  const counts = exists(bestA, bestB) ?? [0, 0, 0, 0, 0, 0, 0, 0];
  return { a: bestA, b: bestB, counts };
}

function craftStepsFrom(craft: Vec): CraftStep[] {
  const order: ItemId[] = [...COMMON_IDS, ...RARE_IDS, ...LEGENDARY_IDS];
  const steps: CraftStep[] = [];
  for (const id of order) {
    const count = craft[INDEX[id]];
    if (count <= 0) continue;
    const recipe = CRAFT_RECIPES[id] ?? {};
    steps.push({
      itemId: id,
      name: ITEM_BY_ID[id].name,
      count,
      ingredients: Object.entries(recipe).map(([ing, qty]) => ({
        name: ITEM_BY_ID[ing as ItemId].name,
        qty: (qty ?? 0) * count,
      })),
    });
  }
  return steps;
}

function expectedDrops(chestsA: number, chestsB: number): ExpectedDrop[] {
  const drops: ExpectedDrop[] = [];
  for (const id of DROPS_A) {
    drops.push({
      itemId: id,
      name: ITEM_BY_ID[id].name,
      group: "A",
      expected: chestsA * DROP_CHANCE,
    });
  }
  for (const id of DROPS_B) {
    drops.push({
      itemId: id,
      name: ITEM_BY_ID[id].name,
      group: "B",
      expected: chestsB * DROP_CHANCE,
    });
  }
  return drops;
}

export function packChests(counts: number[]): number {
  const total = counts.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return 0;
  const max = Math.max(...counts);
  return Math.min(Math.floor(total / 3), total - max);
}

export function solve(ownedInput: Inventory, preference: Preference): SolveResult {
  const owned = toVec(ownedInput);
  const preferredGroup =
    preference === "none"
      ? null
      : (DROPS_A as readonly ItemId[]).includes(preference)
        ? "A"
        : (DROPS_B as readonly ItemId[]).includes(preference)
          ? "B"
          : null;

  const mode =
    preferredGroup === "A"
      ? "preferA"
      : preferredGroup === "B"
        ? "preferB"
        : "total";

  const { a, b, counts } = maxChestsForTargets(owned, mode);
  const evaluated = evaluate(owned, counts);
  if (!evaluated.feasible) {
    return {
      chestsA: 0,
      chestsB: 0,
      totalChests: 0,
      chestPlans: [],
      crafts: [],
      leftover: fromVec(owned),
      expectedDrops: expectedDrops(0, 0),
    };
  }

  const chestPlans: ChestPlan[] = [];
  for (let i = 0; i < CHEST_RECIPES.length; i += 1) {
    if (counts[i] > 0) {
      chestPlans.push({ recipe: CHEST_RECIPES[i], count: counts[i] });
    }
  }

  return {
    chestsA: a,
    chestsB: b,
    totalChests: a + b,
    chestPlans,
    crafts: craftStepsFrom(evaluated.craft),
    leftover: fromVec(evaluated.leftover),
    expectedDrops: expectedDrops(a, b),
  };
}
