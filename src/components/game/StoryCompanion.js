import * as THREE from "three";

export class StoryCompanion {
  constructor(scene, world, x, y, z) {
    this.world = world;
    this.time = 0;
    this.group = new THREE.Group();
    this.box = new THREE.BoxGeometry(1, 1, 1);
    this.skin = new THREE.MeshLambertMaterial({ color: 0xc99570 });
    this.coat = new THREE.MeshLambertMaterial({ color: 0x44665d });
    this.cloth = new THREE.MeshLambertMaterial({ color: 0xc58b50 });
    this.dark = new THREE.MeshLambertMaterial({ color: 0x2a3432 });
    this.glow = new THREE.MeshBasicMaterial({ color: 0x72ffff });
    this.sphere = new THREE.SphereGeometry(0.13, 8, 6);

    const part = (material, scale, position) => {
      const mesh = new THREE.Mesh(this.box, material);
      mesh.scale.set(...scale);
      mesh.position.set(...position);
      mesh.castShadow = true;
      this.group.add(mesh);
      return mesh;
    };

    part(this.coat, [0.55, 0.72, 0.34], [0, 0.88, 0]);
    part(this.skin, [0.42, 0.42, 0.38], [0, 1.5, 0]);
    part(this.cloth, [0.48, 0.16, 0.4], [0, 1.73, 0]);
    part(this.dark, [0.22, 0.52, 0.24], [-0.15, 0.28, 0]);
    part(this.dark, [0.22, 0.52, 0.24], [0.15, 0.28, 0]);
    part(this.skin, [0.16, 0.56, 0.2], [-0.37, 0.95, 0]);
    part(this.skin, [0.16, 0.56, 0.2], [0.37, 0.95, 0]);
    part(this.dark, [0.09, 0.06, 0.035], [-0.09, 1.53, 0.2]);
    part(this.dark, [0.09, 0.06, 0.035], [0.09, 1.53, 0.2]);

    this.orb = new THREE.Mesh(this.sphere, this.glow);
    this.orb.position.set(0.42, 1.45, -0.12);
    this.group.add(this.orb);

    const labelCanvas = document.createElement("canvas");
    labelCanvas.width = 128;
    labelCanvas.height = 32;
    const ctx = labelCanvas.getContext("2d");
    ctx.fillStyle = "rgba(10,18,16,0.82)";
    ctx.fillRect(2, 2, 124, 28);
    ctx.fillStyle = "#dff9e9";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TAVI", 64, 16);
    this.labelTexture = new THREE.CanvasTexture(labelCanvas);
    this.labelTexture.colorSpace = THREE.SRGBColorSpace;
    this.label = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.labelTexture, transparent: true, depthTest: false }),
    );
    this.label.scale.set(1.25, 0.32, 1);
    this.label.position.y = 2.08;
    this.group.add(this.label);

    this.group.position.set(x, y, z);
    scene.add(this.group);
    this.scene = scene;
  }

  update(player, dt) {
    if (!player) return;
    this.time += dt;
    const targetX = player.pos.x + Math.sin(player.yaw) * 1.75;
    const targetZ = player.pos.z + Math.cos(player.yaw) * 1.75;
    const x = THREE.MathUtils.damp(this.group.position.x, targetX, 2.6, dt);
    const z = THREE.MathUtils.damp(this.group.position.z, targetZ, 2.6, dt);
    const ground = this.world.surfaceHeight(Math.floor(x), Math.floor(z));
    this.group.position.set(x, ground + 1 + Math.sin(this.time * 2.4) * 0.025, z);
    this.group.rotation.y = Math.atan2(player.pos.x - x, player.pos.z - z);
    this.orb.position.y = 1.45 + Math.sin(this.time * 3.2) * 0.07;
  }

  dispose() {
    this.scene.remove(this.group);
    this.box.dispose();
    this.sphere.dispose();
    this.labelTexture.dispose();
    this.label.material.dispose();
    [this.skin, this.coat, this.cloth, this.dark, this.glow].forEach((material) => material.dispose());
  }
}
