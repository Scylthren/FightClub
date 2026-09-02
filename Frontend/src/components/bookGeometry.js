export const Width = 2;
export const Height = 3;
export const Depth = 0.3;

export function useSpineGeometry() {
  const spineCurve = Math.PI / 6;
  const halfSpineCurve = spineCurve / 2;
  const spineRadius = Depth / (2 * Math.sin(spineCurve / 2));
  const spineOffset = spineRadius * Math.cos(spineCurve / 2);
  return { spineCurve, halfSpineCurve, spineRadius, spineOffset };
}


