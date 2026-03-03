/**
 * GridRenderer - Procedural anti-aliased grid on XZ plane
 */

import { GPUContext } from '../gpu/GPUContext';
import { ShaderManager } from '../gpu/ShaderManager';
import { Camera3D } from './Camera3D';
import { GRID_SHADER } from '../shaders/grid.wgsl.ts';

export class GridRenderer {
  private pipeline: GPURenderPipeline;
  private uniformBuffer: GPUBuffer;
  private bindGroup: GPUBindGroup;

  constructor(private gpu: GPUContext, shaders: ShaderManager) {
    const device = gpu.device;

    // Uniforms: viewProj(64) + gridColor(16) + gridSpacing(4) + gridThickness(4) + gridFade(4) + pad(4) = 96
    this.uniformBuffer = device.createBuffer({
      size: 96,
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

    const module = shaders.get('grid', GRID_SHADER);

    this.pipeline = device.createRenderPipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
      vertex: {
        module,
        entryPoint: 'vs_main',
      },
      fragment: {
        module,
        entryPoint: 'fs_main',
        targets: [{
          format: gpu.format,
          blend: {
            color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
            alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
          },
        }],
      },
      primitive: { topology: 'triangle-list' },
      depthStencil: {
        format: 'depth24plus',
        depthWriteEnabled: false,
        depthCompare: 'less-equal',
      },
    });
  }

  render(pass: GPURenderPassEncoder, camera: Camera3D): void {
    const data = new Float32Array(24);
    data.set(camera.viewProj, 0);
    // gridColor: subtle dark gray
    data[16] = 0.3; data[17] = 0.3; data[18] = 0.3; data[19] = 0.4;
    data[20] = 1.0;   // gridSpacing
    data[21] = 1.5;   // gridThickness
    data[22] = 150.0;  // gridFade distance
    this.gpu.device.queue.writeBuffer(this.uniformBuffer, 0, data);

    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.bindGroup);
    pass.draw(6);
  }
}
