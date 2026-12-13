// Tidebound run map: a branching chart of rooms from the shallows (left) to
// the boss at the bottom of the trench (right). Generated once per run from
// the run seed, so a seed always charts the same dive.

export const NODE_TYPES = {
  fight: { icon: "⚔", label: "Fight", color: "#ff7a45" },
  elite: { icon: "★", label: "Elite", color: "#ffd23e" },
  shop: { icon: "◉", label: "Shop", color: "#37d67a" },
  rest: { icon: "☾", label: "Rest", color: "#4db2ff" },
  event: { icon: "?", label: "Mystery", color: "#c792ff" },
  boss: { icon: "☠", label: "BOSS", color: "#ff5d8f" },
};

export const MAP_FLOORS = 13; // floors 1..12 of rooms, then the boss floor

// Build the node graph. Each floor has 3-4 lanes; every node links forward to
// one or two nodes on the next floor in nearby lanes, so paths branch and
// rejoin. The final floor is a single boss node every path must face.
export function generateMap(rng) {
  const nodes = [];
  const byFloor = [];
  let serial = 0;
  for (let floor = 1; floor <= MAP_FLOORS; floor++) {
    const lanes = floor === MAP_FLOORS ? [1] : floor === 1 ? [0, 1, 2] : pickLanes(rng);
    const row = [];
    for (const lane of lanes) {
      const node = {
        id: "n" + serial++,
        floor,
        lane,
        type: nodeTypeFor(rng, floor),
        next: [],
      };
      nodes.push(node);
      row.push(node);
    }
    byFloor.push(row);
  }
  // Link each floor to the next, then repair any orphan so every room is
  // reachable and every path can always continue to the boss.
  for (let f = 0; f < byFloor.length - 1; f++) {
    const here = byFloor[f];
    const there = byFloor[f + 1];
    for (const node of here) {
      const sorted = [...there].sort(
        (a, b) => Math.abs(a.lane - node.lane) - Math.abs(b.lane - node.lane),
      );
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const target of there) {
      const linked = here.some((n) => n.next.includes(target.id));
      if (!linked) {
        const nearest = [...here].sort(
          (a, b) => Math.abs(a.lane - target.lane) - Math.abs(b.lane - target.lane),
        )[0];
        nearest.next.push(target.id);
      }
    }
  }
  return { nodes, byFloor };
}

function pickLanes(rng) {
  const lanes = [0, 1, 2, 3].filter(() => rng.chance(0.78));
  if (lanes.length < 3) return [0, 1, 2, 3].filter((l) => l !== rng.int(0, 3));
  return lanes;
}

function nodeTypeFor(rng, floor) {
  if (floor === MAP_FLOORS) return "boss";
  if (floor === 1) return "fight";
  if (floor === MAP_FLOORS - 1) return rng.chance(0.6) ? "rest" : "fight";
  const roll = rng.next();
  if (floor >= 4 && roll < 0.13) return "elite";
  if (roll < 0.24) return "shop";
  if (roll < 0.38) return "rest";
  if (roll < 0.52) return "event";
  return "fight";
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}
