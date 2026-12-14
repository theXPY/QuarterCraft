import * as THREE from "three";

const COLORS = {
  1: 0x5d9c46,
  2: 0x8a5a33,
  3: 0x8d8d8d,
  4: 0x7d7d7d,
  5: 0xe4d7a4,
  6: 0x6b4a2c,
  7: 0x4f9a3f,
  8: 0xb08048,
  9: 0x4f96d8,
  10: 0xc6e8f4,
  11: 0xa3503f,
  12: 0xe8f2fb,
  mob: 0x5f8a46,
};

const MAX_PARTICLES = 192;

export class ParticleSystem {
  constructor(scene) {
    this.items = new Array(MAX_PARTICLES).fill(null);
    this.nextIndex = 0;
    this.dummy = new THREE.Object3D();
    this.color = new THREE.Color();
    this.mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshLambertMaterial({ vertexColors: true }),
      MAX_PARTICLES,
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.count = MAX_PARTICLES;

    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < MAX_PARTICLES; i++) this.mesh.setMatrixAt(i, this.dummy.matrix);
    scene.add(this.mesh);
  }

  burst(x, y, z, type, count = 8, scale = 1) {
    this.color.setHex(COLORS[type] || COLORS[3]);
    for (let i = 0; i < count; i++) {
      const index = this.nextIndex;
      this.nextIndex = (this.nextIndex + 1) % MAX_PARTICLES;
      const speed = (1.2 + Math.random() * 2.8) * scale;
      const angle = Math.random() * Math.PI * 2;
      this.items[index] = {
        x: x + (Math.random() - 0.5) * 0.34,
        y: y + (Math.random() - 0.5) * 0.34,
        z: z + (Math.random() - 0.5) * 0.34,
        vx: Math.cos(angle) * speed,
        vy: (1.2 + Math.random() * 2.4) * scale,
        vz: Math.sin(angle) * speed,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        spinX: (Math.random() - 0.5) * 8,
        spinY: (Math.random() - 0.5) * 8,
        life: 0.45 + Math.random() * 0.5,
        age: 0,
        size: (0.07 + Math.random() * 0.09) * scale,
      };
      this.mesh.setColorAt(index, this.color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const particle = this.items[i];
      if (!particle) continue;

      particle.age += dt;
      if (particle.age >= particle.life) {
        this.items[i] = null;
        this.dummy.scale.setScalar(0);
      } else {
        const fade = 1 - particle.age / particle.life;
        particle.vy -= 10 * dt;
        particle.vx *= 0.985;
        particle.vz *= 0.985;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.z += particle.vz * dt;
        particle.rx += particle.spinX * dt;
        particle.ry += particle.spinY * dt;

        this.dummy.position.set(particle.x, particle.y, particle.z);
        this.dummy.rotation.set(particle.rx, particle.ry, particle.rz);
        this.dummy.scale.setScalar(particle.size * fade);
      }

      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.parent?.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
