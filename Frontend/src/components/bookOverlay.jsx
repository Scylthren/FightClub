import { Html } from "@react-three/drei";
import { Width } from "./geometry/bookGeometry";
import { TocList } from "./paperPages/tocList.jsx";
import { PageContent } from "./paperPages/pageContent.jsx";
import { PAGE_SURFACE_Z } from "./parts/pagePool.jsx";

// Sits just above the top sheet of the page pool so the HTML reads as printed
// on the paper rather than floating over it.
export function BookOverlay({ status, channels, page, pageIndex, loading, onSelectChannel }) {
  if (status === "closed") return null;

  return (
    <Html transform position={[Width / 2, 0, PAGE_SURFACE_Z + 0.005]} distanceFactor={5}>
      {status === "toc" && <TocList channels={channels} onSelect={onSelectChannel} />}
      {status === "page" && <PageContent page={page} pageIndex={pageIndex} loading={loading} />}
    </Html>
  );
}
