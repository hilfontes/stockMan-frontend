import type { AdjustmentPoint } from '../types';

/** Pontos agrupados por UN (optgroup). */
export function groupPointsByUnit(points: AdjustmentPoint[]) {
  const groups = new Map<string, { label: string; points: AdjustmentPoint[] }>();
  for (const p of points) {
    const group = groups.get(p.businessUnitId) ?? { label: `${p.businessUnitName} (${p.businessUnitCode})`, points: [] };
    group.points.push(p);
    groups.set(p.businessUnitId, group);
  }
  return [...groups.values()];
}
