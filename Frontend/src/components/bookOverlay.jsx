import { Html } from "@react-three/drei";
import { Width, Depth } from "./bookGeometry";
import { CoverText } from "./paperPages/coverText.jsx";
import { TocList } from "./paperPages/tocList.jsx";
import { PageContent } from "./paperPages/pageContent.jsx";

export function BookOverlay({ status, channel, channels, pageIndex, dispatch, occludeRef }) {
  return (
    <Html
      transform
      position={[Width / 2, 0, Depth / 2 + 0.01]}
      distanceFactor={5}
      occlude={occludeRef ? [occludeRef] : undefined}
    >
      {status === "closed" && <CoverText title={channel?.name} />}
      {status === "toc" && (
        <TocList
          channels={channels}
          onSelect={(id) => dispatch({ type: "OPEN_PAGE", channelId: id, pageIndex: 0 })}
        />
      )}
      {status === "page" && (
        <PageContent
          page={channel?.pages?.[pageIndex]}
          onNext={() => dispatch({ type: "OPEN_PAGE", channelId: channel.id, pageIndex: pageIndex + 1 })}
          onPrev={() => dispatch({ type: "OPEN_PAGE", channelId: channel.id, pageIndex: pageIndex - 1 })}
        />
      )}
    </Html>
  );
}