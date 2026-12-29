// A hole broken through the roof of a cave, as one piece of rock: the roof opens up to a rough rim, and from the very same rim the
// wall of the shaft goes up. So there is no gap and no edge as thin as paper. Plain arrays, no drawing here.

// Takes the triangles of the roof away inside the rim. rim(angle) is the radius of the opening round (cx, cz); only what lies higher
// than minY is roof. The points of the kept triangles that fall inside are drawn out to the rim (positions is changed).
// Gives the kept triangles and the edges of the rim, each turned as its triangle runs.
export function openRoof(positions, index, { cx, cz, rim, minY }) {
  const inside = new Uint8Array(positions.length / 3);
  for (let i = 0; i < inside.length; i++) {
    const dx = positions[i * 3] - cx, dz = positions[i * 3 + 2] - cz;
    if (positions[i * 3 + 1] > minY && Math.hypot(dx, dz) < rim(Math.atan2(dz, dx))) inside[i] = 1;
  }
  const kept = [];
  for (let t = 0; t < index.length; t += 3) if (!(inside[index[t]] && inside[index[t + 1]] && inside[index[t + 2]])) kept.push(index[t], index[t + 1], index[t + 2]);
  for (let i = 0; i < inside.length; i++) {
    if (!inside[i]) continue;
    const angle = Math.atan2(positions[i * 3 + 2] - cz, positions[i * 3] - cx), r = rim(angle);
    positions[i * 3] = cx + Math.cos(angle) * r;
    positions[i * 3 + 2] = cz + Math.sin(angle) * r;
  }
  const edges = new Map();
  for (let t = 0; t < kept.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const a = kept[t + k], b = kept[t + ((k + 1) % 3)];
      if (inside[a] && inside[b]) edges.set(`${a} ${b}`, [a, b]);
    }
  }
  const open = [...edges.values()].filter(([a, b]) => !edges.has(`${b} ${a}`));
  return { index: kept, edges: open };
}
