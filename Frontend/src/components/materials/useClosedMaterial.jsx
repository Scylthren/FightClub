import { useMemo } from "react";
import { usePageMaterial } from "./usePageMaterial";
import { useCoverMaterial } from "./useCoverMaterial";
import { usePageTexture } from "../textures/usePageTexture.js";
import { useDisposable } from "../useDisposable.js";

// BoxGeometry face order: +x, -x, +y, -y, +z, -z.
// Page edges show on +x/+y/-y; the spine side and the two faces hidden
// behind the covers use the plain cover material.
export const useClosedMaterials = () => {
  const paperTexture = useDisposable(usePageTexture());
  const pageMaterial = useDisposable(usePageMaterial(paperTexture));
  const coverMaterial = useDisposable(useCoverMaterial());

  return useMemo(
    () => [pageMaterial, coverMaterial, pageMaterial, pageMaterial, coverMaterial, coverMaterial],
    [pageMaterial, coverMaterial]
  );
}
