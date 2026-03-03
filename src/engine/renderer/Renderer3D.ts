/**
 * Renderer3D - Main render loop: clears, draws grid, boxes, tracks stats
 */

import { GPUContext } from '../gpu/GPUContext';
import { ShaderManager } from '../gpu/ShaderManager';
import { Camera3D } from './Camera3D';
import { BoxRenderer } from './BoxRenderer';
import { GridRenderer } from './GridRenderer';

export interface RenderStats {
  drawCalls: number;
  instances: number;
  fps: number;
  frameTime: number;
}

export class Renderer3D {
  readonly gpu: GPUContext;
  readonly shaders: ShaderManager;
  readonly camera: Camera3D;
  readonly boxes: BoxRenderer;
  readonly grid: GridRenderer;
  readonly stats: RenderStats = { drawCalls: 0, instances: 0, fps: 0, frameTime: 0 };

  private lastTime = 0;
  private frameCount = 0;
  private fpsAccum = 0;

  constructor(gpu: GPUContext) {
    this.gpu = gpu;
    this.shaders = new ShaderManager(gpu.device);
    this.camera = new Camera3D();
    this.boxes = new BoxRenderer(gpu, this.shaders);
    this.grid = new GridRenderer(gpu, this.shaders);
  }

  render(time: number): void {
    const dt = this.lastTime === 0 ? 0.016 : (time - this.lastTime) / 1000;
    this.lastTime = time;

    // FPS tracking
    this.frameCount++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 1.0) {
      this.stats.fps = this.frameCount / this.fpsAccum;
      this.frameCount = 0;
      this.fpsAccum = 0;
    }
    this.stats.frameTime = dt * 1000;

    const device = this.gpu.device;
    const colorView = this.gpu.getCurrentTextureView();
    const depthView = this.gpu.getDepthTexture().createView();

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: colorView,
        clearValue: { r: 0.04, g: 0.04, b: 0.06, a: 1.0 },
        loadOp: 'clear',
        storeOp: 'store',
      }],
      depthStencilAttachment: {
        view: depthView,
        depthClearValue: 1.0,
        depthLoadOp: 'clear',
        depthStoreOp: 'store',
      },
    });

    // Draw grid first (transparent, depth write off)
    this.grid.render(pass, this.camera);

    // Draw boxes
    this.boxes.render(pass, this.camera);

    pass.end();
    device.queue.submit([encoder.finish()]);

    this.stats.drawCalls = (this.boxes.instanceCount > 0 ? 1 : 0) + 1; // grid + boxes
    this.stats.instances = this.boxes.instanceCount;
  }
}
