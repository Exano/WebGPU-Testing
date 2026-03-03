/**
 * BoxRenderer - Instanced box draw with per-instance color and transform
 * Instance data: [posX, posY, posZ, scaleX, scaleY, scaleZ, r, g, b, a] = 10 floats
 */

import { GPUContext } from '../gpu/GPUContext';
import { ShaderManager } from '../gpu/ShaderManager';
import { Camera3D } from './Camera3D';
import { BOX_SHADER } from '../shaders/box.wgsl.ts';

const INSTANCE_FLOATS = 10;
const MAX_INSTANCES = 16384;

// Unit cube: 36 verts (6 faces * 2 tris * 3 verts), centered at origin
// Each vertex: position(3) + normal(3)
const CUBE_VERTS = new Float32Array([
  // Front face (z+)
  -0.5, -0.5,  0.5,   0, 0, 1,    0.5, -0.5,  0.5,   0, 0, 1,    0.5,  0.5,  0.5,   0, 0, 1,
  -0.5, -0.5,  0.5,   0, 0, 1,    0.5,  0.5,  0.5,   0, 0, 1,   -0.5,  0.5,  0.5,   0, 0, 1,
  // Back face (z-)
   0.5, -0.5, -0.5,   0, 0,-1,   -0.5, -0.5, -0.5,   0, 0,-1,   -0.5,  0.5, -0.5,   0, 0,-1,
   0.5, -0.5, -0.5,   0, 0,-1,   -0.5,  0.5, -0.5,   0, 0,-1,    0.5,  0.5, -0.5,   0, 0,-1,
  // Top face (y+)
  -0.5,  0.5,  0.5,   0, 1, 0,    0.5,  0.5,  0.5,   0, 1, 0,    0.5,  0.5, -0.5,   0, 1, 0,
  -0.5,  0.5,  0.5,   0, 1, 0,    0.5,  0.5, -0.5,   0, 1, 0,   -0.5,  0.5, -0.5,   0, 1, 0,
  // Bottom face (y-)
  -0.5, -0.5, -0.5,   0,-1, 0,    0.5, -0.5, -0.5,   0,-1, 0,    0.5, -0.5,  0.5,   0,-1, 0,
  -0.5, -0.5, -0.5,   0,-1, 0,    0.5, -0.5,  0.5,   0,-1, 0,   -0.5, -0.5,  0.5,   0,-1, 0,
  // Right face (x+)
   0.5, -0.5,  0.5,   1, 0, 0,    0.5, -0.5, -0.5,   1, 0, 0,    0.5,  0.5, -0.5,   1, 0, 0,
   0.5, -0.5,  0.5,   1, 0, 0,    0.5,  0.5, -0.5,   1, 0, 0,    0.5,  0.5,  0.5,   1, 0, 0,
  // Left face (x-)
  -0.5, -0.5, -0.5,  -1, 0, 0,   -0.5, -0.5,  0.5,  -1, 0, 0,   -0.5,  0.5,  0.5,  -1, 0, 0,
  -0.5, -0.5, -0.5,  -1, 0, 0,   -0.5,  0.5,  0.5,  -1, 0, 0,   -0.5,  0.5, -0.5,  -1, 0, 0,
]);

export class BoxRenderer {
  private pipeline: GPURenderPipeline;
  private vertexBuffer: GPUBuffer;
  private instanceBuffer: GPUBuffer;
  private uniformBuffer: GPUBuffer;
  private bindGroup: GPUBindGroup;
  private instanceData: Float32Array;
  instanceCount = 0;

  constructor(private gpu: GPUContext, shaders: ShaderManager) {
    const device = gpu.device;

    // Vertex buffer for cube geometry
    this.vertexBuffer = device.createBuffer({
      size: CUBE_VERTS.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(this.vertexBuffer, 0, CUBE_VERTS);

    // Instance buffer
    this.instanceData = new Float32Array(MAX_INSTANCES * INSTANCE_FLOATS);
    this.instanceBuffer = device.createBuffer({
      size: this.instanceData.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });

    // Uniform buffer: viewProj(64) + lightDirAndAmbient(16) = 80 bytes
    this.uniformBuffer = device.createBuffer({
      size: 80,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    const bindGroupLayout = device.createBindGroupLayout({
      entries: [{
        binding: 0,
        visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
        buffer: { type: 'uniform' },
      }],
    });

    this.bindGroup = device.createBindGroup({
      layout: bindGroupLayout,
      entries: [{ binding: 0, resource: { buffer: this.uniformBuffer } }],
    });

    const module = shaders.get('box', BOX_SHADER);

    this.pipeline = device.createRenderPipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
      vertex: {
        module,
        entryPoint: 'vs_main',
        buffers: [
          // Vertex buffer: position + normal
          {
            arrayStride: 24,
            stepMode: 'vertex',
            attributes: [
              { shaderLocation: 0, offset: 0, format: 'float32x3' },  // position
              { shaderLocation: 1, offset: 12, format: 'float32x3' }, // normal
            ],
          },
          // Instance buffer: 10 floats
          {
            arrayStride: INSTANCE_FLOATS * 4,
            stepMode: 'instance',
            attributes: [
              { shaderLocation: 3, offset: 0, format: 'float32' },   // posX
              { shaderLocation: 4, offset: 4, format: 'float32' },   // posY
              { shaderLocation: 5, offset: 8, format: 'float32' },   // posZ
              { shaderLocation: 6, offset: 12, format: 'float32' },  // scaleX
              { shaderLocation: 7, offset: 16, format: 'float32' },  // scaleY
              { shaderLocation: 8, offset: 20, format: 'float32' },  // scaleZ
              { shaderLocation: 9, offset: 24, format: 'float32' },  // r
              { shaderLocation: 10, offset: 28, format: 'float32' }, // g
              { shaderLocation: 11, offset: 32, format: 'float32' }, // b
              { shaderLocation: 12, offset: 36, format: 'float32' }, // a
            ],
          },
        ],
      },
      fragment: {
        module,
        entryPoint: 'fs_main',
        targets: [{ format: gpu.format }],
      },
      primitive: {
        topology: 'triangle-list',
        cullMode: 'back',
      },
      depthStencil: {
        format: 'depth24plus',
        depthWriteEnabled: true,
        depthCompare: 'less',
      },
    });
  }

  /**
   * Set instance at index. Returns new count.
   */
  setInstance(index: number, x: number, y: number, z: number,
              sx: number, sy: number, sz: number,
              r: number, g: number, b: number, a: number): void {
    const off = index * INSTANCE_FLOATS;
    this.instanceData[off] = x;
    this.instanceData[off + 1] = y;
    this.instanceData[off + 2] = z;
    this.instanceData[off + 3] = sx;
    this.instanceData[off + 4] = sy;
    this.instanceData[off + 5] = sz;
    this.instanceData[off + 6] = r;
    this.instanceData[off + 7] = g;
    this.instanceData[off + 8] = b;
    this.instanceData[off + 9] = a;
  }

  render(pass: GPURenderPassEncoder, camera: Camera3D): void {
    if (this.instanceCount === 0) return;

    // Upload instance data
    const bytes = this.instanceCount * INSTANCE_FLOATS * 4;
    this.gpu.device.queue.writeBuffer(this.instanceBuffer, 0, this.instanceData, 0, this.instanceCount * INSTANCE_FLOATS);

    // Upload uniforms (20 floats = 80 bytes)
    const uniformData = new Float32Array(20);
    uniformData.set(camera.viewProj, 0);          // viewProj at offset 0
    uniformData[16] = 0.3; uniformData[17] = 0.8; uniformData[18] = 0.5; // lightDir xyz
    uniformData[19] = 0.3;                         // ambient (w)
    this.gpu.device.queue.writeBuffer(this.uniformBuffer, 0, uniformData);

    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.bindGroup);
    pass.setVertexBuffer(0, this.vertexBuffer);
    pass.setVertexBuffer(1, this.instanceBuffer);
    pass.draw(36, this.instanceCount);
  }
}
