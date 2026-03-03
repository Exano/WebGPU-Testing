/**
 * ShaderManager - WGSL shader compilation with caching
 */

export class ShaderManager {
  private cache = new Map<string, GPUShaderModule>();
  private device: GPUDevice;

  constructor(device: GPUDevice) {
    this.device = device;
  }

  get(label: string, code: string): GPUShaderModule {
    let module = this.cache.get(label);
    if (module) return module;

    module = this.device.createShaderModule({ label, code });

    // Check compilation info asynchronously
    module.getCompilationInfo().then(info => {
      for (const msg of info.messages) {
        if (msg.type === 'error') {
          console.error(`[WGSL ${label}] Error: ${msg.message} (line ${msg.lineNum})`);
        } else if (msg.type === 'warning') {
          console.warn(`[WGSL ${label}] Warning: ${msg.message} (line ${msg.lineNum})`);
        }
      }
    });

    this.cache.set(label, module);
    return module;
  }

  clear(): void {
    this.cache.clear();
  }
}
