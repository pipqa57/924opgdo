import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import foxModelUrl from "@/assets/models/fox.glb?url";
import { cn } from "@/lib/format";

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

function FallbackFoxEmblem({
  size,
  onClick,
}: {
  size: number;
  onClick?: () => void;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      onClick={onClick}
      className="block select-none drop-shadow-[0_4px_12px_rgba(255,162,0,0.4)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="foxFurGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFB830" />
          <stop offset="100%" stopColor="#E66400" />
        </linearGradient>
      </defs>
      <path d="M46 49 Q58 43 56 29 Q51 34 45 40 Z" fill="#FF8C00" />
      <path d="M56 29 Q58 34 54 37 Q51 33 56 29 Z" fill="#FFF4E8" />
      <polygon points="15,28 11,8 27,18" fill="#FF8C00" />
      <polygon points="15,24 13,12 23,19" fill="#FFF4E8" />
      <polygon points="49,28 53,8 37,18" fill="#FF8C00" />
      <polygon points="49,24 51,12 41,19" fill="#FFF4E8" />
      <polygon
        points="12,28 32,16 52,28 45,45 32,53 19,45"
        fill="url(#foxFurGold)"
      />
      <polygon points="13,29 27,39 32,52 19,45" fill="#FFF4E8" />
      <polygon points="51,29 37,39 32,52 45,45" fill="#FFF4E8" />
      <polygon points="20,31 26,33 23,36" fill="#10D981" />
      <polygon points="44,31 38,33 41,36" fill="#10D981" />
      <polygon points="29,46 35,46 32,51" fill="#141720" />
    </svg>
  );
}

export function FoxLogo3D({
  size = 50,
  celebrateKey = 0,
  className,
}: {
  size?: number;
  celebrateKey?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const celebrateRef = useRef(0);
  const [webglReady, setWebglReady] = useState(true);
  const [modelLoaded, setModelLoaded] = useState(false);

  useEffect(() => {
    if (celebrateKey > 0) {
      celebrateRef.current = 1;
    }
  }, [celebrateKey]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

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
    renderer.toneMappingExposure = 1.2;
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

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    camera.position.set(0.55, 0.42, 2.35);
    camera.lookAt(0, 0.1, 0);

    const hemi = new THREE.HemisphereLight("#fff1d6", "#1a1e2e", 1.25);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight("#ffd9a0", 2.4);
    keyLight.position.set(2.5, 3.2, 3.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#ffa200", 1.8);
    rimLight.position.set(-2.5, 1.5, -1.8);
    scene.add(rimLight);

    const pivot = new THREE.Group();
    pivot.rotation.y = -0.34;
    scene.add(pivot);

    // Декоративные кастомные детали для лисы LUMEN CASINO (золотой ошейник и монета-жетон)
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ffb82e"),
      metalness: 0.88,
      roughness: 0.18,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#10d981"),
      emissive: new THREE.Color("#10d981"),
      emissiveIntensity: 0.85,
      metalness: 0.15,
      roughness: 0.2,
    });
    const pedestalGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.09, 24);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#23283b"),
      metalness: 0.55,
      roughness: 0.35,
    });
    const pedestalRingGeo = new THREE.TorusGeometry(0.64, 0.025, 10, 32);
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.58;
    const pedestalRing = new THREE.Mesh(pedestalRingGeo, goldMat);
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.y = -0.53;
    pivot.add(pedestal);
    pivot.add(pedestalRing);

    let foxScene: THREE.Group | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let surveyAction: THREE.AnimationAction | null = null;
    let runAction: THREE.AnimationAction | null = null;
    let headBone: THREE.Object3D | null = null;
    let collarTag: THREE.Group | null = null;
    let runTimer = 0;

    const collarRingGeo = new THREE.TorusGeometry(9.2, 1.35, 10, 24);
    const coinGeo = new THREE.CylinderGeometry(3.4, 3.4, 1.2, 16);
    const gemGeo = new THREE.OctahedronGeometry(2.0, 0);

    let disposed = false;
    const loader = new GLTFLoader();
    loader.load(
      foxModelUrl,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        foxScene = model;

        // Кастомизируем материал модели под тёплый янтарно-рыжий стиль LUMEN CASINO
        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.frustumCulled = false;
            const mat = obj.material;
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.color = new THREE.Color("#ffbe78");
              mat.roughness = 0.48;
              mat.metalness = 0.06;
              mat.envMapIntensity = 1.2;
              if (mat.map) {
                mat.map.colorSpace = THREE.SRGBColorSpace;
                mat.map.anisotropy = Math.min(
                  4,
                  renderer.capabilities.getMaxAnisotropy(),
                );
              }
              mat.needsUpdate = true;
            }
          }
        });

        // Нормализуем масштаб и позицию модели
        const rawBox = new THREE.Box3().setFromObject(model);
        const sizeVec = new THREE.Vector3();
        const centerVec = new THREE.Vector3();
        rawBox.getSize(sizeVec);
        rawBox.getCenter(centerVec);
        const maxDim = Math.max(sizeVec.x, sizeVec.y, sizeVec.z) || 1;
        const targetScale = 1.28 / maxDim;
        model.scale.setScalar(targetScale);
        model.position.set(
          -centerVec.x * targetScale,
          -rawBox.min.y * targetScale - 0.52,
          -centerVec.z * targetScale,
        );
        pivot.add(model);

        // Прикрепляем золотой кастомный ошейник-жетон к шейной кости
        const neckBone = model.getObjectByName("b_Neck_04");
        headBone = model.getObjectByName("b_Head_05") ?? null;
        if (neckBone) {
          const collarGroup = new THREE.Group();
          const ring = new THREE.Mesh(collarRingGeo, goldMat);
          ring.rotation.x = Math.PI / 2 - 0.28;
          ring.position.set(0, 1.5, 0);
          collarGroup.add(ring);

          const medallion = new THREE.Group();
          medallion.position.set(0, 0.5, 9.8);
          const coin = new THREE.Mesh(coinGeo, goldMat);
          coin.rotation.x = Math.PI / 2;
          medallion.add(coin);
          const gem = new THREE.Mesh(gemGeo, gemMat);
          gem.position.z = 0.7;
          gem.scale.set(0.9, 1.1, 0.5);
          medallion.add(gem);
          collarGroup.add(medallion);
          collarTag = medallion;

          neckBone.add(collarGroup);
        }

        // Анимации из GLB: Survey (осмотр) и Run (празднование/наведение)
        if (gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          const surveyClip =
            THREE.AnimationClip.findByName(gltf.animations, "Survey") ??
            gltf.animations[0];
          const runClip =
            THREE.AnimationClip.findByName(gltf.animations, "Run") ??
            gltf.animations[gltf.animations.length - 1];

          surveyAction = mixer.clipAction(surveyClip);
          surveyAction.setEffectiveTimeScale(0.85);
          surveyAction.play();

          runAction = mixer.clipAction(runClip);
          runAction.setEffectiveTimeScale(1.15);
          runAction.setEffectiveWeight(0);
          runAction.play();
        }

        setModelLoaded(true);
        renderer.render(scene, camera);
      },
      undefined,
      () => {
        if (!disposed) {
          setWebglReady(false);
        }
      },
    );

    const pointer = { x: 0, y: 0, hover: false };
    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      pointer.x = THREE.MathUtils.clamp((e.clientX - cx) / 280, -1, 1);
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

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let spinImpulse = 0;
    let runBlend = 0;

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
        spinImpulse = Math.PI * 2;
        runTimer = 2.1;
        celebrateRef.current = 0;
      }

      if (spinImpulse > 0.01) {
        const step = Math.min(spinImpulse, dt * 10.5);
        spinImpulse -= step;
        pivot.rotation.y += step;
      } else {
        const idleTurn = -0.34 + pointer.x * 0.24 + Math.sin(elapsed * 0.8) * 0.08;
        pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, idleTurn, 5, dt);
      }

      if (runTimer > 0) runTimer = Math.max(0, runTimer - dt);
      const wantRun = runTimer > 0 || pointer.hover ? 1 : 0;
      runBlend = THREE.MathUtils.damp(runBlend, wantRun, 6, dt);

      if (mixer) {
        mixer.update(dt);
        if (surveyAction && runAction) {
          surveyAction.setEffectiveWeight(1 - runBlend);
          runAction.setEffectiveWeight(runBlend);
        }
      }

      if (headBone) {
        headBone.rotation.y += pointer.x * 0.22;
        headBone.rotation.x += pointer.y * 0.14;
      }
      if (collarTag) {
        collarTag.rotation.y = elapsed * 2.2;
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
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("click", onTap);
      mixer?.stopAllAction();
      if (foxScene) {
        foxScene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material)
              ? obj.material
              : [obj.material];
            mats.forEach((m) => {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.map?.dispose();
              }
              m?.dispose();
            });
          }
        });
      }
      pedestalGeo.dispose();
      pedestalMat.dispose();
      pedestalRingGeo.dispose();
      collarRingGeo.dispose();
      coinGeo.dispose();
      gemGeo.dispose();
      goldMat.dispose();
      gemMat.dispose();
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
        "fox-logo-shell relative grid shrink-0 place-items-center overflow-hidden rounded-xl border border-[#FFA200]/40 bg-gradient-to-br from-[#232738] via-[#191C28] to-[#11131C] shadow-[0_0_20px_rgba(255,162,0,0.22),inset_0_1px_0_rgba(255,255,255,0.14)] transition-transform duration-200 hover:scale-105 active:scale-95",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(255,162,0,0.26),transparent_65%)]"
      />
      <div
        ref={containerRef}
        className={cn(
          "relative z-10 h-full w-full",
          (!webglReady || !modelLoaded) && "opacity-0",
        )}
      />
      {(!webglReady || !modelLoaded) && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center p-1">
          <FallbackFoxEmblem size={Math.max(24, size - 6)} />
        </div>
      )}
    </div>
  );
}
