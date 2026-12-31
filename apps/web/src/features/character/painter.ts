import type { Pose } from './pose';
import type { CharacterMood } from './types';

const VERTEX = `
attribute vec2 a;
varying vec2 v;
void main() {
  v = a;
  gl_Position = vec4(a, 0.0, 1.0);
}`;

// 화면의 점에서 몸의 점으로 가는 회전. 열을 먼저 적는다.
export function turnOf({ yaw, pitch, roll }: Pose): number[] {
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
  const [cx, sx] = [Math.cos(pitch), Math.sin(pitch)];
  const [cz, sz] = [Math.cos(roll), Math.sin(roll)];
  // 몸 → 화면(Z·X·Y)의 행을 그대로 열로 적으면 되돌리는 회전이 된다.
  return [
    cz * cy - sz * sx * sy,
    -sz * cx,
    cz * sy + sz * sx * cy,
    sz * cy + cz * sx * sy,
    cz * cx,
    sz * sy - cz * sx * cy,
    -cx * sy,
    sx,
    cx * cy,
  ];
}

// 자세 말고 이 순간에 일어나는 일
export type Moment = {
  time: number;
  // 이 표정이 된 뒤의 초와 앞 그림에서 지난 초
  since: number;
  gap: number;
  mood: CharacterMood;
  // 움직임 줄이기를 켰다.
  still: boolean;
  // 쓰다듬는 정도와 마우스가 가까운 정도. 0~1
  pet: number;
  close: number;
  // 눌린 자리(그리는 공간의 좌표)와 깊이
  poke: { x: number; y: number; depth: number };
};

export type Painter = {
  paint: (
    pose: Pose,
    look: readonly [number, number],
    swing: readonly [number, number],
    now: Moment,
  ) => void;
  resize: (pixels: number) => void;
  dispose: () => void;
};

// 3D를 그릴 수 없거나 느린 기기면 null이다. 그때는 평면 그림을 쓴다.
export function prepare<Name extends string>(
  canvas: HTMLCanvasElement,
  fragment: string,
  names: readonly Name[],
) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  // oxlint-disable-next-line react/rules-of-hooks
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  // 화면을 덮는 삼각형 하나
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(
    names.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<Name, WebGLUniformLocation | null>;

  return {
    gl,
    at,
    resize(pixels: number) {
      if (canvas.width === pixels) return;
      canvas.width = pixels;
      canvas.height = pixels;
      gl.viewport(0, 0, pixels, pixels);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
