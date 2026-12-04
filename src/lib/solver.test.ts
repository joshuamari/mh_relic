import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyInventory, type Inventory, type ItemId } from "../data/recipes.ts";
import { packChests, solve } from "./solver.ts";

function inv(partial: Partial<Record<ItemId, number>>): Inventory {
  return { ...emptyInventory(), ...partial };
}

describe("packChests", () => {
  it("needs three of four types", () => {
    assert.equal(packChests([3, 0, 0, 0]), 0);
    assert.equal(packChests([1, 1, 1, 0]), 1);
    assert.equal(packChests([2, 2, 2, 0]), 2);
    assert.equal(packChests([3, 3, 3, 3]), 4);
  });
});

describe("solve", () => {
  it("returns no chests when inventory is empty", () => {
    const result = solve(emptyInventory(), "none");
    assert.equal(result.totalChests, 0);
    assert.equal(result.chestsA, 0);
    assert.equal(result.chestsB, 0);
  });

  it("opens one Group A chest from three matching legendaries", () => {
    const result = solve(
      inv({ broadsword: 1, dragonSeal: 1, memorialSlate: 1 }),
      "none",
    );
    assert.equal(result.chestsA, 1);
    assert.equal(result.chestsB, 0);
    assert.deepEqual(result.crafts, []);
    assert.equal(result.chestPlans.length, 1);
    assert.equal(result.chestPlans[0].recipe.id, "a-omit-buckler");
    assert.equal(
      result.expectedDrops.find((drop) => drop.itemId === "nightTwinblades")?.expected,
      0.25,
    );
  });

  it("opens one Group B chest from three matching legendaries", () => {
    const result = solve(
      inv({ rubyCup: 1, tideblade: 1, arcaneKey: 1 }),
      "none",
    );
    assert.equal(result.chestsB, 1);
    assert.equal(result.chestsA, 0);
    assert.deepEqual(result.crafts, []);
  });

  it("packs four owned Group A legendaries into one chest", () => {
    const result = solve(
      inv({ broadsword: 1, buckler: 1, dragonSeal: 1, memorialSlate: 1 }),
      "none",
    );
    assert.equal(result.chestsA, 1);
    assert.equal(result.totalChests, 1);
  });

  it("does not recraft an owned legendary", () => {
    const result = solve(
      inv({
        broadsword: 1,
        puppetDoll: 1,
        tribalGoblet: 2,
        mithrilAxe: 1,
        beastTotem: 1,
        assemblyFlag: 1,
      }),
      "none",
    );
    assert.equal(result.chestsA, 1);
    assert.equal(result.crafts.some((step) => step.itemId === "broadsword"), false);
    assert.equal(result.crafts.some((step) => step.itemId === "dragonSeal"), true);
    assert.equal(result.crafts.some((step) => step.itemId === "memorialSlate"), true);
  });

  it("crafts a Group A chest from base materials", () => {
    const result = solve(
      inv({ bronzeMirror: 46, beastBone: 58, limestone: 58 }),
      "none",
    );
    assert.equal(result.chestsA, 1);
    assert.equal(result.chestsB, 0);
    assert.equal(result.crafts.some((step) => step.itemId === "bronzeDagger"), true);
  });

  it("uses a preferred group before leftover materials", () => {
    const stock = inv({
      puppetDoll: 2,
      beastTotem: 2,
      tribalGoblet: 3,
      mithrilAxe: 1,
      assemblyFlag: 1,
      boneScepter: 3,
    });

    const preferA = solve(stock, "nightTwinblades");
    const preferB = solve(stock, "bootsOfHaste");

    assert.equal(preferA.chestsA, 1);
    assert.equal(preferA.chestsB, 0);
    assert.equal(preferB.chestsB, 1);
    assert.equal(preferB.chestsA, 0);
  });

  it("treats any Group A drop preference as the same plan", () => {
    const stock = inv({
      broadsword: 2,
      buckler: 2,
      dragonSeal: 2,
      memorialSlate: 2,
    });
    const first = solve(stock, "nightTwinblades");
    const second = solve(stock, "chargeShield");
    assert.equal(first.chestsA, second.chestsA);
    assert.equal(first.chestsB, second.chestsB);
    assert.equal(first.totalChests, 2);
  });
});
