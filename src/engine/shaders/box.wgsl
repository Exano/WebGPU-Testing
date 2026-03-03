// Box shader - instanced 3D boxes with directional lighting

struct Uniforms {
  viewProj: mat4x4<f32>,
  lightDir: vec3<f32>,
  _pad: f32,
  ambient: f32,
  _pad2: vec3<f32>,
};

struct Instance {
  @location(3) posX: f32,
  @location(4) posY: f32,
  @location(5) posZ: f32,
  @location(6) scaleX: f32,
  @location(7) scaleY: f32,
  @location(8) scaleZ: f32,
  @location(9) colorR: f32,
  @location(10) colorG: f32,
  @location(11) colorB: f32,
  @location(12) colorA: f32,
};

struct VertexInput {
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
};

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) normal: vec3<f32>,
};

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

@vertex
fn vs_main(vert: VertexInput, inst: Instance) -> VertexOutput {
  var out: VertexOutput;

  let worldPos = vec3<f32>(
    vert.position.x * inst.scaleX + inst.posX,
    vert.position.y * inst.scaleY + inst.posY,
    vert.position.z * inst.scaleZ + inst.posZ,
  );

  out.position = uniforms.viewProj * vec4<f32>(worldPos, 1.0);
  out.color = vec4<f32>(inst.colorR, inst.colorG, inst.colorB, inst.colorA);
  out.normal = vert.normal;

  return out;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {
  let lightDir = normalize(uniforms.lightDir);
  let ndotl = max(dot(in.normal, lightDir), 0.0);
  let lighting = uniforms.ambient + (1.0 - uniforms.ambient) * ndotl;
  return vec4<f32>(in.color.rgb * lighting, in.color.a);
}
