import { Width, Height, Depth } from '../bookGeometry';
import { useCoverMaterial } from '../materials/useCoverMaterial';

export function BackCover(){
    const coverMaterial = useCoverMaterial();
    return (
        <mesh position={[Width / 2, 0, -Depth / 2]} material={coverMaterial}>
            <planeGeometry args={[Width, Height]} />
        </mesh>
    );
}