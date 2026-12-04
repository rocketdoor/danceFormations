import type {Dancer, Frame} from './types'

export function getSelectedDancers(currentFrame: Frame, selectedIds: string[]): Dancer[]{
  return currentFrame.dancers.filter((d) => selectedIds.includes(d.id))
}

export function updateDancer(dancers: Dancer[], id: string, changes: Partial<Dancer>): Dancer[] {
  return dancers.map((d) => (d.id === id ? { ...d, ...changes } : d));
}

export function swapDancers(dancers: Dancer[], idA: string, idB: string): Dancer[] {
  const dancerA = dancers.find((d) => d.id === idA)!;
  const dancerB = dancers.find((d) => d.id === idB)!;
  return dancers.map((d) => {
    if (d.id == idA) return { ...d, x: dancerB.x, y: dancerB.y };
    else if (d.id == idB) return { ...d, x: dancerA.x, y: dancerA.y };
    else return d;
  })
}

export function swapDancerIdentities(dancers: Dancer[], idA: string, idB: string): Dancer[] {
  const dancerA = dancers.find((d) => d.id === idA)!;
  const dancerB = dancers.find((d) => d.id === idB)!;
  return dancers.map((d) => {
    if (d.id === idA) return { ...dancerB, id: idA };
    if (d.id === idB) return { ...dancerA, id: idB };
    return d;
  });
}

export function cloneDancersToNewFrame(dancers: Dancer[]): Dancer[] {
  return dancers.map((d) => {
    return { ...d, pathToNext: undefined }
  })
}

export function mergeDancersById(allDancers: Dancer[], updatedDancers: Dancer[]): Dancer[]
{
  return allDancers.map((d) => {
   const updated = updatedDancers.find((u) => u.id === d.id);
   return updated ?? d;
  })
}

export function transposeDancers(dancers: Dancer[], areaWidth: number, areaHeight: number)
{
  const uppermost = Math.min(...dancers.map((d) => d.y))
  const downmost = Math.max(...dancers.map((d) => d.y))
  const leftmost = Math.min(...dancers.map((d) => d.x))
  const rightmost = Math.max(...dancers.map((d) => d.x))
  const width = rightmost - leftmost
  const height = downmost - uppermost
  const scaleX = Math.min(1, (areaWidth/width))
  const scaledWidth = width*scaleX
  const scaleY = Math.min(1, (areaHeight/height))
  const scaledHeight = height*scaleY

  const transposedDancers = dancers.map((d) => ({id:d.id, x: (d.x-leftmost) * scaleX + (areaWidth-scaledWidth)/2, y: ((d.y-uppermost)) * scaleY + (areaHeight-scaledHeight)/2, color: d.color}))
  return transposedDancers
}