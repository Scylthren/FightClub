import { Width, Height } from '../geometry/bookGeometry';
import { useClosedMaterials } from '../materials/useClosedMaterial.jsx';


export function ClosedPage() {
    const boxMaterials = useClosedMaterials();
    return (
      <mesh position={[Width / 2, 0, 0]} material={boxMaterials}>
        <boxGeometry args={[Width - 0.2, Height - 0.15, .28]} />
      </mesh>
    );
}