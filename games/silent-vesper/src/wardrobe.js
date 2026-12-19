// V5 modular character runtime: caches GLBs/textures, swaps fitted outfit and
// hair modules on one 53-joint rig, and blends the 0..1 skin tone atlas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

export class WardrobeLibrary {
  constructor(root = new URL('../assets/v5/', import.meta.url)) {
    this.root = new URL(root, document.baseURI);
    this.loader = new GLTFLoader();
    this.glbs = new Map();
    this.images = new Map();
    this.skinTextures = new Map();
    this.manifest = null;
  }
  async init() {
    const r = await fetch(new URL('manifest.json', this.root));
    if (!r.ok) throw new Error('V5 manifest unavailable');
    this.manifest = await r.json();
    return this;
  }
  load(path) {
    if (!this.glbs.has(path)) {
      this.glbs.set(path, this.loader.loadAsync(new URL(path, this.root).href).catch((e) => {
        this.glbs.delete(path);
        throw e;
      }));
    }
    return this.glbs.get(path);
  }
  image(path) {
    if (!this.images.has(path)) {
      this.images.set(path, new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Missing V5 image ' + path));
        img.src = new URL(path, this.root).href;
      }));
    }
    return this.images.get(path);
  }
  // Tone is quantised to 1/20 so characters that share sex + tone share one
  // 1024px canvas texture instead of allocating one per cast template.
  skinTexture(sex, tone) {
    const bucket = Math.round(THREE.MathUtils.clamp(Number(tone) || 0, 0, 1) * 20) / 20;
    const key = sex + ':' + bucket.toFixed(2);
    if (!this.skinTextures.has(key)) {
      this.skinTextures.set(key, (async () => {
        const keys = ['light', 'medium', 'deep'];
        const x = bucket * 2;
        const i = Math.min(1, Math.floor(x));
        const f = x - i;
        const [a, b] = await Promise.all([
          this.image('assets/skins/' + sex + '_' + keys[i] + '.jpg'),
          this.image('assets/skins/' + sex + '_' + keys[i + 1] + '.jpg'),
        ]);
        const cv = document.createElement('canvas');
        cv.width = cv.height = 1024;
        const ctx = cv.getContext('2d');
        ctx.globalAlpha = 1;
        ctx.drawImage(a, 0, 0, 1024, 1024);
        ctx.globalAlpha = f;
        ctx.drawImage(b, 0, 0, 1024, 1024);
        ctx.globalAlpha = 1;
        const tex = new THREE.CanvasTexture(cv);
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        return tex;
      })().catch((e) => {
        this.skinTextures.delete(key);
        throw e;
      }));
    }
    return this.skinTextures.get(key);
  }
  async create(bodyId, options = {}) {
    if (!this.manifest) await this.init();
    const info = this.manifest.bodies.find((b) => b.id === bodyId);
    if (!info) throw new Error('Unknown V5 body ' + bodyId);
    const rig = await this.load('assets/' + bodyId + '/rig.glb');
    const person = new WardrobeCharacter(this, info, rig);
    await Promise.all([
      person.setOutfit(options.outfit || info.outfits[0].id),
      person.setHair(options.hair || 'short02'),
      person.setSkinTone(options.tone ?? info.tone),
    ]);
    return person;
  }
}

export class WardrobeCharacter {
  constructor(lib, info, gltf) {
    this.lib = lib;
    this.info = info;
    this.root = cloneSkeleton(gltf.scene);
    this.bones = new Map();
    this.root.traverse((o) => { if (o.isBone) this.bones.set(o.name, o); });
    this.slots = {};
    this.versions = { outfit: 0, hair: 0 };
    this.clips = gltf.animations;
    this.skinTexture = null;
    this.skinTint = '#ffffff';
    this.hairTint = '#ffffff';
    this.clothingTint = '#ffffff';
    this.tone = info.tone;
  }
  // Each fitted module keeps its source inverse-bind matrices; only the bone
  // pointers are rebound to this character's rig, so outfits/hair can swap.
  async replace(slot, path) {
    const rev = ++this.versions[slot];
    const src = path ? await this.lib.load(path) : null;
    if (rev !== this.versions[slot]) return false;
    const group = new THREE.Group();
    group.name = 'Wardrobe_' + slot;
    if (src) {
      src.scene.updateMatrixWorld(true);
      src.scene.traverse((o) => {
        if (!o.isSkinnedMesh) return;
        const mesh = o.clone(false);
        mesh.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
        o.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
        const bones = o.skeleton.bones.map((b) => {
          const target = this.bones.get(b.name);
          if (!target) throw new Error('Missing V5 joint ' + b.name);
          return target;
        });
        mesh.bind(new THREE.Skeleton(bones, o.skeleton.boneInverses.map((m) => m.clone())), o.bindMatrix.clone());
        mesh.frustumCulled = false;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      });
    }
    if (this.slots[slot]) {
      const old = this.slots[slot];
      this.root.remove(old);
      old.traverse((o) => {
        if (!o.isSkinnedMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
        o.skeleton.dispose();
      });
    }
    this.slots[slot] = group;
    this.root.add(group);
    this.applyColors();
    return true;
  }
  async setOutfit(id) {
    if (!this.info.outfits.some((o) => o.id === id)) throw new Error('Outfit ' + id + ' not fitted to ' + this.info.id);
    if (await this.replace('outfit', 'assets/' + this.info.id + '/outfits/' + id + '.glb')) this.outfit = id;
  }
  async setHair(id) {
    if (!this.info.hair.includes(id)) throw new Error('Hair ' + id + ' not fitted to ' + this.info.id);
    if (await this.replace('hair', id === 'bald' ? null : 'assets/' + this.info.id + '/hair/' + id + '.glb')) this.hair = id;
  }
  async setSkinTone(value) {
    this.tone = THREE.MathUtils.clamp(Number(value) || 0, 0, 1);
    const ver = (this.toneVersion || 0) + 1;
    this.toneVersion = ver;
    const tex = await this.lib.skinTexture(this.info.sex, this.tone);
    if (ver !== this.toneVersion) return;
    this.skinTexture = tex;
    this.applyColors();
  }
  setColors({ skin, hair, clothing } = {}) {
    if (skin) this.skinTint = skin;
    if (hair) this.hairTint = hair;
    if (clothing) this.clothingTint = clothing;
    this.applyColors();
  }
  applyColors() {
    this.root.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (o.name.startsWith('SkinBody')) {
          if (this.skinTexture) {
            m.map = this.skinTexture;
            m.color.set(this.skinTint);
            m.needsUpdate = true;
          }
        } else if (o.name.startsWith('Hair_')) {
          m.color.set(this.hairTint);
        } else if (o.name.startsWith('Outfit_')) {
          m.color.set(this.clothingTint);
        }
      }
    });
  }
}
