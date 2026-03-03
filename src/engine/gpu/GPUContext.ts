/**
 * GPUContext - WebGPU device, context, depth texture management
 */

export interface GPUContextConfig {
  canvas: HTMLCanvasElement;
  powerPreference?: GPUPowerPreference;
}

export class GPUContext {
  readonly device: GPUDevice;
  readonly context: GPUCanvasContext;
  readonly format: GPUTextureFormat;
  readonly canvas: HTMLCanvasElement;
  private depthTexture: GPUTexture | null = null;

  private constructor(
    device: GPUDevice,
    context: GPUCanvasContext,
    format: GPUTextureFormat,
    canvas: HTMLCanvasElement,
  ) {
    this.device = device;
    this.context = context;
    this.format = format;
    this.canvas = canvas;
  }

  static async create(config: GPUContextConfig): Promise<GPUContext> {
    if (!navigator.gpu) {
      throw new Error('WebGPU is not supported');
    }

    const adapter = await navigator.gpu.requestAdapter({
      powerPreference: config.powerPreference ?? 'high-performance',
    });
    if (!adapter) throw new Error('Failed to get GPU adapter');

    const device = await adapter.requestDevice();

    device.onuncapturederror = (event) => {
      const err = event.error as any;
      console.error('[WebGPU Error]', err?.message ?? String(err));
    };

    const context = config.canvas.getContext('webgpu');
    if (!context) throw new Error('Failed to get WebGPU context');

    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: 'premultiplied' });

    return new GPUContext(device, context, format, config.canvas);
  }

  getCurrentTextureView(): GPUTextureView {
    return this.context.getCurrentTexture().createView();
  }

  getDepthTexture(): GPUTexture {
    const w = this.canvas.width;
    const h = this.canvas.height;

    if (this.depthTexture && this.depthTexture.width === w && this.depthTexture.height === h) {
      return this.depthTexture;
    }

    if (this.depthTexture) this.depthTexture.destroy();

    this.depthTexture = this.device.createTexture({
      size: { width: w, height: h },
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });

    return this.depthTexture;
  }

  get width(): number { return this.canvas.width; }
  get height(): number { return this.canvas.height; }
  get aspect(): number { return this.canvas.width / this.canvas.height; }
}
