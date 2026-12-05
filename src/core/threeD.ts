export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const vec3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
export const addV = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const subV = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mulV = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const dotV = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const lenV = (a: Vec3): number => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
export const normV = (a: Vec3): Vec3 => {
  const l = lenV(a);
  return l < 1e-12 ? { x: 0, y: 0, z: 0 } : { x: a.x / l, y: a.y / l, z: a.z / l };
};

export function rotateXYZ(v: Vec3, rx: number, ry: number, rz: number): Vec3 {
  let { x, y, z } = v;
  if (rx !== 0) {
    const c = Math.cos(rx), s = Math.sin(rx);
    const ny = y * c - z * s;
    const nz = y * s + z * c;
    y = ny; z = nz;
  }
  if (ry !== 0) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const nx = x * c + z * s;
    const nz = -x * s + z * c;
    x = nx; z = nz;
  }
  if (rz !== 0) {
    const c = Math.cos(rz), s = Math.sin(rz);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx; y = ny;
  }
  return { x, y, z };
}

export interface Mesh {
  vertices: Vec3[];
  normals: Vec3[];
  faces: number[][];
}

export function createSphereMesh(stacks = 10, slices = 16): Mesh {
  const vertices: Vec3[] = [];
  const normals: Vec3[] = [];
  const add = (x: number, y: number, z: number) => {
    vertices.push({ x, y, z });
    normals.push(normV({ x, y, z }));
  };
  add(0, 1, 0);
  add(0, -1, 0);
  for (let i = 1; i < stacks; i++) {
    const phi = (Math.PI * i) / stacks;
    for (let j = 0; j < slices; j++) {
      const th = (2 * Math.PI * j) / slices;
      add(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
    }
  }
  const ring = (i: number, j: number) => 2 + (i - 1) * slices + (j % slices);
  const faces: number[][] = [];
  for (let j = 0; j < slices; j++) {
    faces.push([0, ring(1, j + 1), ring(1, j)]);
    faces.push([1, ring(stacks - 1, j), ring(stacks - 1, j + 1)]);
  }
  for (let i = 1; i < stacks - 1; i++) {
    for (let j = 0; j < slices; j++) {
      faces.push([ring(i, j), ring(i, j + 1), ring(i + 1, j + 1), ring(i + 1, j)]);
    }
  }
  return { vertices, normals, faces };
}

export function createTorusMesh(major = 1, minor = 0.035, majorSegs = 40, minorSegs = 5): Mesh {
  const vertices: Vec3[] = [];
  const normals: Vec3[] = [];
  for (let i = 0; i < majorSegs; i++) {
    const u = (2 * Math.PI * i) / majorSegs;
    const cu = Math.cos(u), su = Math.sin(u);
    for (let j = 0; j < minorSegs; j++) {
      const w = (2 * Math.PI * j) / minorSegs;
      const cw = Math.cos(w), sw = Math.sin(w);
      vertices.push({ x: (major + minor * cw) * cu, y: minor * sw, z: (major + minor * cw) * su });
      normals.push({ x: cw * cu, y: sw, z: cw * su });
    }
  }
  const faces: number[][] = [];
  for (let i = 0; i < majorSegs; i++) {
    for (let j = 0; j < minorSegs; j++) {
      const a = i * minorSegs + j;
      const b = ((i + 1) % majorSegs) * minorSegs + j;
      const c = ((i + 1) % majorSegs) * minorSegs + ((j + 1) % minorSegs);
      const d = i * minorSegs + ((j + 1) % minorSegs);
      faces.push([a, b, c, d]);
    }
  }
  return { vertices, normals, faces };
}

export interface Obj3D {
  mesh: Mesh;
  color: [number, number, number];
  position?: Vec3;
  rotation?: Vec3;
  scale?: Vec3;
  alpha?: number;
  emissive?: number;
  doubleSided?: boolean;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function lerpRgb(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

const LIGHT = normV({ x: -0.45, y: 0.65, z: -0.62 });

export function renderScene3D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  objects: Obj3D[],
  yaw: number,
  pitch: number,
  cameraZ = 4.2,
  fitRadius = 1.15
) {
  ctx.clearRect(0, 0, width, height);
  const focal = Math.min(width, height) * 0.5 * (cameraZ / fitRadius) * 0.92;
  const cx0 = width / 2;
  const cy0 = height / 2;

  const dirToCam = (v: Vec3) => rotateXYZ(v, pitch, yaw, 0);
  const toCam = (v: Vec3) => {
    const r = dirToCam(v);
    return { x: r.x, y: r.y, z: r.z + cameraZ };
  };
  const project = (v: Vec3) => {
    const p = toCam(v);
    const s = focal / p.z;
    return { x: cx0 + p.x * s, y: cy0 - p.y * s, scale: s };
  };

  interface Poly {
    depth: number;
    pts: { x: number; y: number }[];
    fill: string;
    stroke: string | null;
  }
  const polys: Poly[] = [];

  for (const o of objects) {
    const pos = o.position ?? { x: 0, y: 0, z: 0 };
    const rot = o.rotation ?? { x: 0, y: 0, z: 0 };
    const scl = o.scale ?? { x: 1, y: 1, z: 1 };
    const alpha = o.alpha ?? 1;
    const emissive = o.emissive ?? 0;
    const translucent = alpha < 0.99;

    const camVerts = o.mesh.vertices.map((mv) => {
      const scaled = { x: mv.x * scl.x, y: mv.y * scl.y, z: mv.z * scl.z };
      const rotated = rotateXYZ(scaled, rot.x, rot.y, rot.z);
      return toCam(addV(rotated, pos));
    });
    const camNrms = o.mesh.normals.map((mn) => dirToCam(rotateXYZ(mn, rot.x, rot.y, rot.z)));

    for (const f of o.mesh.faces) {
      let cx = 0, cy = 0, cz = 0, nx = 0, ny = 0, nz = 0;
      let behind = false;
      for (const i of f) {
        const p = camVerts[i];
        if (p.z < 0.1) behind = true;
        cx += p.x; cy += p.y; cz += p.z;
        const n = camNrms[i];
        nx += n.x; ny += n.y; nz += n.z;
      }
      if (behind) continue;
      const k = 1 / f.length;
      let n = normV({ x: nx * k, y: ny * k, z: nz * k });
      const toCamVec = normV({ x: -cx * k, y: -cy * k, z: -cz * k });
      let facing = dotV(n, toCamVec);
      let back = false;
      if (facing <= 0) {
        if (!translucent && !o.doubleSided) continue;
        back = true;
        n = mulV(n, -1);
        facing = -facing;
      }

      const diff = Math.max(0, dotV(n, LIGHT));
      const hVec = normV(addV(LIGHT, toCamVec));
      const spec = emissive > 0.5 ? 0 : Math.pow(Math.max(0, dotV(n, hVec)), 28) * 0.35;
      const rim = Math.pow(1 - facing, 3) * 0.22;
      let shade = 0.32 + 0.68 * diff;
      shade = shade + (1 - shade) * emissive;

      const ch = (c: number) => Math.max(0, Math.min(255, Math.round(c * shade + 255 * (spec + rim * 0.5))));
      const a = Math.max(0, Math.min(1, alpha * (back ? 0.55 : 1)));
      const fill = `rgba(${ch(o.color[0])}, ${ch(o.color[1])}, ${ch(o.color[2])}, ${a.toFixed(3)})`;

      const pts = f.map((idx) => {
        const p = camVerts[idx];
        const s = focal / p.z;
        return { x: cx0 + p.x * s, y: cy0 - p.y * s };
      });

      polys.push({
        depth: cz * k,
        pts,
        fill,
        stroke: translucent ? null : fill,
      });
    }
  }

  polys.sort((a, b) => b.depth - a.depth);
  for (const p of polys) {
    ctx.beginPath();
    p.pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fillStyle = p.fill;
    ctx.fill();
    if (p.stroke) {
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  return { project };
}
