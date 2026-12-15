import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  applyAvatarMoodColors,
  buildKernelAvatar,
  buildWorkstationStage,
  ProceduralAvatarRig,
} from '../three/buildKernelAvatar';
import { AvatarMood, CameraPresetId, computeAvatarNormalization } from '../utils/avatarAssistantLogic';

export interface UploadedModelPayload {
  id: number;
  name: string;
  buffer: ArrayBuffer;
}

interface AvatarSceneStageProps {
  mood: AvatarMood;
  isSpeaking: boolean;
  isListening: boolean;
  speechLevelRef: React.MutableRefObject<number>;
  cameraPreset: CameraPresetId;
  customModel: UploadedModelPayload | null;
  selectedClipName: string;
  onClipsDiscovered: (clips: string[]) => void;
  onModelLoadError: (msg: string | null) => void;
  onDropModelFile: (file: File) => void;
}

const CAMERA_PRESETS: Record<CameraPresetId, { pos: [number, number, number]; target: [number, number, number] }> = {
  portrait: { pos: [0, 1.52, 2.58], target: [0, 1.18, 0] },
  'full-body': { pos: [0.28, 1.32, 4.18], target: [0, 0.62, 0] },
  workstation: { pos: [-1.85, 1.66, 3.72], target: [0, 0.72, 0] },
};

// Module-scope scratch math objects (zero GC in render loop)
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material?.dispose();
      }
    }
  });
}

export function AvatarSceneStage({
  mood,
  isSpeaking,
  isListening,
  speechLevelRef,
  cameraPreset,
  customModel,
  selectedClipName,
  onClipsDiscovered,
  onModelLoadError,
  onDropModelFile,
}: AvatarSceneStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // Refs synced from React props so WebGL canvas is mounted once
  const stateRef = useRef({
    mood,
    isSpeaking,
    isListening,
    cameraPreset,
    selectedClipName,
  });
  stateRef.current = { mood, isSpeaking, isListening, cameraPreset, selectedClipName };

  const callbacksRef = useRef({ onClipsDiscovered, onModelLoadError });
  callbacksRef.current = { onClipsDiscovered, onModelLoadError };

  const customSlotRef = useRef<{
    scene: THREE.Scene | null;
    proceduralRig: ProceduralAvatarRig | null;
    customRoot: THREE.Group | null;
    mixer: THREE.AnimationMixer | null;
    actions: Map<string, THREE.AnimationAction>;
    activeAction: THREE.AnimationAction | null;
    morphMeshes: { mesh: THREE.Mesh; indices: number[] }[];
    headBone: THREE.Object3D | null;
    jawBone: THREE.Object3D | null;
    transitionCamera: boolean;
  }>({
    scene: null,
    proceduralRig: null,
    customRoot: null,
    mixer: null,
    actions: new Map(),
    activeAction: null,
    morphMeshes: [],
    headBone: null,
    jawBone: null,
    transitionCamera: false,
  });

  useEffect(() => {
    customSlotRef.current.transitionCamera = true;
  }, [cameraPreset]);

  // Switch active GLTF animation clip when user selects one
  useEffect(() => {
    const slot = customSlotRef.current;
    if (!slot.mixer || !selectedClipName) return;
    const nextAction = slot.actions.get(selectedClipName);
    if (!nextAction || nextAction === slot.activeAction) return;
    if (slot.activeAction) {
      slot.activeAction.fadeOut(0.25);
    }
    nextAction.reset().fadeIn(0.25).play();
    slot.activeAction = nextAction;
  }, [selectedClipName]);

  // Load or clear custom .glb / .gltf character model
  useEffect(() => {
    const slot = customSlotRef.current;
    const scene = slot.scene;
    if (!scene) return;

    if (!customModel) {
      if (slot.customRoot) {
        scene.remove(slot.customRoot);
        disposeObjectTree(slot.customRoot);
        slot.customRoot = null;
      }
      slot.mixer = null;
      slot.actions.clear();
      slot.activeAction = null;
      slot.morphMeshes = [];
      slot.headBone = null;
      slot.jawBone = null;
      if (slot.proceduralRig) {
        slot.proceduralRig.root.visible = true;
      }
      callbacksRef.current.onClipsDiscovered([]);
      callbacksRef.current.onModelLoadError(null);
      return;
    }

    const loader = new GLTFLoader();
    try {
      loader.parse(
        customModel.buffer.slice(0),
        '',
        (gltf) => {
          if (slot.customRoot) {
            scene.remove(slot.customRoot);
            disposeObjectTree(slot.customRoot);
          }

          const model = gltf.scene;
          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });

          // Normalize scale & center bottom-center at pedestal y = 0
          const box = new THREE.Box3().setFromObject(model);
          const norm = computeAvatarNormalization(
            {
              minX: box.min.x,
              minY: box.min.y,
              minZ: box.min.z,
              maxX: box.max.x,
              maxY: box.max.y,
              maxZ: box.max.z,
            },
            1.85
          );
          model.scale.setScalar(norm.scale);
          model.position.set(norm.offsetX, norm.offsetY, norm.offsetZ);

          const wrapper = new THREE.Group();
          wrapper.add(model);
          scene.add(wrapper);
          slot.customRoot = wrapper;

          if (slot.proceduralRig) {
            slot.proceduralRig.root.visible = false;
          }

          // Discover morph targets & head/jaw bones for speech animation
          const morphMeshes: { mesh: THREE.Mesh; indices: number[] }[] = [];
          let headBone: THREE.Object3D | null = null;
          let jawBone: THREE.Object3D | null = null;
          model.traverse((obj) => {
            const lowerName = obj.name.toLowerCase();
            if (!headBone && lowerName.includes('head')) headBone = obj;
            if (!jawBone && lowerName.includes('jaw')) jawBone = obj;
            if ((obj as THREE.Mesh).isMesh) {
              const m = obj as THREE.Mesh;
              if (m.morphTargetDictionary && m.morphTargetInfluences) {
                const indices: number[] = [];
                for (const [key, idx] of Object.entries(m.morphTargetDictionary)) {
                  const k = key.toLowerCase();
                  if (
                    k.includes('mouth') ||
                    k.includes('jaw') ||
                    k.includes('viseme') ||
                    k.includes('aa') ||
                    k.includes('mth')
                  ) {
                    indices.push(idx);
                  }
                }
                if (indices.length === 0 && m.morphTargetInfluences.length > 0) {
                  indices.push(0);
                }
                if (indices.length > 0) morphMeshes.push({ mesh: m, indices });
              }
            }
          });
          slot.morphMeshes = morphMeshes;
          slot.headBone = headBone;
          slot.jawBone = jawBone;

          // Setup AnimationMixer for embedded GLTF clips
          slot.actions.clear();
          slot.activeAction = null;
          const clipNames: string[] = [];
          if (gltf.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(model);
            slot.mixer = mixer;
            gltf.animations.forEach((clip, idx) => {
              const name = clip.name || `Clip ${idx + 1}`;
              clipNames.push(name);
              const action = mixer.clipAction(clip);
              slot.actions.set(name, action);
            });
            const firstAction = slot.actions.get(clipNames[0]);
            if (firstAction) {
              firstAction.play();
              slot.activeAction = firstAction;
            }
          } else {
            slot.mixer = null;
          }

          callbacksRef.current.onClipsDiscovered(clipNames);
          callbacksRef.current.onModelLoadError(null);
        },
        (error) => {
          console.error('GLTFLoader error:', error);
          callbacksRef.current.onModelLoadError(
            'Could not parse that 3D character file. Make sure it is a valid binary .glb or self-contained .gltf model.'
          );
        }
      );
    } catch {
      callbacksRef.current.onModelLoadError(
        'Failed to load the 3D character buffer. Try exporting as a single .glb file.'
      );
    }
  }, [customModel]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1222);
    scene.fog = new THREE.FogExp2(0x0b1222, 0.065);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    const initialPreset = CAMERA_PRESETS[stateRef.current.cameraPreset];
    camera.position.set(...initialPreset.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio IBL Environment Map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.85);
    keyLight.position.set(2.8, 4.2, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.5;
    keyLight.shadow.camera.right = 2.5;
    keyLight.shadow.camera.top = 3;
    keyLight.shadow.camera.bottom = -1;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimLight.position.set(-2.5, 2.8, -3.0);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(...initialPreset.target);
    controls.minDistance = 1.3;
    controls.maxDistance = 6.5;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.addEventListener('start', () => {
      customSlotRef.current.transitionCamera = false;
    });

    const stage = buildWorkstationStage(renderer.capabilities.getMaxAnisotropy());
    scene.add(stage.stageGroup);

    const proceduralRig = buildKernelAvatar('companion');
    scene.add(proceduralRig.root);

    customSlotRef.current.scene = scene;
    customSlotRef.current.proceduralRig = proceduralRig;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    const startTimeMs = performance.now();
    let prevTimeMs = startTimeMs;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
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
    }

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const delta = Math.min((nowMs - prevTimeMs) / 1000, 0.1);
      prevTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;
      const currentState = stateRef.current;
      const slot = customSlotRef.current;

      // Smooth damped camera preset transitions
      if (slot.transitionCamera) {
        const preset = CAMERA_PRESETS[currentState.cameraPreset];
        _desiredCamPos.set(...preset.pos);
        _desiredTarget.set(...preset.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 5.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _desiredTarget.x, 5.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _desiredTarget.y, 5.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _desiredTarget.z, 5.5, delta);

        if (
          camera.position.distanceTo(_desiredCamPos) < 0.015 &&
          controls.target.distanceTo(_desiredTarget) < 0.015
        ) {
          slot.transitionCamera = false;
        }
      }

      controls.update();

      const amp = currentState.isSpeaking
        ? Math.max(0.22, speechLevelRef.current, (Math.sin(elapsed * 16) + 1) * 0.32)
        : 0;

      // Animate procedural built-in companion when active
      if (proceduralRig.root.visible) {
        applyAvatarMoodColors(
          proceduralRig,
          currentState.mood,
          currentState.isSpeaking,
          currentState.isListening
        );

        // Gentle breathing & attentive head motion
        proceduralRig.torsoGroup.position.y = 0.74 + Math.sin(elapsed * 1.9) * 0.012;
        const targetHeadPitch = currentState.isListening
          ? -0.08
          : currentState.isSpeaking
          ? Math.sin(elapsed * 4.5) * 0.06
          : Math.sin(elapsed * 0.9) * 0.03;
        const targetHeadYaw = currentState.isSpeaking
          ? Math.sin(elapsed * 2.4) * 0.1
          : Math.sin(elapsed * 0.6) * 0.08;

        proceduralRig.headGroup.rotation.x = THREE.MathUtils.damp(
          proceduralRig.headGroup.rotation.x,
          targetHeadPitch,
          6,
          delta
        );
        proceduralRig.headGroup.rotation.y = THREE.MathUtils.damp(
          proceduralRig.headGroup.rotation.y,
          targetHeadYaw,
          6,
          delta
        );

        // Arm expressive gestures during speech
        const gestureWave = currentState.isSpeaking ? Math.sin(elapsed * 5.2) * 0.16 : 0;
        proceduralRig.leftArmGroup.rotation.x = THREE.MathUtils.damp(
          proceduralRig.leftArmGroup.rotation.x,
          currentState.isSpeaking ? -0.28 + gestureWave : Math.sin(elapsed * 1.4) * 0.03,
          6,
          delta
        );
        proceduralRig.rightArmGroup.rotation.x = THREE.MathUtils.damp(
          proceduralRig.rightArmGroup.rotation.x,
          currentState.isSpeaking ? -0.34 - gestureWave : -Math.sin(elapsed * 1.4) * 0.03,
          6,
          delta
        );

        // Speaking jaw & voice bar modulation
        proceduralRig.jawGroup.position.y = THREE.MathUtils.damp(
          proceduralRig.jawGroup.position.y,
          0.125 - amp * 0.025,
          18,
          delta
        );
        proceduralRig.voiceBars.forEach((bar, i) => {
          const wave = currentState.isSpeaking
            ? 0.45 + Math.abs(Math.sin(elapsed * 18 + i * 1.1)) * (0.9 + amp)
            : 0.35;
          bar.scale.y = wave;
        });
      }

      // Animate custom GLB/GLTF model when loaded
      if (slot.customRoot) {
        if (slot.mixer) {
          slot.mixer.update(delta);
        } else {
          // Subtle idle breathing for static unrigged GLB characters
          slot.customRoot.position.y = Math.sin(elapsed * 1.8) * 0.012;
        }

        for (const entry of slot.morphMeshes) {
          for (const idx of entry.indices) {
            if (entry.mesh.morphTargetInfluences) {
              entry.mesh.morphTargetInfluences[idx] = THREE.MathUtils.damp(
                entry.mesh.morphTargetInfluences[idx],
                amp,
                16,
                delta
              );
            }
          }
        }

        if (slot.jawBone) {
          slot.jawBone.rotation.x = THREE.MathUtils.damp(
            slot.jawBone.rotation.x,
            amp * 0.35,
            16,
            delta
          );
        }
        if (slot.headBone && !slot.mixer) {
          slot.headBone.rotation.y = Math.sin(elapsed * 0.8) * 0.08;
        }
      }

      stage.haloRing.rotation.z = -Math.PI * 0.1 + Math.sin(elapsed * 0.4) * 0.04;

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      stage.dispose();
      proceduralRig.dispose();
      if (customSlotRef.current.customRoot) {
        disposeObjectTree(customSlotRef.current.customRoot);
      }
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onDropModelFile(file);
      }}
    >
      <div
        ref={mountRef}
        data-testid="avatar-3d-viewport"
        className="h-full w-full"
        aria-label="Interactive 3D Linux Avatar Viewport. Drag to orbit or drop a .glb/.gltf model."
      />

      {isDragOver && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center border-2 border-dashed border-sky-400 bg-slate-950/80">
          <p className="font-display text-lg font-semibold text-sky-300">
            Drop .glb or .gltf 3D Character Model to Set System Avatar
          </p>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 p-6 text-center">
          <p className="font-display text-base font-semibold text-white">
            WebGL Graphics Context Paused
          </p>
          <p className="mt-1 text-xs text-slate-300">
            The browser GPU context was suspended. Reload the page to restore the 3D avatar stage.
          </p>
        </div>
      )}
    </div>
  );
}
