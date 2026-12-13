import * as THREE from "three";

export const SKINS = [
  {
    id: "classic",
    name: "Classic",
    skin: "#c98f66",
    shirt: "#2f9e8f",
    pants: "#3b4fa0",
    hair: "#3b2418",
    accent: "#1f6f66",
  },
  {
    id: "miner",
    name: "Miner",
    skin: "#e0b48c",
    shirt: "#b8892f",
    pants: "#4a4a4a",
    hair: "#22201c",
    accent: "#e8d36a",
  },
  {
    id: "ninja",
    name: "Ninja",
    skin: "#d8a97f",
    shirt: "#22242c",
    pants: "#16171d",
    hair: "#0d0e12",
    accent: "#c0392b",
  },
  {
    id: "knight",
    name: "Knight",
    skin: "#e5bd93",
    shirt: "#8f97a6",
    pants: "#5c6472",
    hair: "#6b6b6b",
    accent: "#cfd6e2",
  },
  {
    id: "slime",
    name: "Slime",
    skin: "#7ac74f",
    shirt: "#4f9c2f",
    pants: "#3b7a22",
    hair: "#2f6b1a",
    accent: "#a8e878",
  },
  {
    id: "quarter",
    name: "Quarter",
    skin: "#c98f66",
    shirt: "#8ec94a",
    pants: "#2b3a1a",
    hair: "#3b2418",
    accent: "#f4f1e6",
  },
];

export const DEFAULT_SKIN = SKINS[0].id;

export function skinById(id) {
  return SKINS.find((skin) => skin.id === id) || SKINS[0];
}

export function buildCharacter(skinId) {
  const s = skinById(skinId);
  const group = new THREE.Group();
  const mats = {
    skin: new THREE.MeshLambertMaterial({ color: s.skin }),
    shirt: new THREE.MeshLambertMaterial({ color: s.shirt }),
    pants: new THREE.MeshLambertMaterial({ color: s.pants }),
    hair: new THREE.MeshLambertMaterial({ color: s.hair }),
    accent: new THREE.MeshLambertMaterial({ color: s.accent }),
  };

  const add = (w, h, d, mat, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  add(0.52, 0.52, 0.52, mats.skin, 0, 1.6, 0);
  add(0.55, 0.14, 0.55, mats.hair, 0, 1.85, 0);
  add(0.57, 0.09, 0.57, mats.accent, 0, 1.77, 0);
  add(0.56, 0.74, 0.3, mats.shirt, 0, 1.0, 0);
  add(0.18, 0.72, 0.18, mats.skin, -0.37, 1.02, 0);
  add(0.18, 0.72, 0.18, mats.skin, 0.37, 1.02, 0);
  add(0.22, 0.76, 0.22, mats.pants, -0.14, 0.38, 0);
  add(0.22, 0.76, 0.22, mats.pants, 0.14, 0.38, 0);
  add(0.24, 0.1, 0.3, mats.accent, 0, 0.05, 0.02);

  return group;
}

export function disposeObject(object) {
  object.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
  });
}