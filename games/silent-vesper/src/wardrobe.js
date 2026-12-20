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
    this.hairTintTextures = new WeakMap();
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
  neutralTintMap(map, hair = false) {
    if (!map || !map.image) return map;
    const cache=hair?this.hairTintTextures:this.tintTextures;
    if (cache.has(map)) return cache.get(map);
    const img = map.image, cv = document.createElement('canvas');
    const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
    if (!w || !h) return map;
    cv.width = Math.min(w, 1024); cv.height = Math.min(h, 1024);
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    if(!ctx)return map;
    try{ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const pixels = ctx.getImageData(0, 0, cv.width, cv.height);
    const d = pixels.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = (0.2126*d[i] + 0.7152*d[i+1] + 0.0722*d[i+2]) / 255;
      const tone = Math.round(255 * (0.58 + 0.42 * Math.pow(lum, 0.65)));
      d[i] = d[i+1] = d[i+2] = tone;
      // Keep the fine alpha-cutout strands alive in smaller mip levels.
      if(hair&&d[i+3])d[i+3]=Math.round(255*Math.pow(d[i+3]/255,.65));
    }
    ctx.putImageData(pixels, 0, 0);
    const tex = map.clone(); tex.source = new THREE.Source(cv); tex.needsUpdate = true;
    cache.set(map, tex);
    cache.set(tex, tex);
    return tex;
    }catch(e){console.warn("Could not tint wardrobe texture",e);return map;}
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
    if(path&&!group.children.length)throw new Error('Empty wardrobe module '+path);
    if (this.slots[slot]) {
      const old = this.slots[slot];
      old.removeFromParent();
      old.traverse((o) => {
        if (!o.isMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
        if(o.isSkinnedMesh)o.skeleton.dispose();
        if(o.userData.fallbackHair)o.geometry.dispose();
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
    const request=(this.hairRequest||0)+1;this.hairRequest=request;
    const path=id==='bald'?null:'assets/'+this.info.id+'/hair/'+id+'.glb';
    let error;
    for(let attempt=0;attempt<3;attempt++){
      if(request!==this.hairRequest)return;
      try{
        if(await this.replace('hair',path))this.hair=id;
        return;
      }catch(e){error=e;if(attempt<2)await new Promise(r=>setTimeout(r,150*(attempt+1)));}
    }
    if(request!==this.hairRequest)return;
    if(!/^(short|bob|long|afro|braid|ponytail)/.test(id))throw error;
    // A missing module must not make a non-bald dossier target bald.
    console.warn('Recovering missing fitted hairstyle',id,error);
    this.fallbackHair(id);this.hair=id;
  }
  fallbackHair(id) {
    const head=this.bones.get('head');
    if(!head)throw new Error('No head joint for hair recovery');
    if(this.slots.hair)this.slots.hair.removeFromParent();
    this.root.updateMatrixWorld(true);
    const h=head.getWorldPosition(new THREE.Vector3());
    let top=0;
    this.root.traverse(o=>{
      if(o.isSkinnedMesh&&o.name.startsWith('SkinBody')){
        o.geometry.computeBoundingBox();top=Math.max(top,o.geometry.boundingBox.max.y);
      }
    });
    if(!(top>h.y))top=h.y+.16;
    const size=top, group=new THREE.Group();
    group.name='Wardrobe_hair';
    group.position.copy(head.worldToLocal(new THREE.Vector3(h.x,top-size*.071,h.z-size*.012)));
    group.quaternion.copy(head.getWorldQuaternion(new THREE.Quaternion()).invert());
    head.add(group);this.slots.hair=group;
    const mat=new THREE.MeshStandardMaterial({color:this.hairTint,roughness:.91,side:THREE.DoubleSide});
    const add=(geo,x=0,y=0,z=0)=>{
      const mesh=new THREE.Mesh(geo,mat.clone());mesh.name='Hair_recovery';
      mesh.userData.fallbackHair=true;mesh.position.set(x,y,z);mesh.frustumCulled=false;mesh.castShadow=true;group.add(mesh);return mesh;
    };
    const long=/^(bob|long)/.test(id), afro=id==='afro01';
    // Create a fitted skull cap which ends above the brows in front and
    // extends down the sides/back, with recognizable style-specific lengths.
    const verts=[],indices=[],nx=36,ny=14;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const phi=i/nx*Math.PI*2, front=(Math.cos(phi)+1)/2;
      const limit=long?2.5-1.48*Math.pow(front,4):2.0-.98*Math.pow(front,2);
      const theta=j/ny*limit, detail=1+.012*Math.sin(phi*14)*Math.sin(theta*8);
      verts.push(Math.sin(phi)*Math.sin(theta)*size*(afro?.079:.061)*detail,
        Math.cos(theta)*size*(afro?.094:.075),
        Math.cos(phi)*Math.sin(theta)*size*.071*detail);
      if(j<ny&&i<nx){const k=j*(nx+1)+i;indices.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);}
    }
    const cap=new THREE.BufferGeometry();cap.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));cap.setIndex(indices);cap.computeVertexNormals();add(cap);
    if(id==='long01'||id==='bob01'||id==='bob02'){
      const length=size*(id==='long01'?.135:.075);
      for(const side of [-1,1]){
        const g=new THREE.SphereGeometry(1,14,12);g.scale(size*.037,length,size*.042);
        add(g,side*size*.05,-length*.76,-size*.035);
      }
    }else if(id==='ponytail01'||id==='braid01'){
      const count=id==='braid01'?6:3;
      for(let i=0;i<count;i++){
        const g=new THREE.SphereGeometry(1,12,10);
        g.scale(size*.026*(1-i/count*.5),size*(id==='braid01'?.030:.049),size*.026);
        add(g,0,-i*size*.032,-size*(.067+i*.004));
      }
    }
    mat.dispose();this.applyColors();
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
      if(facial&&(!geo.morphAttributes.position?.length||geo.morphTargetsRelative)){
        const delta=new Float32Array(p.count*3);
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i),rel=(top-y)/top;
          const brow=Math.exp(-Math.pow((rel-.055)/.016,2));
          const mouth=Math.exp(-Math.pow((rel-.102)/.012,2))*Math.exp(-Math.pow(x/(top*.042),2));
          const front=THREE.MathUtils.smoothstep(z,top*.034,top*.075);
          if(o.name.startsWith('Eyebrows_'))delta[i*3+1]=-top*.007*(1-Math.min(1,Math.abs(x)/(top*.08)));
          else if(o.name.startsWith('SkinBody')){delta[i*3+1]=front*top*(-.004*brow+.003*mouth);delta[i*3]=x*mouth*.13*front;}
        }
        const attr=new THREE.Float32BufferAttribute(delta,3);attr.name='HitGrimace';
        geo.morphTargetsRelative=true;geo.morphAttributes.position=[...(geo.morphAttributes.position||[]),attr];
      }
      o.geometry = geo;o.updateMorphTargets?.();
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
      if (!o.isSkinnedMesh&&!o.userData.fallbackHair) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (o.name.startsWith('SkinBody')) {
          if (this.skinTexture) {
            m.map = this.skinTexture;
            m.color.set(this.skinTint);
            m.needsUpdate = true;
          }
        } else if (o.name.startsWith('Hair_')) {
          o.visible=true;o.frustumCulled=false;
          if (this.hairTint !== '#ffffff') {
            m.map = this.lib.neutralTintMap(m.map,true);
            m.color.set(this.hairTint);
          }
          if(m.map&&m.alphaTest>0){
            m.alphaTest=.15;m.transparent=false;m.depthWrite=true;
            m.side=THREE.DoubleSide;
          }
          m.needsUpdate=true;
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
