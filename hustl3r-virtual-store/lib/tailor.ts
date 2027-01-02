import * as THREE from 'three';
import CUT from './cut.json';

/**
 * Garments listed in cut.json carry their drape in two images: an object-space normal map, with the folds,
 * seams and stitching of a much finer cloth simulation, and an occlusion map. Artwork is mixed into the cloth
 * by the same shader, so a print bends, shades and shows the knit exactly as the fabric under it does.
 */
type Places = Record<string, number[][]>;
const cuts = CUT as Record<string, Places>;
export const isCut = (model: string) => model in cuts;
export interface ClothMaps { nor: THREE.Texture; ao: THREE.Texture }

export function tailor(m: THREE.MeshPhysicalMaterial, model: string, maps: ClothMaps, art: Record<string, THREE.Texture>) {
  const places = cuts[model], names = Object.keys(art).filter((k) => places[k]);
  m.vertexColors = false; m.aoMap = maps.ao; m.aoMapIntensity = 1; // also hands the shader the cloth-map position, vAoMapUv
  m.onBeforeCompile = (s) => {
    s.uniforms.cutNor = { value: maps.nor };
    names.forEach((k, i) => { s.uniforms[`art${i}`] = { value: art[k] }; });
    const layers = names.flatMap((k, i) => places[k].map((a) => {
      const f = a.map((n) => n.toFixed(5));
      return `{ vec2 q = vec2(dot(vec3(vAoMapUv, 1.), vec3(${f[0]}, ${f[1]}, ${f[2]})), dot(vec3(vAoMapUv, 1.), vec3(${f[3]}, ${f[4]}, ${f[5]})));
        vec4 ink = texture2D(art${i}, q); vec2 e = step(vec2(0.), q) * step(q, vec2(1.));
        float a = ink.a * e.x * e.y; a *= mix(.985, 1., smoothstep(.7, 1.05, knit));
        diffuseColor.rgb = mix(diffuseColor.rgb, ink.rgb * mix(1., knit, .75), a); inked = max(inked, a); }`;
    })).join('\n');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D cutNor; uniform mat3 normalMatrix;\n${names.map((_, i) => `uniform sampler2D art${i};`).join('\n')}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float inked = 0., knit = dot(sampledDiffuseColor.rgb, vec3(.3333)) * 1.3;
        ${layers}
        diffuseColor.rgb *= mix(1., texture2D(aoMap, vAoMapUv).r, .8);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .72, inked);')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec3 drape = normalize(normalMatrix * (texture2D(cutNor, vAoMapUv).xyz * 2. - 1.)) * faceDirection;
        normal = normalize(vec3(drape.xy * 1.45, drape.z)); // the shop light is soft, so lean the folds into it
        tbn = getTangentFrame(-vViewPosition, normal, vNormalMapUv);`);
  };
  m.customProgramCacheKey = () => `cut-${model}-${names.join()}`;
  return m;
}
