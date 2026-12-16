import * as THREE from "three";
import { skinById } from "./skins";
import { createBlockTexture } from "./textures";
import {
  BLOCKS,
  RESONANCE_LANTERN,
  STICK,
  STONE_PICKAXE,
  WOODEN_PICKAXE,
} from "./blocks";

const BASE = { x: 0.3, y: -0.34, z: -0.6 };
const BASE_ROT = { x: -0.05, y: -0.5, z: 0.22 };

export class Hand {
  constructor(skinId) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.01, 8);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a4a, 2.4));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-1.5, 2.5, 2);
    this.scene.add(key);

    this.root = new THREE.Group();
    this.root.position.set(BASE.x, BASE.y, BASE.z);
    this.root.rotation.set(BASE_ROT.x, BASE_ROT.y, BASE_ROT.z);
    this.root.scale.setScalar(0.5);
    this.scene.add(this.root);

    this.sleeveMat = new THREE.MeshLambertMaterial();
    this.skinMat = new THREE.MeshLambertMaterial();
    this.upperGeo = new THREE.BoxGeometry(0.22, 0.42, 0.22);
    this.fistGeo = new THREE.BoxGeometry(0.23, 0.24, 0.23);
    this.blockGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34);
    this.toolHandleGeo = new THREE.BoxGeometry(0.055, 0.34, 0.055);
    this.toolHeadGeo = new THREE.BoxGeometry(0.34, 0.075, 0.075);
    this.toolHandleMat = new THREE.MeshLambertMaterial({ color: 0x80552f });
    this.woodToolHeadMat = new THREE.MeshLambertMaterial({ color: 0xb08048 });
    this.stoneToolHeadMat = new THREE.MeshLambertMaterial({ color: 0x8d8d8d });
    this.lanternFrameMat = new THREE.MeshLambertMaterial({ color: 0xb08048 });
    this.lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0x72ffff });
    this.lanternFrameGeo = new THREE.BoxGeometry(0.055, 0.32, 0.055);
    this.lanternGlassGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.lanternTopGeo = new THREE.TorusGeometry(0.09, 0.025, 5, 8);

    this.upper = new THREE.Mesh(this.upperGeo, this.sleeveMat);
    this.upper.position.set(0, -0.19, 0);
    this.fist = new THREE.Mesh(this.fistGeo, this.skinMat);
    this.fist.position.set(0, 0.12, 0);
    this.root.add(this.upper, this.fist);

    this.holder = new THREE.Group();
    this.holder.position.set(0, 0.34, -0.02);
    this.root.add(this.holder);
    this.tool = new THREE.Group();
    this.toolHandle = new THREE.Mesh(this.toolHandleGeo, this.toolHandleMat);
    this.toolHandle.position.set(0, -0.01, 0);
    this.toolHead = new THREE.Mesh(this.toolHeadGeo, this.woodToolHeadMat);
    this.toolHead.position.set(0, 0.13, 0);
    this.toolHead.rotation.z = -0.15;
    this.tool.add(this.toolHandle, this.toolHead);
    this.tool.visible = false;
    this.holder.add(this.tool);

    this.lantern = new THREE.Group();
    const framePositions = [
      [0, -0.015, 0],
      [-0.12, -0.015, 0],
      [0.12, -0.015, 0],
      [0, -0.015, -0.12],
      [0, -0.015, 0.12],
    ];
    this.lanternFrame = framePositions.map(([x, y, z], index) => {
      const mesh = new THREE.Mesh(this.lanternFrameGeo, this.lanternFrameMat);
      mesh.position.set(x, y, z);
      if (index > 0) mesh.scale.y = 0.72;
      this.lantern.add(mesh);
      return mesh;
    });
    this.lanternGlass = new THREE.Mesh(this.lanternGlassGeo, this.lanternGlowMat);
    this.lanternGlass.position.y = -0.015;
    this.lantern.add(this.lanternGlass);
    this.lanternTop = new THREE.Mesh(this.lanternTopGeo, this.lanternFrameMat);
    this.lanternTop.rotation.x = Math.PI / 2;
    this.lanternTop.position.y = 0.2;
    this.lantern.add(this.lanternTop);
    this.lantern.position.set(0, 0.01, -0.02);
    this.lantern.visible = false;
    this.holder.add(this.lantern);

    this.block = null;
    this.blockMat = null;
    this.itemId = null;
    this.phase = 0;
    this.swing = 0;

    this.setSkin(skinId);
  }

  setSkin(id) {
    const skin = skinById(id);
    this.sleeveMat.color.set(skin.shirt);
    this.skinMat.color.set(skin.skin);
  }

  setItem(blockId) {
    if (blockId === this.itemId) return;
    this.itemId = blockId;
    this.tool.visible = false;
    this.lantern.visible = false;
    this.toolHead.visible = true;
    if (this.block) {
      this.holder.remove(this.block);
      this.block = null;
    }
    if (this.blockMat) {
      this.blockMat.dispose();
      this.blockMat = null;
    }
    if (!blockId) return;
    if (blockId === STICK || blockId === WOODEN_PICKAXE || blockId === STONE_PICKAXE) {
      this.toolHead.visible = blockId !== STICK;
      this.toolHead.material =
        blockId === STONE_PICKAXE ? this.stoneToolHeadMat : this.woodToolHeadMat;
      this.tool.visible = true;
      return;
    }
    if (blockId === RESONANCE_LANTERN) {
      this.toolHead.visible = false;
      this.lantern.visible = true;
      return;
    }
    if (!BLOCKS[blockId]) return;
    const texture = createBlockTexture(blockId);
    if (!texture) return;
    this.blockMat = new THREE.MeshLambertMaterial({ map: texture });
    this.block = new THREE.Mesh(this.blockGeo, this.blockMat);
    this.block.position.set(0, -0.04, -0.02);
    this.block.rotation.set(0.34, 0.66, 0.1);
    this.holder.add(this.block);
  }

  resize(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(dt, { moving = false, mining = false } = {}) {
    this.phase += dt * (moving ? 7.5 : 2.2);
    if (mining) this.swing = (this.swing + dt * 2.6) % 1;
    else if (this.swing > 0) this.swing = Math.max(0, this.swing - dt * 4);

    const s = Math.sin(this.swing * Math.PI);
    const bob = Math.sin(this.phase) * (moving ? 0.02 : 0.006);
    this.root.position.set(
      BASE.x - s * 0.05,
      BASE.y + bob - s * 0.06,
      BASE.z + s * 0.1,
    );
    this.root.rotation.set(
      BASE_ROT.x - s * 0.7,
      BASE_ROT.y + s * 0.12,
      BASE_ROT.z,
    );
  }

  render(renderer) {
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.upperGeo.dispose();
    this.fistGeo.dispose();
    this.blockGeo.dispose();
    this.toolHandleGeo.dispose();
    this.toolHeadGeo.dispose();
    this.toolHandleMat.dispose();
    this.woodToolHeadMat.dispose();
    this.stoneToolHeadMat.dispose();
    this.lanternFrameMat.dispose();
    this.lanternGlowMat.dispose();
    this.lanternFrameGeo.dispose();
    this.lanternGlassGeo.dispose();
    this.lanternTopGeo.dispose();
    this.sleeveMat.dispose();
    this.skinMat.dispose();
    if (this.blockMat) this.blockMat.dispose();
  }
}