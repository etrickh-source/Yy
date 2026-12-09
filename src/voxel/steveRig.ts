import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import steveGlbUrl from '../../Steve.glb?url';

export interface SteveHandInstance {
  group: THREE.Group;
  updatePose: (gripAmount: number, swingAmount: number) => void;
}

export interface SteveBodyInstance {
  group: THREE.Group;
  update: (
    dt: number,
    headWorldPos: THREE.Vector3,
    rigY: number,
    yaw: number,
    moveSpeed: number,
    visible: boolean
  ) => void;
}

interface BoneControl {
  bone: THREE.Object3D;
  restQuat: THREE.Quaternion;
  pitchAxis: THREE.Vector3;
}

let cachedTemplatePromise: Promise<THREE.Group | null> | null = null;
let cachedTemplate: THREE.Group | null = null;

export function getLoadedSteveTemplate(): THREE.Group | null {
  return cachedTemplate;
}

export function loadSteveTemplate(): Promise<THREE.Group | null> {
  if (cachedTemplate) return Promise.resolve(cachedTemplate);
  if (!cachedTemplatePromise) {
    cachedTemplatePromise = new Promise((resolve) => {
      const loader = new GLTFLoader();
      loader.load(
        steveGlbUrl,
        (gltf) => {
          const root = gltf.scene;
          root.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.frustumCulled = false;
            }
          });
          cachedTemplate = root;
          resolve(root);
        },
        undefined,
        (err) => {
          console.error('Failed to load Steve.glb:', err);
          resolve(null);
        }
      );
    });
  }
  return cachedTemplatePromise;
}

function makeBoneControl(root: THREE.Object3D, boneName: string, modelAxis: THREE.Vector3): BoneControl | null {
  const bone = root.getObjectByName(boneName);
  if (!bone) return null;
  root.updateMatrixWorld(true);
  const wq = new THREE.Quaternion();
  bone.getWorldQuaternion(wq);
  const pitchAxis = modelAxis.clone().applyQuaternion(wq.invert()).normalize();
  return {
    bone,
    restQuat: bone.quaternion.clone(),
    pitchAxis,
  };
}

function applyBoneAngle(ctrl: BoneControl | null, angle: number, tmpQuat: THREE.Quaternion) {
  if (!ctrl) return;
  tmpQuat.setFromAxisAngle(ctrl.pitchAxis, angle);
  ctrl.bone.quaternion.copy(ctrl.restQuat).multiply(tmpQuat);
}

export function createSteveHandRig(template: THREE.Group, isLeft: boolean): SteveHandInstance {
  const clone = SkeletonUtils.clone(template);
  const targetMeshName = isLeft ? 'steve_arm_left' : 'steve_arm_right';

  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.visible = obj.name === targetMeshName;
      obj.frustumCulled = false;
    }
  });

  // Align palm/fist near (0,0,0), with forearm extending back along +Z and front of arm facing +Y
  clone.position.set(0, -3.15, isLeft ? 1.5 : -1.5);

  const rotY = new THREE.Group();
  rotY.rotation.y = Math.PI / 2;
  rotY.add(clone);

  const rotX = new THREE.Group();
  rotX.rotation.x = Math.PI / 2;
  rotX.scale.setScalar(0.088);
  rotX.add(rotY);

  const group = new THREE.Group();
  group.add(rotX);

  const elbowCtrl = makeBoneControl(
    clone,
    isLeft ? 'Bone_006' : 'Bone_013',
    new THREE.Vector3(0, 0, 1)
  );
  const tmpQuat = new THREE.Quaternion();

  return {
    group,
    updatePose(gripAmount: number, swingAmount: number) {
      const flex = THREE.MathUtils.clamp(gripAmount * 0.14 + swingAmount * 0.22, -0.35, 0.45);
      applyBoneAngle(elbowCtrl, flex, tmpQuat);
    },
  };
}

export function createSteveBodyRig(template: THREE.Group): SteveBodyInstance {
  const clone = SkeletonUtils.clone(template);
  const visibleParts = new Set(['steve_torso', 'steve_leg_left', 'steve_leg_right']);

  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.visible = visibleParts.has(obj.name);
      obj.frustumCulled = false;
    }
  });

  const rotY = new THREE.Group();
  rotY.rotation.y = Math.PI / 2;
  rotY.add(clone);

  const group = new THREE.Group();
  group.add(rotY);

  const modelZ = new THREE.Vector3(0, 0, 1);
  const leftLeg = makeBoneControl(clone, 'Bone_008', modelZ);
  const rightLeg = makeBoneControl(clone, 'Bone_015', modelZ);
  const leftKnee = makeBoneControl(clone, 'Bone_009', modelZ);
  const rightKnee = makeBoneControl(clone, 'Bone_016', modelZ);
  const torsoBone = makeBoneControl(clone, 'Bone_001', modelZ);
  const tmpQuat = new THREE.Quaternion();

  let walkPhase = 0;

  return {
    group,
    update(dt, headWorldPos, rigY, yaw, moveSpeed, visible) {
      group.visible = visible;
      if (!visible) return;

      const eyeHeight = THREE.MathUtils.clamp(headWorldPos.y - rigY, 1.05, 2.05);
      const scale = eyeHeight / 7.0;
      rotY.scale.setScalar(scale);
      rotY.position.set(0, 0.1805 * scale, 0.085);

      group.position.set(headWorldPos.x, rigY, headWorldPos.z);
      group.rotation.set(0, yaw, 0);

      if (moveSpeed > 0.15) {
        walkPhase += dt * Math.min(12, 4.5 + moveSpeed * 1.4);
      } else {
        walkPhase *= Math.max(0, 1 - dt * 10);
      }

      const swing = moveSpeed > 0.15 ? Math.sin(walkPhase) * 0.52 : 0;
      const kneeBendL = moveSpeed > 0.15 ? Math.max(0, -Math.sin(walkPhase)) * 0.35 : 0;
      const kneeBendR = moveSpeed > 0.15 ? Math.max(0, Math.sin(walkPhase)) * 0.35 : 0;

      applyBoneAngle(leftLeg, swing, tmpQuat);
      applyBoneAngle(rightLeg, -swing, tmpQuat);
      applyBoneAngle(leftKnee, kneeBendL, tmpQuat);
      applyBoneAngle(rightKnee, kneeBendR, tmpQuat);
      applyBoneAngle(torsoBone, moveSpeed > 0.15 ? 0.04 : 0, tmpQuat);
    },
  };
}

export interface RemoteAvatarPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  headY: number;
  leftHand?: [number, number, number];
  rightHand?: [number, number, number];
  heldId?: number;
  speed?: number;
  speaking?: boolean;
}

export interface RemoteSteveAvatar {
  group: THREE.Group;
  setName: (name: string, speaking: boolean) => void;
  updateRemote: (dt: number, pose: RemoteAvatarPose, visible: boolean) => void;
  dispose: () => void;
}

export function createRemoteSteveAvatar(
  template: THREE.Group,
  initialName: string
): RemoteSteveAvatar {
  const clone = SkeletonUtils.clone(template);
  const allParts = new Set([
    'steve_head',
    'steve_torso',
    'steve_arm_left',
    'steve_arm_right',
    'steve_leg_left',
    'steve_leg_right',
  ]);

  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.visible = allParts.has(obj.name);
      obj.frustumCulled = false;
    }
  });

  const rotY = new THREE.Group();
  rotY.rotation.y = Math.PI / 2;
  rotY.add(clone);

  const bodyRoot = new THREE.Group();
  bodyRoot.add(rotY);

  const group = new THREE.Group();
  group.add(bodyRoot);

  // Nametag + Live Mic Speaking Indicator Sprite above Steve's head
  const tagCanvas = document.createElement('canvas');
  tagCanvas.width = 320;
  tagCanvas.height = 64;
  const tagCtx = tagCanvas.getContext('2d')!;
  const tagTex = new THREE.CanvasTexture(tagCanvas);
  tagTex.colorSpace = THREE.SRGBColorSpace;
  const tagSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false })
  );
  tagSprite.scale.set(1.15, 0.23, 1);
  tagSprite.position.set(0, 2.22, 0);
  group.add(tagSprite);

  // Simple held-block indicator attached near right arm tip
  const heldMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.18, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  heldMesh.visible = false;
  group.add(heldMesh);

  let lastTagName = '';
  let lastSpeaking = false;

  const redrawTag = (name: string, speaking: boolean) => {
    lastTagName = name;
    lastSpeaking = speaking;
    tagCtx.clearRect(0, 0, 320, 64);
    const label = speaking ? `[MIC] ${name.slice(0, 14)}` : name.slice(0, 18);
    tagCtx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
    const textW = Math.min(290, Math.max(88, tagCtx.measureText(label).width + 32));
    const bx = (320 - textW) / 2;

    tagCtx.fillStyle = speaking ? 'rgba(6, 78, 59, 0.85)' : 'rgba(15, 20, 28, 0.78)';
    tagCtx.fillRect(bx, 10, textW, 44);
    tagCtx.strokeStyle = speaking ? '#34d399' : 'rgba(255,255,255,0.28)';
    tagCtx.lineWidth = 2.5;
    tagCtx.strokeRect(bx, 10, textW, 44);

    tagCtx.textAlign = 'center';
    tagCtx.textBaseline = 'middle';
    tagCtx.fillStyle = speaking ? '#a7f3d0' : '#f8fafc';
    tagCtx.fillText(label, 160, 33);
    tagTex.needsUpdate = true;
  };
  redrawTag(initialName, false);

  const modelZ = new THREE.Vector3(0, 0, 1);
  const modelX = new THREE.Vector3(1, 0, 0);
  const torsoBone = makeBoneControl(clone, 'Bone_001', modelZ);
  const headBone = makeBoneControl(clone, 'Bone_002', modelZ);
  const headYawBone = makeBoneControl(clone, 'Bone_002', new THREE.Vector3(0, 1, 0));
  const leftArm = makeBoneControl(clone, 'Bone_005', modelZ);
  const leftArmRoll = makeBoneControl(clone, 'Bone_005', modelX);
  const rightArm = makeBoneControl(clone, 'Bone_012', modelZ);
  const rightArmRoll = makeBoneControl(clone, 'Bone_012', modelX);
  const leftLeg = makeBoneControl(clone, 'Bone_008', modelZ);
  const rightLeg = makeBoneControl(clone, 'Bone_015', modelZ);
  const leftKnee = makeBoneControl(clone, 'Bone_009', modelZ);
  const rightKnee = makeBoneControl(clone, 'Bone_016', modelZ);

  const tmpQuat = new THREE.Quaternion();
  const tmpPos = new THREE.Vector3();
  const tmpLocal = new THREE.Vector3();
  let walkPhase = 0;
  let initialized = false;
  let smoothYaw = 0;

  return {
    group,
    setName(name: string, speaking: boolean) {
      if (name !== lastTagName || speaking !== lastSpeaking) {
        redrawTag(name, speaking);
      }
    },
    updateRemote(dt: number, pose: RemoteAvatarPose, visible: boolean) {
      group.visible = visible;
      if (!visible) return;

      tmpPos.set(pose.x, pose.y, pose.z);
      if (!initialized) {
        group.position.copy(tmpPos);
        smoothYaw = pose.yaw;
        initialized = true;
      } else {
        const lerpAmt = Math.min(1, dt * 14);
        group.position.lerp(tmpPos, lerpAmt);
        let dYaw = pose.yaw - smoothYaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        smoothYaw += dYaw * lerpAmt;
      }

      const eyeHeight = THREE.MathUtils.clamp(pose.headY - pose.y, 1.05, 2.05);
      const scale = eyeHeight / 7.0;
      rotY.scale.setScalar(scale);
      rotY.position.set(0, 0.1805 * scale, 0);
      bodyRoot.rotation.set(0, smoothYaw, 0);
      tagSprite.position.set(0, eyeHeight + 0.42, 0);

      if (pose.speaking !== undefined && pose.speaking !== lastSpeaking) {
        redrawTag(lastTagName, pose.speaking);
      }

      // Head tilt up/down
      const headPitch = THREE.MathUtils.clamp(pose.pitch || 0, -0.85, 0.85);
      applyBoneAngle(headBone, -headPitch * 0.85, tmpQuat);
      if (headYawBone && !headBone) {
        applyBoneAngle(headYawBone, 0, tmpQuat);
      }

      // Walking animation
      const spd = pose.speed ?? 0;
      if (spd > 0.15) {
        walkPhase += dt * Math.min(12, 4.5 + spd * 1.4);
      } else {
        walkPhase *= Math.max(0, 1 - dt * 10);
      }
      const swing = spd > 0.15 ? Math.sin(walkPhase) * 0.55 : 0;
      const kneeL = spd > 0.15 ? Math.max(0, -Math.sin(walkPhase)) * 0.35 : 0;
      const kneeR = spd > 0.15 ? Math.max(0, Math.sin(walkPhase)) * 0.35 : 0;
      applyBoneAngle(leftLeg, swing, tmpQuat);
      applyBoneAngle(rightLeg, -swing, tmpQuat);
      applyBoneAngle(leftKnee, kneeL, tmpQuat);
      applyBoneAngle(rightKnee, kneeR, tmpQuat);
      applyBoneAngle(torsoBone, spd > 0.15 ? 0.04 : 0, tmpQuat);

      // VR tracked arm aiming from remote hand world positions
      const aimArm = (
        handWorld: [number, number, number] | undefined,
        armCtrl: BoneControl | null,
        rollCtrl: BoneControl | null,
        isRight: boolean,
        fallbackSwing: number
      ) => {
        if (handWorld && armCtrl) {
          tmpLocal.set(handWorld[0] - group.position.x, handWorld[1] - group.position.y, handWorld[2] - group.position.z);
          tmpLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), -smoothYaw);
          const dy = tmpLocal.y - eyeHeight * 0.78;
          const dz = -tmpLocal.z;
          const pitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.max(0.15, Math.hypot(dz, tmpLocal.x))) + Math.PI / 2, 0.1, Math.PI * 0.92);
          applyBoneAngle(armCtrl, pitch, tmpQuat);
          if (rollCtrl) {
            const dx = tmpLocal.x - (isRight ? 0.24 : -0.24);
            applyBoneAngle(rollCtrl, THREE.MathUtils.clamp(dx * 0.8, -0.5, 0.5), tmpQuat);
          }
          if (isRight) {
            if ((pose.heldId ?? 0) > 0) {
              heldMesh.visible = true;
              heldMesh.position.set(
                handWorld[0] - group.position.x,
                handWorld[1] - group.position.y,
                handWorld[2] - group.position.z
              );
            } else {
              heldMesh.visible = false;
            }
          }
        } else {
          applyBoneAngle(armCtrl, fallbackSwing, tmpQuat);
          if (isRight) heldMesh.visible = false;
        }
      };

      aimArm(pose.leftHand, leftArm, leftArmRoll, false, -swing * 0.75);
      aimArm(pose.rightHand, rightArm, rightArmRoll, true, swing * 0.75);
    },
    dispose() {
      tagTex.dispose();
      (tagSprite.material as THREE.SpriteMaterial).dispose();
      heldMesh.geometry.dispose();
      (heldMesh.material as THREE.Material).dispose();
    },
  };
}
