// Grid shader - anti-aliased grid lines on XZ plane via fwidth

struct Uniforms {
  viewProj: mat4x4<f32>,
  gridColor: vec4<f32>,
  gridSpacing: f32,
  gridThickness: f32,
  gridFade: f32,
  _pad: f32,
};

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) worldPos: vec2<f32>,
  @location(1) dist: f32,
};

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

// Fullscreen quad - 6 vertices covering a large ground plane
const positions = array<vec2<f32>, 6>(
  vec2<f32>(-1.0, -1.0),
  vec2<f32>( 1.0, -1.0),
  vec2<f32>( 1.0,  1.0),
  vec2<f32>(-1.0, -1.0),
  vec2<f32>( 1.0,  1.0),
  vec2<f32>(-1.0,  1.0),
);

const GRID_EXTENT: f32 = 200.0;

@vertex
fn vs_main(@builtin(vertex_index) vi: u32) -> VertexOutput {
  var out: VertexOutput;

  let pos2d = positions[vi] * GRID_EXTENT;
  let worldPos = vec3<f32>(pos2d.x, 0.0, pos2d.y);

  out.position = uniforms.viewProj * vec4<f32>(worldPos, 1.0);
  out.worldPos = pos2d;
  out.dist = length(pos2d);

  return out;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {
  let spacing = uniforms.gridSpacing;
  let coord = in.worldPos / spacing;
  let grid = abs(fract(coord - 0.5) - 0.5);
  let lineWidth = fwidth(coord) * uniforms.gridThickness;
  let line = smoothstep(vec2<f32>(0.0), lineWidth, grid);
  let gridAlpha = 1.0 - min(line.x, line.y);

  // Distance fade
  let fade = 1.0 - smoothstep(uniforms.gridFade * 0.5, uniforms.gridFade, in.dist);

  let alpha = gridAlpha * fade * uniforms.gridColor.a;
  if (alpha < 0.01) {
    discard;
  }

  return vec4<f32>(uniforms.gridColor.rgb, alpha);
}
