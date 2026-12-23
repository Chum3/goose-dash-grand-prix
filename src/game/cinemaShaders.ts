import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/**
 * Cinema-Grade Stylized Post-Processing & Custom GLSL Shaders (Zero External Assets!)
 * - HDR MSAA EffectComposer + UnrealBloomPass (subtle warm sunlight halation on glints, crowns & boost FX)
 * - Filmic Vibrance + Golden-Hour Split-Toning + Radial Vignette + Dynamic Boost Chromatic Aberration
 * - Animated Stylized Ocean Water Shader (Mario Kart 8 / Wind Waker HD caustics + Fresnel + sun sparkles!)
 * - Procedural Atmospheric Scattering Sky Dome Shader (Rayleigh zenith + Mie sun halo + animated 3D clouds!)
 */

export interface CinemaPostPipeline {
  composer: EffectComposer;
  bloomPass: UnrealBloomPass;
  gradePass: ShaderPass;
  setSize: (w: number, h: number) => void;
  updateFx: (speedIntensity: number, time: number, warmTone: number) => void;
  dispose: () => void;
}

const CinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSpeedFx: { value: 0.0 },
    uWarmTone: { value: 1.0 },
    uTime: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSpeedFx;
    uniform float uWarmTone;
    uniform float uTime;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      // Subtle exhilarating radial chromatic edge split ONLY when boosting/sprinting fast!
      float ca = uSpeedFx * dist * dist * 0.011;
      vec2 dir = dist > 0.001 ? centered / dist : vec2(0.0);
      float r = texture2D(tDiffuse, vUv + dir * ca).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - dir * ca).b;
      vec3 col = vec3(r, g, b);

      // Guard against NaN/Inf from any pass before filmic grading (prevents white-screen bloom blowups!)
      if (!(col.r >= 0.0 && col.r < 64.0)) col.r = 0.5;
      if (!(col.g >= 0.0 && col.g < 64.0)) col.g = 0.5;
      if (!(col.b >= 0.0 && col.b < 64.0)) col.b = 0.5;
      col = clamp(col, vec3(0.0), vec3(4.0));

      // Safe HDR-preserving filmic micro-contrast S-curve!
      // NEVER evaluate x*x*(3-2*x) above 1.0 (where 3-2x turns negative and creates purple/magenta artifacts!).
      vec3 c01 = clamp(col, vec3(0.0), vec3(1.0));
      vec3 hdrExcess = max(col - vec3(1.0), vec3(0.0));
      vec3 curved = mix(c01, c01 * c01 * (3.0 - 2.0 * c01), 0.18);
      // Soft shoulder rolloff on HDR speculars above 1.0 so bright sunlight stays luminous & creamy!
      col = curved + hdrExcess / (vec3(1.0) + hdrExcess * 0.85);

      // Nintendo / Studio Ghibli Vibrance boost (vivid lush greens, turquoise water, warm sunlit accents!)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = clamp(maxC - minC, 0.0, 1.0);
      col = mix(vec3(luma), col, 1.0 + (1.0 - sat) * 0.22);

      // Golden-Hour Split Toning: crisp cerulean sky shadows vs honey-warm sunlit highlights!
      vec3 shadowTint = vec3(0.92, 0.97, 1.05);
      vec3 highTint = mix(vec3(1.02, 1.01, 0.98), vec3(1.05, 1.01, 0.94), uWarmTone);
      float hiMask = smoothstep(0.22, 0.84, luma);
      col *= mix(shadowTint, highTint, hiMask);

      // Subtle warm speed-edge sheen when turbo sprinting + soft cinematic lens vignette
      float edgeMask = smoothstep(0.45, 0.96, dist);
      col += vec3(0.12, 0.08, 0.03) * edgeMask * uSpeedFx * 0.35;
      float vig = 1.0 - smoothstep(0.52, 0.99, dist) * 0.13;
      col *= vig;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

export function createCinemaComposer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  msaaSamples = 2,
): CinemaPostPipeline {
  const pixelRatio = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(width * pixelRatio)),
    Math.max(1, Math.floor(height * pixelRatio)),
    {
      type: THREE.HalfFloatType,
      samples: msaaSamples,
    },
  );

  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Half-resolution golden sun-glint bloom: 75% less GPU blur fillrate with 100% identical soft Pixar glow!
  const bloomW = Math.max(1, Math.floor(width * 0.5));
  const bloomH = Math.max(1, Math.floor(height * 0.5));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(bloomW, bloomH), 0.16, 0.44, 1.05);
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(CinemaGradeShader);
  composer.addPass(gradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    composer,
    bloomPass,
    gradePass,
    setSize: (w: number, h: number) => {
      composer.setSize(w, h);
      bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    },
    updateFx: (speedIntensity: number, time: number, warmTone: number) => {
      gradePass.uniforms.uSpeedFx.value = speedIntensity;
      gradePass.uniforms.uTime.value = time;
      gradePass.uniforms.uWarmTone.value = warmTone;
    },
    dispose: () => {
      composer.dispose();
      rt.dispose();
    },
  };
}

/**
 * Custom GLSL Animated Stylized Ocean Water Shader (Mario Kart 8 × Wind Waker HD!)
 * Features real 3D wave swells, dual-scrolling sunlit caustic foam lattice, Fresnel azure reflections,
 * sparkling sun-path diamonds, and seamless horizon atmospheric blending!
 */
export function createStylizedOceanMaterial(
  shallowHex: number,
  deepHex: number,
  horizonHex: number,
  sunDir: THREE.Vector3,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(shallowHex) },
      uDeepColor: { value: new THREE.Color(deepHex) },
      uHorizonColor: { value: new THREE.Color(horizonHex) },
      uSunDir: { value: sunDir.clone().normalize() },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vWaveNorm;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // Gentle layered coastal ocean swells!
        float w1 = sin(wp.x * 0.14 + uTime * 1.45) * 0.14;
        float w2 = cos(wp.z * 0.18 - uTime * 1.15 + wp.x * 0.06) * 0.11;
        wp.y += w1 + w2;

        float dx = cos(wp.x * 0.14 + uTime * 1.45) * 0.14 * 0.14
                 - sin(wp.z * 0.18 - uTime * 1.15 + wp.x * 0.06) * 0.11 * 0.06;
        float dz = -sin(wp.z * 0.18 - uTime * 1.15 + wp.x * 0.06) * 0.11 * 0.18;
        vWaveNorm = normalize(vec3(-dx, 1.0, -dz));
        vWorldPos = wp.xyz;

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;

      varying vec3 vWorldPos;
      varying vec3 vWaveNorm;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float voronoiEdge(vec2 uv) {
        vec2 g = floor(uv);
        vec2 f = fract(uv);
        float d1 = 8.0;
        float d2 = 8.0;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 o = vec2(float(x), float(y));
            float h = hash21(g + o);
            vec2 r = o + 0.5 + 0.36 * sin(uTime * 1.1 + 6.2831 * vec2(h, fract(h * 17.3))) - f;
            float d = dot(r, r);
            if (d < d1) {
              d2 = d1;
              d1 = d;
            } else if (d < d2) {
              d2 = d;
            }
          }
        }
        return sqrt(d2) - sqrt(d1);
      }

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        float camDist = length(cameraPosition - vWorldPos);

        // Dual animated caustic foam webs (crisp turquoise-white sunlight lattice!)
        vec2 uv1 = vWorldPos.xz * 0.21 + vec2(uTime * 0.22, uTime * 0.14);
        vec2 uv2 = vWorldPos.xz * 0.33 - vec2(uTime * 0.16, -uTime * 0.2);
        float e1 = voronoiEdge(uv1);
        float e2 = voronoiEdge(uv2);
        float web1 = 1.0 - smoothstep(0.02, 0.15, e1);
        float web2 = 1.0 - smoothstep(0.02, 0.14, e2);
        float caustics = clamp(web1 * 0.65 + web2 * 0.45, 0.0, 1.0);

        // Perturbed normal for lively sparkling sun specular glints!
        vec3 N = normalize(vWaveNorm + vec3(
          sin(vWorldPos.x * 0.85 + uTime * 2.4) * 0.12 + (web1 - 0.3) * 0.15,
          0.0,
          cos(vWorldPos.z * 0.92 - uTime * 2.1) * 0.12 + (web2 - 0.3) * 0.15
        ));

        // Rich Fresnel depth blend (NaN-safe pow base >= 0.0001 on all WebGL GPUs!)
        float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 2.8);
        vec3 baseWater = mix(uShallowColor, uDeepColor, clamp(fresnel * 0.95 + camDist * 0.004, 0.0, 1.0));

        // Sunlit underwater caustic glow + crisp lacy white foam web
        baseWater += vec3(0.24, 0.48, 0.46) * caustics * (1.0 - smoothstep(30.0, 145.0, camDist));
        baseWater = mix(baseWater, vec3(0.95, 0.99, 1.0), smoothstep(0.58, 0.92, caustics) * 0.62 * (1.0 - smoothstep(35.0, 130.0, camDist)));

        // Blazing Golden-Hour sparkling sun path (NaN-safe pow + clamped HDR for clean bloom!)
        vec3 H = normalize(uSunDir + V + vec3(0.0, 0.0001, 0.0));
        float ndh = max(dot(N, H), 0.0001);
        float specBroad = pow(ndh, 42.0) * 0.52;
        float sparkleNoise = sin(vWorldPos.x * 2.4 + uTime * 3.8) * cos(vWorldPos.z * 2.7 - uTime * 3.1);
        float specSharp = pow(ndh, 190.0) * (1.35 + max(0.0, sparkleNoise) * 1.15);
        vec3 sunGlint = vec3(1.14, 1.04, 0.84) * (specBroad + specSharp);

        // Sky reflection tint at grazing angles
        vec3 col = baseWater + sunGlint;
        col = mix(col, uHorizonColor * 1.04, fresnel * 0.42);

        // Smooth distance atmospheric melt into horizon
        float fogFactor = smoothstep(70.0, 220.0, camDist);
        col = mix(col, uHorizonColor, fogFactor * 0.85);

        gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(2.8)), 1.0);
      }
    `,
  });
}

/**
 * Custom GLSL Volumetric Atmospheric Sky Dome Shader!
 * Smooth Rayleigh zenith-to-warm-horizon gradient + radiant Mie sun disc + drifting 3D-shaded clouds!
 */
export function createAtmosphericSkyMaterial(
  zenithHex: number,
  midHex: number,
  horizonHex: number,
  cloudTintHex: number,
  sunDir: THREE.Vector3,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(zenithHex) },
      uMid: { value: new THREE.Color(midHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
      uCloudTint: { value: new THREE.Color(cloudTintHex) },
      uSunDir: { value: sunDir.clone().normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uCloudTint;
      uniform vec3 uSunDir;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec2(13.2, 7.8);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Rich Rayleigh sky gradient from glowing horizon -> vibrant mid sky -> deep zenith
        vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
        sky = mix(sky, uZenith, smoothstep(0.18, 0.78, h));

        // Warm Mie Solar Scattering Halo + Crisp Luminous Sun Disc (NaN-safe pow base >= 0.0001!)
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0001);
        float mieWide = pow(sunDot, 5.0) * 0.32;
        float mieCore = pow(sunDot, 42.0) * 0.58;
        float sunDisc = smoothstep(0.9965, 0.9992, sunDot) * 1.25;
        sky += vec3(1.0, 0.9, 0.72) * mieWide;
        sky += vec3(1.12, 1.01, 0.84) * (mieCore + sunDisc);

        // Soft drifting sunlit cumulus cloud deck in upper dome!
        if (d.y > 0.03) {
          vec2 cUv = (d.xz / (d.y + 0.24)) * 1.15 + vec2(uTime * 0.014, uTime * 0.006);
          float c = fbm(cUv);
          float cLit = fbm(cUv + uSunDir.xz * 0.14);
          float mask = smoothstep(0.5, 0.74, c) * smoothstep(0.04, 0.18, d.y) * (1.0 - smoothstep(0.62, 0.95, d.y));
          float selfShade = clamp((c - cLit) * 2.2 + 0.55, 0.0, 1.0);
          vec3 cloudShadow = mix(uMid * 0.86, uCloudTint * 0.82, 0.5);
          vec3 cloudBright = uCloudTint * (1.06 + mieCore * 0.35);
          vec3 cloudCol = mix(cloudShadow, cloudBright, selfShade);
          sky = mix(sky, cloudCol, mask * 0.88);
        }

        gl_FragColor = vec4(clamp(sky, vec3(0.0), vec3(2.6)), 1.0);
      }
    `,
  });
}
