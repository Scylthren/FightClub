import { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Width, Height, CoverCornerRadius } from '../geometry/bookGeometry.js';
import { createRoundedCoverShape } from '../geometry/roundedCoverShape.js';
import { applyPlanarUVs } from '../geometry/applyPlanarUVs.js';
import { createPageTexture } from '../textures/usePageTexture.js';
import { useDisposable } from '../useDisposable.js';

// Paper glued to the inside of the front cover. The extruded cover's inner
// face shares the outer face's planar UVs, so without this the front label
// shows through mirrored when the book is open. The sheet faces +z like the
// cover's shape. On the front cover we only ever see it from behind (from the
// pages' side), so it renders BackSide by default; the back cover's endpaper
// faces the reader directly and passes FrontSide.
export function Endpaper({ position, side = THREE.BackSide }) {
  const { gl } = useThree();
  const texture = useDisposable(useMemo(() => createPageTexture(gl), [gl]));
  const material = useDisposable(useMemo(
    () => new THREE.MeshStandardMaterial({
      map: texture,
      color: '#ece4d3',
      roughness: 1,
      side,
    }),
    [texture, side]
  ));
  const geometry = useDisposable(useMemo(() => {
    const geo = new THREE.ShapeGeometry(
      createRoundedCoverShape(Width, Height, CoverCornerRadius, 'left'),
      12
    );
    return applyPlanarUVs(geo, Width, Height);
  }, []));

  return <mesh position={position} geometry={geometry} material={material} />;
}
