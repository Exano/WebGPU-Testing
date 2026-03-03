/**
 * Camera3D - Perspective projection with orbit controls
 */

import * as mat4 from '../math/mat4';
import * as vec3 from '../math/vec3';
import { InputManager } from '../input/InputManager';
import { CAMERA_FOV, CAMERA_NEAR, CAMERA_FAR } from '../../shared/constants';

const DEG2RAD = Math.PI / 180;

export class Camera3D {
  // Orbit parameters
  target = vec3.create(0, 1, 0);
  distance = 15;
  yaw = -45 * DEG2RAD;   // horizontal angle
  pitch = 30 * DEG2RAD;  // vertical angle

  // Matrices
  readonly view = mat4.create();
  readonly proj = mat4.create();
  readonly viewProj = mat4.create();

  // Derived
  readonly eye = vec3.create();
  readonly forward = vec3.create();
  readonly right = vec3.create();

  private readonly up = vec3.create(0, 1, 0);

  update(input: InputManager, aspect: number): void {
    // Orbit rotation via right-drag or middle-drag
    if (input.rightMouseDown || input.mouseDown) {
      this.yaw -= input.mouseDX * 0.005;
      this.pitch -= input.mouseDY * 0.005;
    }

    // Clamp pitch
    this.pitch = Math.max(-85 * DEG2RAD, Math.min(85 * DEG2RAD, this.pitch));

    // Zoom via scroll
    this.distance += input.scrollDelta * 0.01;
    this.distance = Math.max(2, Math.min(100, this.distance));

    // Compute eye position from spherical coords
    const cosPitch = Math.cos(this.pitch);
    this.eye[0] = this.target[0] + this.distance * cosPitch * Math.sin(this.yaw);
    this.eye[1] = this.target[1] + this.distance * Math.sin(this.pitch);
    this.eye[2] = this.target[2] + this.distance * cosPitch * Math.cos(this.yaw);

    // Compute forward/right vectors
    vec3.sub(this.forward, this.target, this.eye);
    vec3.normalize(this.forward, this.forward);
    vec3.cross(this.right, this.forward, this.up);
    vec3.normalize(this.right, this.right);

    // Build matrices
    mat4.lookAt(this.view, this.eye, this.target, this.up);
    mat4.perspective(this.proj, CAMERA_FOV * DEG2RAD, aspect, CAMERA_NEAR, CAMERA_FAR);
    mat4.multiply(this.viewProj, this.proj, this.view);
  }
}
