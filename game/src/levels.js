// WORD SURGEON levels: the 8 patients of one shift.
// Each level is built by construction: the patient word is grown backwards
// from the cure word by real operations, so every level is solvable, and
// the shortest path (par) is found by breadth-first search at runtime.
// No level is a guess: run the /tmp check to BFS-verify all eight.

export const LEVELS = [
  {
    patient: "PLANT", cure: "PAT", name: "Pete the Plant",
    ailment: "Leaf-itis: his leaves keep growing back",
    time: 75,
    chain: ["PLANT", "PLAT", "PAT"],
  },
  {
    patient: "STONE", cure: "TON", name: "Stan the Stone",
    ailment: "Rock-hard arteries, one heavy sigh",
    time: 70,
    chain: ["STONE", "TONE", "TON"],
  },
  {
    patient: "SHINE", cure: "SING", name: "Shirley Shine",
    ailment: "Stage fright: shines bright, cannot sing",
    time: 65,
    chain: ["SHINE", "SHIN", "SIN", "SING"],
  },
  {
    patient: "BLAME", cure: "LIP", name: "Blake Blame",
    ailment: "Loose lips blame everybody else",
    time: 60,
    chain: ["BLAME", "LAME", "LAMP", "LIMP", "LIP"],
  },
  {
    patient: "CHAIR", cure: "CAT", name: "Charlie Chair",
    ailment: "Sits all day, dreams of being a cat",
    time: 60,
    chain: ["CHAIR", "CHAR", "CAR", "CAT"],
  },
  {
    patient: "GHOST", cure: "HAT", name: "Gus the Ghost",
    ailment: "Haunted haberdashery: a ghost with no hat",
    time: 55,
    chain: ["GHOST", "HOST", "HOT", "HAT"],
  },
  {
    patient: "BRIDE", cure: "BRA", name: "Brenda Bride",
    ailment: "Wedding-day wardrobe emergency",
    time: 55,
    chain: ["BRIDE", "BRIE", "BRAE", "BRA"],
  },
  {
    patient: "BRIDGE", cure: "RIP", name: "Boris Bridge",
    ailment: "A bridge with a broken span",
    time: 50,
    chain: ["BRIDGE", "RIDGE", "RIDE", "RID", "RIP"],
  },
];

/** Total operations in the level's built chain (an upper bound on par). */
export function chainOps(level) {
  return level.chain.length - 1;
}
