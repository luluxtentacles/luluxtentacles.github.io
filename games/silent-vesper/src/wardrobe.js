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
    this.tintTextures = new WeakMap();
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
  // The source hair and clothing maps are already coloured. Multiplying a
  // brown texture by blonde used to produce brown hair. Neutralise the base
  // hue, preserve detail and transparency, and then tint the actual material.
  neutralTintMap(map) {
    if (!map || !map.image) return map;
    if (this.tintTextures.has(map)) return this.tintTextures.get(map);
    const img = map.image, cv = document.createElement('canvas');
    const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
    if (!w || !h) return map;
    cv.width = Math.min(w, 1024); cv.height = Math.min(h, 1024);
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const pixels = ctx.getImageData(0, 0, cv.width, cv.height);
    const d = pixels.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = (0.2126*d[i] + 0.7152*d[i+1] + 0.0722*d[i+2]) / 255;
      const tone = Math.round(255 * (0.58 + 0.42 * Math.pow(lum, 0.65)));
      d[i] = d[i+1] = d[i+2] = tone;
    }
    ctx.putImageData(pixels, 0, 0);
    const tex = map.clone(); tex.source = new THREE.Source(cv); tex.needsUpdate = true;
    this.tintTextures.set(map, tex);
    this.tintTextures.set(tex, tex);
    return tex;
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
    this.root.traverse(o => {
      if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
    });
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
  // Small, coordinated facial mesh variations on the fitted head, rather
  // than randomly stretching the entire actor. Eyes/brows/lashes share the
  // same transforms; skull/hairline and neck remain fixed.
  styleFace(id, hairShape) {
    let hash = 2166136261;
    for (const c of String(id)) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    const val = n => (((hash >>> n) & 31) / 31 - 0.5) * 2;
    let top = 0;
    this.root.traverse(o => {
      if (o.isSkinnedMesh && o.name.startsWith('SkinBody')) {
        o.geometry.computeBoundingBox(); top = Math.max(top, o.geometry.boundingBox.max.y);
      }
    });
    if (!(top > 1)) return;
    this.root.traverse(o => {
      if (!o.isSkinnedMesh) return;
      const facial = /^(SkinBody|Eyes_|Eyebrows_|Eyelashes_)/.test(o.name);
      const hair = hairShape && o.name.startsWith('Hair_');
      if (!facial && !hair) return;
      const geo = o.geometry.clone(), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (facial) {
          const rel = (top-y)/top;
          // Localised cheek, jaw and nose shaping; smooth falloff at neck.
          const cheek = Math.exp(-Math.pow((rel-0.077)/0.025,2));
          const jaw = Math.exp(-Math.pow((rel-0.11)/0.018,2));
          const nose = Math.exp(-Math.pow((rel-0.088)/0.019,2)) * Math.exp(-Math.pow(x/(top*0.024),2));
          const front = THREE.MathUtils.smoothstep(z, top*0.035, top*0.085);
          x *= 1 + cheek * val(0) * 0.055 + jaw * val(5) * 0.075;
          z += front * nose * val(10) * top * 0.004;
        } else {
          const fall = THREE.MathUtils.smoothstep(top-y, top*0.04, top*0.24);
          if (hairShape === 'waves') x += Math.sin((top-y)*24 + x*18) * 0.018 * fall;
          if (hairShape === 'low-tail') { y -= 0.035*fall; z -= 0.025*fall; }
          if (hairShape === 'angled-bob') y += x*0.19*fall;
        }
        p.setXYZ(i, x,y,z);
      }
      p.needsUpdate = true; geo.computeBoundingBox();
      o.geometry = geo;
    });
    // Keep brows coordinated with the hair, without colouring the eyes.
    this.root.traverse(o => {
      if (o.isMesh && o.name.startsWith('Eyebrows_')) {
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          m.color.set(this.hairTint).lerp(new THREE.Color(0x35251e), 0.35);
        }
      }
    });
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
          if (this.hairTint !== '#ffffff') {
            m.map = this.lib.neutralTintMap(m.map);
            m.color.set(this.hairTint); m.needsUpdate = true;
          }
        } else if (o.name.startsWith('Outfit_')) {
          if (this.clothingTint !== '#ffffff') {
            m.map = this.lib.neutralTintMap(m.map);
            m.color.set(this.clothingTint); m.needsUpdate = true;
          }
        }
      }
    });
  }
}
