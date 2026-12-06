// textures/coverBinding.js
// Paints a black gradient band along one edge, mimicking the cloth tape that
// wraps from the spine a short distance onto the cover face.
export function drawSpineBinding(ctx, width, height, bandWidthFraction = 0.08, edge = 'left') {
  const bandWidth = width * bandWidthFraction;
  const gradient = edge === 'left'
    ? ctx.createLinearGradient(0, 0, bandWidth * 1.6, 0)
    : ctx.createLinearGradient(width, 0, width - bandWidth * 1.6, 0);

  gradient.addColorStop(0, 'rgba(10, 10, 10, 1)');
  gradient.addColorStop(0.6, 'rgba(10, 10, 10, 0.85)');
  gradient.addColorStop(1, 'rgba(10, 10, 10, 0)'); // feathers into the marble

  ctx.fillStyle = gradient;
  ctx.fillRect(edge === 'left' ? 0 : width - bandWidth * 1.6, 0, bandWidth * 1.6, height);
}