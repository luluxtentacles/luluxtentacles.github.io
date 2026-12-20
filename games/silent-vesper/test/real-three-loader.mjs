// Load the same vendored Three.js module used in the browser, with no stubs.
export async function resolve(specifier,context,nextResolve){
 if(specifier.startsWith('three/addons/'))return {url:new URL('../vendor/three/examples/jsm/'+specifier.slice(13),import.meta.url).href,shortCircuit:true};
 if(specifier==='three')return {url:new URL('../vendor/three/build/three.module.js',import.meta.url).href,shortCircuit:true};
 return nextResolve(specifier,context);
}
