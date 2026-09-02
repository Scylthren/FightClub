import { useMemo } from "react";
import { usePageMaterial } from "./usePageMaterial";
import { useCoverMaterial } from "./useCoverMaterial";
import { usePageTexture } from "../textures/usePageTexture.js";



export const useClosedMaterials = () => {
  const paperTexture = usePageTexture();
  const pageMaterial = usePageMaterial(paperTexture);
  const coverMaterial = useCoverMaterial();
  
  return useMemo(
    () => [pageMaterial, coverMaterial, pageMaterial, pageMaterial, coverMaterial, coverMaterial],
    [pageMaterial, coverMaterial]
  );
}