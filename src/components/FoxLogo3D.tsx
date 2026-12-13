import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { cn } from "@/lib/format";
import { useStore } from "@/store/store";
import type { FoxSlot } from "@/types";

interface RendererSupport {
  supported: boolean;
  isSoftwareGl: boolean;
}

function probeWebGLSupport(): RendererSupport {
  if (typeof document === "undefined") {
    return { supported: false, isSoftwareGl: false };
  }
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2", {
      alpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) {
      return { supported: false, isSoftwareGl: false };
    }
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "")
      : "";
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

export function FallbackFoxEmblem({
  size,
  onClick,
  equipped,
}: {
  size: number;
  onClick?: () => void;
  equipped?: Partial<Record<FoxSlot, string>>;
}) {
  const storeEquipped = useStore((s) => s.foxWardrobe?.equipped);
  const outfit = equipped ?? storeEquipped ?? {};

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      onClick={onClick}
      className="block select-none drop-shadow-[0_4px_12px_rgba(255,152,0,0.35)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="foxFurGrad" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FFB347" />
          <stop offset="50%" stopColor="#F4791F" />
          <stop offset="100%" stopColor="#C84B09" />
        </linearGradient>
        <linearGradient id="foxCheekGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF9F0" />
          <stop offset="100%" stopColor="#EBD8C3" />
        </linearGradient>
      </defs>

      {outfit.aura === "aura-embers" && (
        <g>
          <circle cx="10" cy="20" r="2.2" fill="#FBBF24" opacity="0.85" />
          <circle cx="54" cy="22" r="2" fill="#FFA200" opacity="0.85" />
          <circle cx="12" cy="48" r="1.8" fill="#FDE68A" opacity="0.8" />
          <circle cx="53" cy="46" r="2.1" fill="#F59E0B" opacity="0.85" />
        </g>
      )}
      {outfit.aura === "aura-royale" && (
        <g>
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="none"
            stroke="#FFA200"
            strokeOpacity="0.45"
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />
          <polygon points="10,16 13,20 10,24 7,20" fill="#10D981" />
          <polygon points="54,18 57,22 54,26 51,22" fill="#7DD3FC" />
          <polygon points="11,45 14,49 11,53 8,49" fill="#FFA200" />
        </g>
      )}

      {/* Округлые скульптурные уши */}
      <path d="M16 28 C11 19 11 10 15 7 C20 10 26 17 28 23 Z" fill="#E66912" />
      <path d="M14 14 C12 10 13 8 15 7 C17 9 19 11 20 14 Z" fill="#181B26" />
      <path d="M17 25 C15 19 15 13 17 11 C20 14 23 18 25 22 Z" fill="url(#foxCheekGrad)" />

      <path d="M48 28 C53 19 53 10 49 7 C44 10 38 17 36 23 Z" fill="#E66912" />
      <path d="M50 14 C52 10 51 8 49 7 C47 9 45 11 44 14 Z" fill="#181B26" />
      <path d="M47 25 C49 19 49 13 47 11 C44 14 41 18 39 22 Z" fill="url(#foxCheekGrad)" />

      {/* Голова и мягкие скулы */}
      <path
        d="M32 16 C42 16 49 22 52 30 C54 36 47 44 38 49 C35 51 29 51 26 49 C17 44 10 36 12 30 C15 22 22 16 32 16 Z"
        fill="url(#foxFurGrad)"
      />
      <path
        d="M12 31 C16 33 23 36 27 42 C29 45 30 49 32 51 C24 49 14 41 12 31 Z"
        fill="url(#foxCheekGrad)"
      />
      <path
        d="M52 31 C48 33 41 36 37 42 C35 45 34 49 32 51 C40 49 50 41 52 31 Z"
        fill="url(#foxCheekGrad)"
      />
      <path d="M27 32 C30 28 34 28 37 32 L35 47 C33 49 31 49 29 47 Z" fill="#F98B2B" />

      {/* Выразительные миндалевидные глаза */}
      <path d="M18 31 Q22.5 28 26.5 32 Q22.5 35.5 18 31 Z" fill="#141722" />
      <circle cx="22.5" cy="31.5" r="2.1" fill="#E59819" />
      <ellipse cx="22.5" cy="31.5" rx="0.7" ry="1.8" fill="#11131B" />
      <circle cx="21.6" cy="30.6" r="0.75" fill="#FFFFFF" />

      <path d="M46 31 Q41.5 28 37.5 32 Q41.5 35.5 46 31 Z" fill="#141722" />
      <circle cx="41.5" cy="31.5" r="2.1" fill="#E59819" />
      <ellipse cx="41.5" cy="31.5" rx="0.7" ry="1.8" fill="#11131B" />
      <circle cx="40.6" cy="30.6" r="0.75" fill="#FFFFFF" />

      {/* Носик */}
      <path d="M28.5 46.5 C30 45 34 45 35.5 46.5 C35 49 33.2 51 32 51 C30.8 51 29 49 28.5 46.5 Z" fill="#141722" />
      <ellipse cx="31.2" cy="46.9" rx="1.2" ry="0.55" fill="#FFFFFF" opacity="0.45" />

      {/* Головные уборы */}
      {outfit.headwear === "cap-street" && (
        <g>
          <path d="M21 19 C23 11 41 11 43 19 Z" fill="#232838" stroke="#FFA200" strokeWidth="1" />
          <path d="M20 19 Q32 23 47 20 L44 17 Q32 19 20 19 Z" fill="#FFA200" />
        </g>
      )}
      {outfit.headwear === "fedora-noir" && (
        <g>
          <ellipse cx="32" cy="18" rx="16" ry="3.2" fill="#171A26" stroke="#E5BF73" strokeWidth="0.7" />
          <path d="M22 18 L25 9 L39 9 L42 18 Z" fill="#222638" />
          <rect x="23" y="15.5" width="18" height="2" fill="#E5BF73" />
        </g>
      )}
      {outfit.headwear === "crown-gold" && (
        <g>
          <path
            d="M21 18 L22 9 L27 14 L32 7 L37 14 L42 9 L43 18 Z"
            fill="#FBBF24"
            stroke="#FFFBEB"
            strokeWidth="0.8"
          />
          <circle cx="32" cy="13.5" r="1.4" fill="#FB7185" />
        </g>
      )}
      {outfit.headwear === "halo-diamond" && (
        <g>
          <ellipse
            cx="32"
            cy="7.5"
            rx="11"
            ry="3"
            fill="none"
            stroke="#BAE6FD"
            strokeWidth="2.2"
          />
          <polygon points="32,2.5 34.5,6 32,9.5 29.5,6" fill="#FFFFFF" />
        </g>
      )}

      {/* Очки */}
      {outfit.eyewear === "shades-aviator" && (
        <g>
          <rect x="17" y="28.5" width="11.5" height="6.5" rx="2.5" fill="#0F172A" stroke="#FBBF24" strokeWidth="1" />
          <rect x="35.5" y="28.5" width="11.5" height="6.5" rx="2.5" fill="#0F172A" stroke="#FBBF24" strokeWidth="1" />
          <line x1="28.5" y1="30.5" x2="35.5" y2="30.5" stroke="#FBBF24" strokeWidth="1.2" />
        </g>
      )}
      {outfit.eyewear === "monocle-gold" && (
        <g>
          <circle cx="41.5" cy="31.5" r="5" fill="#BAE6FD" fillOpacity="0.22" stroke="#FBBF24" strokeWidth="1.3" />
          <path d="M46 33 Q47 41 44 47" fill="none" stroke="#FBBF24" strokeWidth="0.9" />
        </g>
      )}
      {outfit.eyewear === "visor-neon" && (
        <path
          d="M16 29 Q32 26 48 29 L47 35 Q32 33 17 35 Z"
          fill="#06B6D4"
          fillOpacity="0.55"
          stroke="#7DD3FC"
          strokeWidth="1.1"
        />
      )}

      {/* Одежда / Шея */}
      {outfit.neckwear === "scarf-crimson" && (
        <g>
          <path d="M21 51 Q32 56 43 51 L41 56 Q32 60 23 56 Z" fill="#BE123C" />
          <path d="M35 54 L40 62 L35 62 L32 56 Z" fill="#E11D48" />
        </g>
      )}
      {outfit.neckwear === "bowtie-tux" && (
        <g>
          <polygon points="26,53 32,56 26,59" fill="#E11D48" />
          <polygon points="38,53 32,56 38,59" fill="#E11D48" />
          <circle cx="32" cy="56" r="1.8" fill="#FBBF24" />
        </g>
      )}
      {outfit.neckwear === "chain-iced" && (
        <g>
          <path d="M22 50 Q32 58 42 50" fill="none" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="32,54 35,57.5 32,61 29,57.5" fill="#7DD3FC" stroke="#FBBF24" strokeWidth="1" />
        </g>
      )}
    </svg>
  );
}

function createFurTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, "#f58724");
    grad.addColorStop(0.5, "#eb6b14");
    grad.addColorStop(1, "#cc4d08");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Мягкие микро-штрихи шерсти
    for (let i = 0; i < 420; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const px = Math.abs(x) * 128;
      const py = Math.abs(y) * 128;
      ctx.strokeStyle =
        i % 3 === 0
          ? "rgba(255, 198, 118, 0.14)"
          : "rgba(148, 48, 4, 0.13)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + (i % 2 === 0 ? 1 : -1), py + 7);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createIrisTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, "#fbbf24");
    grad.addColorStop(0.42, "#d97706");
    grad.addColorStop(0.75, "#10b981");
    grad.addColorStop(1, "#0b2e26");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    // Вертикальный лисий зрачок
    ctx.fillStyle = "#0b0d13";
    ctx.beginPath();
    ctx.ellipse(32, 32, 4.4, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Скульптурный череп лисы со скулами, бровными дугами и глазницами.
 */
function createSculptedHeadGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.32, 36, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.32;
    const ny = y / 0.32;
    const nz = z / 0.32;

    // Слегка вытянутый затылок, аккуратный лоб
    if (ny > 0.15) {
      x *= 1 - (ny - 0.15) * 0.18;
      z *= 1 - (ny - 0.15) * 0.08;
    }

    // Фирменные широкие скулы лисы ниже линии глаз
    const cheekBand = Math.exp(-Math.pow((ny + 0.14) / 0.34, 2));
    x *= 1 + cheekBand * 0.36;
    if (nz > -0.15 && ny < 0.08) {
      z -= cheekBand * Math.abs(nx) * 0.035;
    }

    // Сужение подбородка книзу
    if (ny < -0.25) {
      const k = Math.min(1, (-0.25 - ny) / 0.75);
      x *= 1 - k * 0.35;
      y += k * 0.03;
    }

    // Углубление глазниц для естественной посадки глаз
    if (nz > 0.35) {
      const eyeDistL = Math.hypot(nx + 0.4, ny - 0.08);
      const eyeDistR = Math.hypot(nx - 0.4, ny - 0.08);
      const socket = Math.max(
        Math.exp(-Math.pow(eyeDistL / 0.24, 2)),
        Math.exp(-Math.pow(eyeDistR / 0.24, 2)),
      );
      z -= socket * 0.042;
    }

    // Плавный переход к переносице
    if (nz > 0.55 && Math.abs(nx) < 0.32 && ny < 0.25 && ny > -0.35) {
      z += 0.032 * (1 - Math.abs(nx) / 0.32);
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Узкая вытянутая лисья мордочка (переносица + верхняя губа).
 */
function createSnoutGeo(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.052, 0.145, 0.34, 26, 12);
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);

    const t = THREE.MathUtils.clamp((z + 0.17) / 0.34, 0, 1); // 0 у основания, 1 у носа
    // Сплющиваем снизу, округляем сверху как настоящая переносица
    if (y < 0) {
      y *= 0.42;
    } else {
      y *= 0.88 - t * 0.18;
    }
    // Плавное сужение к кончику носа
    x *= 1.05 - t * 0.24;
    // Лёгкий естественный наклон спинки носа вниз
    y -= t * t * 0.028;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Изогнутое вогнутое ухо лисы с заострённой верхушкой.
 */
function createCuppedEarGeo(
  radiusBase: number,
  height: number,
  concaveDepth: number,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.008, radiusBase, height, 22, 12);
  geo.translate(0, height / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    const h = THREE.MathUtils.clamp(y / height, 0, 1);
    // Уплощаем по глубине в форме листа
    z *= 0.46;
    // Выгибаем заднюю спинку и делаем лёгкую ложбинку спереди
    if (z > 0) {
      z -= concaveDepth * Math.sin(h * Math.PI) * (1 - Math.min(1, Math.abs(x) / radiusBase));
    } else {
      z -= 0.014 * Math.sin(h * Math.PI);
    }
    // Плавный профиль лепестка
    const widthScale = Math.sin(Math.pow(1 - h, 0.72) * (Math.PI / 2));
    x *= 0.85 + 0.25 * widthScale;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Плавный пушистый лисий хвост по кривой Безье с переменным радиусом.
 */
function createTaperedTailGeo(
  curve: THREE.CatmullRomCurve3,
  radiusFn: (t: number) => number,
  tubularSegments = 36,
  radialSegments = 18,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = radiusFn(t);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const vx = p.x + r * (cos * N.x + sin * B.x);
      const vy = p.y + r * (cos * N.y + sin * B.y);
      const vz = p.z + r * (cos * N.z + sin * B.z);
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + (j + 1);
      const d = (radialSegments + 1) * i + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

interface FoxRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headPivot: THREE.Group;
  leftEarPivot: THREE.Group;
  rightEarPivot: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  tailPivot: THREE.Group;
  accessoryGroups: Record<string, THREE.Group>;
  haloOrbit: THREE.Group | null;
  embersOrbit: THREE.Group | null;
  royaleOrbit: THREE.Group | null;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

function buildRealisticFox(): FoxRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const furTex = trackTex(createFurTexture());
  const irisTex = trackTex(createIrisTexture());

  const furMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: furTex,
      color: new THREE.Color("#ff9a44"),
      roughness: 0.62,
      metalness: 0.02,
      flatShading: false,
    }),
  );

  const furDeepMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cf530c"),
      roughness: 0.66,
      metalness: 0.02,
      flatShading: false,
    }),
  );

  const creamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#fff4e4"),
      roughness: 0.65,
      metalness: 0.01,
      flatShading: false,
    }),
  );

  const earTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#181a24"),
      roughness: 0.55,
      metalness: 0.04,
      flatShading: false,
    }),
  );

  const noseMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#141720"),
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.95,
      clearcoatRoughness: 0.1,
    }),
  );

  const linerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#12151e"),
      roughness: 0.4,
      metalness: 0.05,
    }),
  );

  const eyeBallMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: irisTex,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      emissive: new THREE.Color("#4a2900"),
      emissiveIntensity: 0.22,
    }),
  );

  const catchlightMat = trackMat(
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff") }),
  );

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, -0.18, 0);
  root.add(bodyGroup);

  // Плечи и грудка (аккуратный портретный бюст)
  const torso = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.29, 0.38, 28, 8)),
    furMat,
  );
  torso.position.set(0, -0.02, -0.04);
  torso.rotation.x = 0.14;
  bodyGroup.add(torso);

  // Пушистая кремовая манишка на груди
  const chestBib = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.22, 24, 18)),
    creamMat,
  );
  chestBib.scale.set(0.92, 1.05, 0.72);
  chestBib.position.set(0, -0.02, 0.1);
  chestBib.rotation.x = -0.18;
  bodyGroup.add(chestBib);

  // Пышный изогнутый хвост, выглядывающий из-за плеча
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.08, -0.12, -0.2);
  bodyGroup.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.26, 0.04, -0.12),
    new THREE.Vector3(0.45, 0.22, -0.03),
    new THREE.Vector3(0.49, 0.42, 0.14),
    new THREE.Vector3(0.42, 0.56, 0.22),
  ]);
  const tailOrangeGeo = trackGeo(
    createTaperedTailGeo(
      tailCurve,
      (t) => {
        if (t < 0.74) {
          return 0.055 + Math.sin(t * Math.PI * 1.1) * 0.095;
        }
        return Math.max(0.012, 0.12 * (1 - (t - 0.74) / 0.28));
      },
      34,
      16,
    ),
  );
  const tailMesh = new THREE.Mesh(tailOrangeGeo, furMat);
  tailPivot.add(tailMesh);

  // Белый кончик хвоста
  const tipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.48, 0.37, 0.11),
    new THREE.Vector3(0.45, 0.5, 0.19),
    new THREE.Vector3(0.39, 0.59, 0.24),
  ]);
  const tailTipGeo = trackGeo(
    createTaperedTailGeo(
      tipCurve,
      (t) => Math.max(0.008, 0.115 * Math.sin((1 - t * 0.92) * (Math.PI / 2))),
      18,
      16,
    ),
  );
  const tailTipMesh = new THREE.Mesh(tailTipGeo, creamMat);
  tailPivot.add(tailTipMesh);

  // Голова лисы
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.26, 0.02);
  bodyGroup.add(headPivot);

  const cranium = new THREE.Mesh(trackGeo(createSculptedHeadGeo()), furMat);
  cranium.position.set(0, 0.02, 0);
  headPivot.add(cranium);

  // Белые меховые щёчки (плавно сливаются со скулами)
  const cheekGeo = trackGeo(new THREE.SphereGeometry(0.18, 24, 18));
  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(cheekGeo, creamMat);
    cheek.scale.set(1.08, 0.72, 0.85);
    cheek.position.set(side * 0.155, -0.075, 0.095);
    cheek.rotation.set(0.2, side * 0.42, side * -0.28);
    headPivot.add(cheek);
  }

  // Тёмные «стрелки» под глазами (анатомическая маска рыжей лисицы)
  const tearLineGeo = trackGeo(new THREE.SphereGeometry(0.055, 14, 10));
  for (const side of [-1, 1] as const) {
    const tear = new THREE.Mesh(tearLineGeo, furDeepMat);
    tear.scale.set(0.55, 0.32, 1.85);
    tear.position.set(side * 0.095, -0.02, 0.29);
    tear.rotation.set(0.24, side * 0.25, 0);
    headPivot.add(tear);
  }

  // Мордочка (верхняя часть + кремовая нижняя челюсть)
  const snout = new THREE.Mesh(trackGeo(createSnoutGeo()), furMat);
  snout.position.set(0, -0.032, 0.265);
  snout.rotation.x = 0.08;
  headPivot.add(snout);

  const jaw = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.105, 22, 16)),
    creamMat,
  );
  jaw.scale.set(0.86, 0.54, 1.72);
  jaw.position.set(0, -0.085, 0.24);
  jaw.rotation.x = 0.08;
  headPivot.add(jaw);

  // Губы / полоска рта
  const mouthLine = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.048, 14, 10)),
    linerMat,
  );
  mouthLine.scale.set(1.15, 0.18, 1.35);
  mouthLine.position.set(0, -0.068, 0.34);
  headPivot.add(mouthLine);

  // Мокрый глянцевый чёрный носик
  const nose = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.042, 20, 16)),
    noseMat,
  );
  nose.scale.set(1.18, 0.82, 0.96);
  nose.position.set(0, -0.028, 0.435);
  headPivot.add(nose);

  // Миндалевидные выразительные глаза + веки для моргания
  const linerGeo = trackGeo(new THREE.SphereGeometry(0.062, 20, 16));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.052, 22, 18));
  const lidGeo = trackGeo(
    new THREE.SphereGeometry(0.064, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
  );
  const glintGeo = trackGeo(new THREE.SphereGeometry(0.011, 10, 10));

  const buildEye = (side: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.125, 0.052, 0.245);
    eyeGroup.rotation.y = side * 0.36;
    eyeGroup.rotation.z = side * 0.16; // характерный лисий разрез глаз

    const liner = new THREE.Mesh(linerGeo, linerMat);
    liner.scale.set(1.15, 0.84, 0.58);
    eyeGroup.add(liner);

    const eyeball = new THREE.Mesh(eyeGeo, eyeBallMat);
    eyeball.scale.set(1.04, 0.82, 0.62);
    eyeball.position.z = 0.012;
    // Поворачиваем текстуру зрачка прямо на камеру
    eyeball.rotation.y = -Math.PI / 2;
    eyeGroup.add(eyeball);

    const glint = new THREE.Mesh(glintGeo, catchlightMat);
    glint.position.set(side * -0.016, 0.018, 0.044);
    eyeGroup.add(glint);

    const glint2 = new THREE.Mesh(glintGeo, catchlightMat);
    glint2.scale.setScalar(0.55);
    glint2.position.set(side * 0.016, -0.012, 0.042);
    eyeGroup.add(glint2);

    const eyelid = new THREE.Mesh(lidGeo, furMat);
    eyelid.scale.set(1.16, 0.86, 0.66);
    eyelid.rotation.x = -Math.PI * 0.54; // открыто вверх
    eyeGroup.add(eyelid);

    headPivot.add(eyeGroup);
    return eyelid;
  };

  const leftEyelid = buildEye(-1);
  const rightEyelid = buildEye(1);

  // Анатомические уши: оранжевая раковина, кремовый пух внутри, чёрная окантовка кончика
  const outerEarGeo = trackGeo(createCuppedEarGeo(0.125, 0.34, 0.036));
  const innerEarGeo = trackGeo(createCuppedEarGeo(0.082, 0.235, 0.012));
  const earBackTipGeo = trackGeo(createCuppedEarGeo(0.068, 0.145, 0.01));

  const buildEar = (side: -1 | 1) => {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.175, 0.215, -0.03);
    earPivot.rotation.set(0.12, side * 0.22, side * -0.28);

    const outer = new THREE.Mesh(outerEarGeo, furMat);
    earPivot.add(outer);

    const inner = new THREE.Mesh(innerEarGeo, creamMat);
    inner.position.set(0, 0.025, 0.026);
    earPivot.add(inner);

    const tip = new THREE.Mesh(earBackTipGeo, earTipMat);
    tip.position.set(0, 0.195, -0.008);
    earPivot.add(tip);

    headPivot.add(earPivot);
    return earPivot;
  };

  const leftEarPivot = buildEar(-1);
  const rightEarPivot = buildEar(1);

  // ---------- 3D АКСЕСУАРЫ ГАРДЕРОБА ----------
  const accessoryGroups: Record<string, THREE.Group> = {};
  const makeAcc = (id: string, parent: THREE.Object3D) => {
    const g = new THREE.Group();
    g.visible = false;
    parent.add(g);
    accessoryGroups[id] = g;
    return g;
  };

  const goldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#fbbf24"),
      metalness: 0.94,
      roughness: 0.16,
      clearcoat: 0.6,
    }),
  );
  const darkClothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f2433"),
      roughness: 0.78,
      metalness: 0.06,
    }),
  );
  const crimsonSilkMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#be123c"),
      roughness: 0.42,
      metalness: 0.08,
      sheen: 0.75,
      sheenColor: new THREE.Color("#fda4af"),
    }),
  );
  const diamondMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e0f2fe"),
      metalness: 0.1,
      roughness: 0.05,
      clearcoat: 1.0,
      emissive: new THREE.Color("#7dd3fc"),
      emissiveIntensity: 0.45,
    }),
  );
  const rubyGemMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#fb7185"),
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1,
      emissive: new THREE.Color("#e11d48"),
      emissiveIntensity: 0.5,
    }),
  );
  const emeraldGemMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#10d981"),
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1,
      emissive: new THREE.Color("#059669"),
      emissiveIntensity: 0.48,
    }),
  );
  const tintedLensMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0b101d"),
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const neonVisorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#06b6d4"),
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1,
      transparent: true,
      opacity: 0.72,
      emissive: new THREE.Color("#0ea5e9"),
      emissiveIntensity: 0.65,
      side: THREE.DoubleSide,
    }),
  );

  // 1. Кепка LUMEN
  const capGroup = makeAcc("cap-street", headPivot);
  capGroup.position.set(0, 0.25, 0.03);
  capGroup.rotation.x = -0.14;
  const capDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.18, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    darkClothMat,
  );
  capDome.scale.set(1.05, 0.78, 1.12);
  capGroup.add(capDome);
  const capVisor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.19, 0.21, 0.018, 20, 1, false, -0.9, 1.8)),
    goldMat,
  );
  capVisor.position.set(0, 0.015, 0.12);
  capVisor.rotation.x = 0.16;
  capGroup.add(capVisor);
  const capBadge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.02)),
    goldMat,
  );
  capBadge.position.set(0, 0.075, 0.185);
  capGroup.add(capBadge);

  // 2. Шляпа крупье
  const fedoraGroup = makeAcc("fedora-noir", headPivot);
  fedoraGroup.position.set(0, 0.28, 0.01);
  fedoraGroup.rotation.x = -0.08;
  const fedBrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.29, 0.016, 28)),
    darkClothMat,
  );
  fedBrim.scale.set(1.02, 1, 1.12);
  fedoraGroup.add(fedBrim);
  const fedCrown = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.125, 0.165, 0.15, 24)),
    darkClothMat,
  );
  fedCrown.position.y = 0.08;
  fedoraGroup.add(fedCrown);
  const fedBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.162, 0.167, 0.026, 24)),
    goldMat,
  );
  fedBand.position.y = 0.022;
  fedoraGroup.add(fedBand);

  // 3. Золотая корона
  const crownGroup = makeAcc("crown-gold", headPivot);
  crownGroup.position.set(0, 0.3, 0.01);
  crownGroup.rotation.x = -0.06;
  const crownRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.138, 0.125, 0.065, 24, 1, true)),
    goldMat,
  );
  crownRing.material.side = THREE.DoubleSide;
  crownGroup.add(crownRing);
  const spireGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.11, 8));
  const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.02, 0));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spire = new THREE.Mesh(spireGeo, goldMat);
    spire.position.set(Math.sin(a) * 0.13, 0.078, Math.cos(a) * 0.13);
    crownGroup.add(spire);
    const gem = new THREE.Mesh(gemGeo, i % 2 === 0 ? rubyGemMat : emeraldGemMat);
    gem.position.set(Math.sin(a) * 0.132, 0.02, Math.cos(a) * 0.132);
    crownGroup.add(gem);
  }

  // 4. Бриллиантовый нимб
  const haloGroup = makeAcc("halo-diamond", headPivot);
  haloGroup.position.set(0, 0.44, 0.0);
  const haloRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.21, 0.014, 12, 36)),
    diamondMat,
  );
  haloRing.rotation.x = Math.PI / 2;
  haloGroup.add(haloRing);
  const haloOrbit = new THREE.Group();
  haloGroup.add(haloOrbit);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const dia = new THREE.Mesh(gemGeo, diamondMat);
    dia.scale.setScalar(1.35);
    dia.position.set(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21);
    haloOrbit.add(dia);
  }

  // 5. Авиаторы Gold
  const shadesGroup = makeAcc("shades-aviator", headPivot);
  shadesGroup.position.set(0, 0.052, 0.305);
  const lensGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.012, 20));
  lensGeo.rotateX(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.068, 0.008, 10, 24));
  for (const side of [-1, 1] as const) {
    const frame = new THREE.Group();
    frame.position.set(side * 0.108, 0, -0.015 * Math.abs(side));
    frame.rotation.y = side * 0.26;
    const lens = new THREE.Mesh(lensGeo, tintedLensMat);
    lens.scale.set(1.12, 0.86, 1);
    frame.add(lens);
    const rim = new THREE.Mesh(rimGeo, goldMat);
    rim.scale.set(1.12, 0.86, 1);
    frame.add(rim);
    shadesGroup.add(frame);
  }
  const bridge = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8)),
    goldMat,
  );
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.028, 0.008);
  shadesGroup.add(bridge);

  // 6. Золотой монокль
  const monocleGroup = makeAcc("monocle-gold", headPivot);
  monocleGroup.position.set(0.118, 0.054, 0.305);
  monocleGroup.rotation.y = 0.28;
  const monRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.064, 0.009, 10, 26)),
    goldMat,
  );
  monocleGroup.add(monRim);
  const monLens = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.008, 20)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#bae6fd"),
        roughness: 0.04,
        metalness: 0.1,
        clearcoat: 1,
        transparent: true,
        opacity: 0.32,
      }),
    ),
  );
  monLens.rotation.x = Math.PI / 2;
  monocleGroup.add(monLens);
  const monChain = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.08, 0.004, 6, 18, Math.PI * 0.7)),
    goldMat,
  );
  monChain.position.set(0.05, -0.075, -0.03);
  monChain.rotation.z = -1.2;
  monocleGroup.add(monChain);

  // 7. Кибер-визор
  const visorGroup = makeAcc("visor-neon", headPivot);
  visorGroup.position.set(0, 0.052, 0.215);
  const visorShield = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.195, 0.19, 0.095, 24, 1, true, -1.05, 2.1)),
    neonVisorMat,
  );
  visorShield.rotation.x = 0.06;
  visorGroup.add(visorShield);
  const visorBar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.196, 0.009, 8, 24, 2.15)),
    goldMat,
  );
  visorBar.rotation.x = Math.PI / 2;
  visorBar.rotation.z = -Math.PI / 2 - 1.075;
  visorBar.position.y = 0.048;
  visorGroup.add(visorBar);

  // 8. Бархатный шарф
  const scarfGroup = makeAcc("scarf-crimson", bodyGroup);
  scarfGroup.position.set(0, 0.135, 0.015);
  const scarfWrap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.195, 0.048, 12, 26)),
    crimsonSilkMat,
  );
  scarfWrap.rotation.x = Math.PI / 2 + 0.15;
  scarfGroup.add(scarfWrap);
  const scarfTail1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.075, 0.22, 0.032)),
    crimsonSilkMat,
  );
  scarfTail1.position.set(0.065, -0.1, 0.185);
  scarfTail1.rotation.set(-0.22, 0, -0.15);
  scarfGroup.add(scarfTail1);
  const scarfTail2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.065, 0.17, 0.028)),
    crimsonSilkMat,
  );
  scarfTail2.position.set(-0.025, -0.085, 0.195);
  scarfTail2.rotation.set(-0.24, 0, 0.1);
  scarfGroup.add(scarfTail2);

  // 9. Смокинг и бабочка
  const tuxGroup = makeAcc("bowtie-tux", bodyGroup);
  tuxGroup.position.set(0, 0.05, 0.04);
  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.085, 0.28, 0.035)),
      darkClothMat,
    );
    lapel.position.set(side * 0.115, -0.05, 0.15);
    lapel.rotation.set(-0.2, side * 0.28, side * 0.24);
    tuxGroup.add(lapel);
  }
  const bowWingGeo = trackGeo(new THREE.ConeGeometry(0.048, 0.08, 6));
  const bowLeft = new THREE.Mesh(bowWingGeo, crimsonSilkMat);
  bowLeft.rotation.z = -Math.PI / 2;
  bowLeft.position.set(-0.045, 0.06, 0.18);
  tuxGroup.add(bowLeft);
  const bowRight = new THREE.Mesh(bowWingGeo, crimsonSilkMat);
  bowRight.rotation.z = Math.PI / 2;
  bowRight.position.set(0.045, 0.06, 0.18);
  tuxGroup.add(bowRight);
  const bowKnot = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.024, 12, 10)),
    goldMat,
  );
  bowKnot.position.set(0, 0.06, 0.188);
  tuxGroup.add(bowKnot);

  // 10. Платиновая цепь
  const chainGroup = makeAcc("chain-iced", bodyGroup);
  chainGroup.position.set(0, 0.115, 0.02);
  const chainLoop = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.205, 0.024, 12, 30)),
    goldMat,
  );
  chainLoop.rotation.x = Math.PI / 2 + 0.34;
  chainGroup.add(chainLoop);
  const medal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.018, 8)),
    goldMat,
  );
  medal.rotation.x = Math.PI / 2 - 0.15;
  medal.position.set(0, -0.1, 0.235);
  chainGroup.add(medal);
  const medalDia = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.036, 0)),
    diamondMat,
  );
  medalDia.position.set(0, -0.1, 0.248);
  chainGroup.add(medalDia);

  // 11. Искры удачи (орбита)
  const embersGroup = makeAcc("aura-embers", root);
  const embersOrbit = new THREE.Group();
  embersGroup.add(embersOrbit);
  const emberGeo = trackGeo(new THREE.SphereGeometry(0.028, 12, 10));
  const emberMat = trackMat(
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#fbbf24") }),
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const orb = new THREE.Mesh(emberGeo, emberMat);
    orb.position.set(
      Math.cos(a) * 0.52,
      -0.05 + Math.sin(a * 2) * 0.18,
      Math.sin(a) * 0.44,
    );
    embersOrbit.add(orb);
  }

  // 12. Королевское сияние (орбита)
  const royaleGroup = makeAcc("aura-royale", root);
  const royaleOrbit = new THREE.Group();
  royaleGroup.add(royaleOrbit);
  const royaleRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.56, 0.011, 10, 48)),
    goldMat,
  );
  royaleRing.rotation.x = Math.PI / 2 - 0.28;
  royaleRing.rotation.y = 0.22;
  royaleGroup.add(royaleRing);
  const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.038, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const c = new THREE.Mesh(
      crystalGeo,
      i % 2 === 0 ? emeraldGemMat : diamondMat,
    );
    c.position.set(
      Math.cos(a) * 0.56,
      Math.sin(a) * 0.14,
      Math.sin(a) * 0.52,
    );
    royaleOrbit.add(c);
  }

  return {
    root,
    bodyGroup,
    headPivot,
    leftEarPivot,
    rightEarPivot,
    leftEyelid,
    rightEyelid,
    tailPivot,
    accessoryGroups,
    haloOrbit,
    embersOrbit,
    royaleOrbit,
    disposables: { geometries, materials, textures },
  };
}

export function FoxLogo3D({
  size = 40,
  celebrateKey = 0,
  equipped,
  className,
}: {
  size?: number;
  celebrateKey?: number;
  equipped?: Partial<Record<FoxSlot, string>>;
  className?: string;
}) {
  const storeEquipped = useStore((s) => s.foxWardrobe?.equipped);
  const activeOutfit = equipped ?? storeEquipped ?? {};
  const outfitRef = useRef<Partial<Record<FoxSlot, string>>>(activeOutfit);
  outfitRef.current = activeOutfit;

  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<FoxRig | null>(null);
  const celebrateRef = useRef(0);
  const [webglReady, setWebglReady] = useState(true);

  const syncAccessories = (
    rig: FoxRig | null,
    outfit: Partial<Record<FoxSlot, string>>,
  ) => {
    if (!rig) return;
    const equippedIds = new Set(Object.values(outfit).filter(Boolean));
    Object.entries(rig.accessoryGroups).forEach(([id, group]) => {
      group.visible = equippedIds.has(id);
    });
  };

  useEffect(() => {
    syncAccessories(rigRef.current, activeOutfit);
  }, [activeOutfit]);

  useEffect(() => {
    if (celebrateKey > 0) {
      celebrateRef.current = 1;
    }
  }, [celebrateKey]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) {
      setWebglReady(false);
      return;
    }

    const support = probeWebGLSupport();
    if (!support.supported) {
      setWebglReady(false);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !support.isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const dpr = support.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = false;

    const canvas = renderer.domElement;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    canvas.style.display = "block";
    el.innerHTML = "";
    el.appendChild(canvas);
    setWebglReady(true);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(29, 1, 0.1, 20);
    camera.position.set(0.24, 0.22, 2.02);
    camera.lookAt(0.03, 0.09, 0.04);

    // Трёхточечное студийное освещение
    const hemi = new THREE.HemisphereLight("#fff4e0", "#1b2135", 1.25);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight("#ffe4bc", 2.1);
    keyLight.position.set(2.2, 3.0, 2.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#ffa200", 1.85);
    rimLight.position.set(-2.4, 1.6, -1.6);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight("#93c5fd", 0.65);
    fillLight.position.set(-2.0, -0.4, 2.2);
    scene.add(fillLight);

    const pivot = new THREE.Group();
    pivot.rotation.y = -0.2;
    scene.add(pivot);

    const rig = buildRealisticFox();
    rigRef.current = rig;
    syncAccessories(rig, outfitRef.current);
    pivot.add(rig.root);

    const pointer = { x: 0, y: 0, hover: false };
    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      pointer.x = THREE.MathUtils.clamp((e.clientX - cx) / 260, -1, 1);
      pointer.y = THREE.MathUtils.clamp((e.clientY - cy) / 220, -1, 1);
    };
    const onEnter = () => {
      pointer.hover = true;
    };
    const onLeave = () => {
      pointer.hover = false;
    };
    const onTap = () => {
      celebrateRef.current = 1;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("click", onTap);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let nodImpulse = 0;
    let nextBlink = 2.8;
    let blinkProgress = -1;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (celebrateRef.current > 0) {
        nodImpulse = 0.7;
        celebrateRef.current = 0;
      }

      if (nodImpulse > 0) {
        nodImpulse = Math.max(0, nodImpulse - dt);
        const p = 1 - nodImpulse / 0.7;
        rig.bodyGroup.position.y = -0.18 + Math.sin(p * Math.PI) * 0.065;
        pivot.rotation.y = -0.2 + Math.sin(p * Math.PI * 2) * 0.32;
      } else {
        rig.bodyGroup.position.y = -0.18 + Math.sin(elapsed * 1.9) * 0.01;
        const targetPivotY =
          -0.2 + pointer.x * 0.16 + Math.sin(elapsed * 0.75) * 0.05;
        pivot.rotation.y = THREE.MathUtils.damp(
          pivot.rotation.y,
          targetPivotY,
          4.5,
          dt,
        );
      }

      // Плавное слежение головой за курсором
      const targetHeadY = pointer.x * 0.34 + Math.sin(elapsed * 1.05) * 0.04;
      const targetHeadX =
        pointer.y * 0.17 +
        Math.sin(elapsed * 1.8) * 0.025 +
        (nodImpulse > 0 ? Math.sin((nodImpulse / 0.7) * Math.PI) * -0.18 : 0);

      rig.headPivot.rotation.y = THREE.MathUtils.damp(
        rig.headPivot.rotation.y,
        targetHeadY,
        7.5,
        dt,
      );
      rig.headPivot.rotation.x = THREE.MathUtils.damp(
        rig.headPivot.rotation.x,
        targetHeadX,
        7.5,
        dt,
      );
      rig.headPivot.rotation.z = THREE.MathUtils.damp(
        rig.headPivot.rotation.z,
        pointer.x * -0.07,
        6,
        dt,
      );

      // Естественное моргание век
      if (elapsed >= nextBlink && blinkProgress < 0) {
        blinkProgress = 0;
        nextBlink = elapsed + 3.1 + (Math.sin(elapsed * 13.7) * 0.5 + 0.5) * 2.4;
      }
      let lidAngle = -Math.PI * 0.54;
      if (blinkProgress >= 0) {
        blinkProgress += dt / 0.16;
        if (blinkProgress >= 1) {
          blinkProgress = -1;
        } else {
          const closed = Math.sin(blinkProgress * Math.PI);
          lidAngle = THREE.MathUtils.lerp(-Math.PI * 0.54, 0.16, closed);
        }
      }
      rig.leftEyelid.rotation.x = lidAngle;
      rig.rightEyelid.rotation.x = lidAngle;

      // Покачивание хвоста и живые ушки
      const wagSpeed = pointer.hover || nodImpulse > 0 ? 5.8 : 2.3;
      rig.tailPivot.rotation.z = Math.sin(elapsed * wagSpeed) * 0.1;
      rig.tailPivot.rotation.y = Math.cos(elapsed * wagSpeed * 0.7) * 0.08;

      const twitchWindow = Math.sin(elapsed * 3.7);
      const earTwitch =
        twitchWindow > 0.94 ? Math.sin(elapsed * 26) * 0.085 : 0;
      const perkBoost = pointer.hover ? 0.05 : 0;
      rig.leftEarPivot.rotation.z = 0.28 - perkBoost + earTwitch;
      rig.rightEarPivot.rotation.z = -0.28 + perkBoost - earTwitch * 0.4;

      if (rig.haloOrbit) rig.haloOrbit.rotation.y = elapsed * 1.1;
      if (rig.embersOrbit) {
        embersOrbitTick(rig.embersOrbit, elapsed);
      }
      if (rig.royaleOrbit) {
        rig.royaleOrbit.rotation.y = elapsed * 0.9;
        rig.royaleOrbit.rotation.z = Math.sin(elapsed * 0.7) * 0.14;
      }

      renderer.render(scene, camera);

      if (support.isSoftwareGl) {
        afterDraw(() => {
          if (!disposed) frameId = requestAnimationFrame(tick);
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    renderer.render(scene, camera);
    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      rigRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("click", onTap);
      rig.disposables.geometries.forEach((g) => g.dispose());
      rig.disposables.materials.forEach((m) => m.dispose());
      rig.disposables.textures.forEach((t) => t.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (canvas.parentNode === el) {
        el.removeChild(canvas);
      }
    };
  }, [size]);

  return (
    <div
      className={cn(
        "fox-logo-shell relative grid shrink-0 place-items-center overflow-hidden rounded-xl border border-[#FFA200]/50 bg-gradient-to-br from-[#232738] via-[#1A1D2A] to-[#11131C] shadow-[0_0_20px_rgba(255,162,0,0.22),inset_0_1px_0_rgba(255,255,255,0.14)] transition-transform duration-200 hover:scale-105 active:scale-95",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,162,0,0.24),transparent_68%)]"
      />
      <div
        ref={containerRef}
        className={cn("relative z-10 h-full w-full", !webglReady && "opacity-0")}
      />
      {!webglReady && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center p-0.5">
          <FallbackFoxEmblem
            size={Math.max(24, size - 4)}
            equipped={activeOutfit}
          />
        </div>
      )}
    </div>
  );
}

function embersOrbitTick(orbit: THREE.Group, elapsed: number) {
  orbit.rotation.y = elapsed * 1.4;
  orbit.children.forEach((child, idx) => {
    child.position.y = Math.sin(elapsed * 2.5 + idx * 1.1) * 0.14;
  });
}
