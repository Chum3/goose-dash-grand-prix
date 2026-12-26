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

export type GraphicsQuality = 'high' | 'medium' | 'low';

export interface CinemaPostPipeline {
  composer: EffectComposer;
  bloomPass: UnrealBloomPass;
  gradePass: ShaderPass;
  setSize: (w: number, h: number) => void;
  setQuality: (q: GraphicsQuality) => void;
  updateFx: (speedIntensity: number, time: number, warmTone: number, bloomBoost?: number) => void;
  dispose: () => void;
}

const CinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uSpeedFx: { value: 0.0 },
    uWarmTone: { value: 1.0 },
    uTime: { value: 0.0 },
    uTiltShift: { value: 1.0 },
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
    uniform vec2 uResolution;
    uniform float uSpeedFx;
    uniform float uWarmTone;
    uniform float uTime;
    uniform float uTiltShift;
    varying vec2 vUv;

    vec3 sampleSafe(vec2 uv) {
      vec3 c = texture2D(tDiffuse, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
      if (!(c.r >= 0.0 && c.r < 64.0)) c.r = 0.5;
      if (!(c.g >= 0.0 && c.g < 64.0)) c.g = 0.5;
      if (!(c.b >= 0.0 && c.b < 64.0)) c.b = 0.5;
      return clamp(c, vec3(0.0), vec3(4.0));
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      // Subtle exhilarating radial chromatic edge split ONLY when boosting/sprinting fast!
      float ca = uSpeedFx * dist * dist * 0.013;
      vec2 dir = dist > 0.001 ? centered / dist : vec2(0.0);
      vec3 col = vec3(
        sampleSafe(vUv + dir * ca).r,
        sampleSafe(vUv).g,
        sampleSafe(vUv - dir * ca).b
      );

      // Party Animals × Zelda Link's Awakening Miniature Diorama Tilt-Shift Depth Softness!
      // Whisper-soft optical lens falloff at very top sky/far-horizon & extreme bottom foreground (center stays 100% razor sharp!)
      if (uTiltShift > 0.5) {
        float topBlur = smoothstep(0.76, 0.99, vUv.y);
        float botBlur = smoothstep(0.16, 0.0, vUv.y);
        float blurAmt = max(topBlur * 0.85, botBlur * 0.55);
        if (blurAmt > 0.01) {
          vec2 px = (1.0 / max(uResolution, vec2(1.0))) * (1.35 + blurAmt * 2.1);
          vec3 blurCol = col * 0.36
            + sampleSafe(vUv + vec2(px.x, px.y)) * 0.16
            + sampleSafe(vUv + vec2(-px.x, px.y)) * 0.16
            + sampleSafe(vUv + vec2(px.x, -px.y)) * 0.16
            + sampleSafe(vUv + vec2(-px.x, -px.y)) * 0.16;
          col = mix(col, blurCol, blurAmt * 0.72);
        }
      }

      // Wash away any milky veil via crisp filmic black-point grounding + rich Studio Ghibli S-curve!
      col = max(col - vec3(0.015), vec3(0.0)) * 1.045;
      vec3 c01 = clamp(col, vec3(0.0), vec3(1.0));
      vec3 hdrExcess = max(col - vec3(1.0), vec3(0.0));
      vec3 curved = mix(c01, c01 * c01 * (3.0 - 2.0 * c01), 0.22);
      col = curved + hdrExcess / (vec3(1.0) + hdrExcess * 0.82);

      // Crystal-Clear Ghibli × Nintendo Vibrance (1.14): lively sunlit greens & blues without clipping!
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      float vibBoost = 1.04 + (1.0 - clamp(sat * 1.35, 0.0, 1.0)) * 0.13;
      col = mix(vec3(luma), col, vibBoost);

      // Clear-Sky Split-Toning: lucid cerulean-blue shadows vs warm golden-honey morning sunlight!
      vec3 shadowTint = vec3(0.89, 0.95, 1.06);
      vec3 highTint = mix(vec3(1.03, 1.01, 0.96), vec3(1.06, 1.02, 0.935), uWarmTone);
      float hiMask = smoothstep(0.16, 0.74, luma);
      col *= mix(shadowTint, highTint, hiMask);

      // Soft Upper-Right Sun Corner Warm Atmospheric Halation (subtle sunlight lens kiss!)
      float sunCorner = 1.0 - smoothstep(0.0, 0.92, length(vUv - vec2(0.86, 0.92)));
      col += vec3(0.036, 0.028, 0.012) * sunCorner * sunCorner * (0.45 + uWarmTone * 0.55);

      // Exhilarating radial wind-streak energy on screen edges during boost/sprint
      float edgeMask = smoothstep(0.42, 0.95, dist);
      float ang = atan(centered.y, centered.x);
      float streak = smoothstep(0.55, 0.98, sin(ang * 28.0 + uTime * 18.0) * 0.5 + 0.5);
      col += vec3(0.16, 0.14, 0.09) * edgeMask * streak * uSpeedFx * 0.42;

      // Delicate optical lens vignette for miniature diorama focus
      float vig = 1.0 - smoothstep(0.50, 1.05, dist) * 0.14;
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

  // Restrained Sunlit UnrealBloom (high threshold 0.99 -> ONLY sun glints, sparkling water diamonds, boost flames & gold rings glow!)
  const bloomW = Math.max(1, Math.floor(width * 0.5));
  const bloomH = Math.max(1, Math.floor(height * 0.5));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(bloomW, bloomH), 0.18, 0.48, 0.99);
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(CinemaGradeShader);
  gradePass.uniforms.uResolution.value.set(Math.max(1, width), Math.max(1, height));
  composer.addPass(gradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  let baseBloomStrength = 0.18;

  return {
    composer,
    bloomPass,
    gradePass,
    setSize: (w: number, h: number) => {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
      bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
      gradePass.uniforms.uResolution.value.set(Math.max(1, w), Math.max(1, h));
    },
    setQuality: (q: GraphicsQuality) => {
      if (q === 'high') {
        bloomPass.enabled = true;
        baseBloomStrength = 0.18;
        bloomPass.strength = 0.18;
        bloomPass.threshold = 0.99;
        gradePass.uniforms.uTiltShift.value = 1.0;
      } else if (q === 'medium') {
        bloomPass.enabled = true;
        baseBloomStrength = 0.12;
        bloomPass.strength = 0.12;
        bloomPass.threshold = 1.05;
        gradePass.uniforms.uTiltShift.value = 0.0;
      } else {
        bloomPass.enabled = false;
        baseBloomStrength = 0.0;
        gradePass.uniforms.uTiltShift.value = 0.0;
      }
    },
    updateFx: (speedIntensity: number, time: number, warmTone: number, bloomBoost = 0) => {
      gradePass.uniforms.uSpeedFx.value = speedIntensity;
      gradePass.uniforms.uTime.value = time;
      gradePass.uniforms.uWarmTone.value = warmTone;
      if (bloomPass.enabled) {
        bloomPass.strength = baseBloomStrength + bloomBoost * 0.14;
      }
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
 * Custom GLSL Stylized Flowing River / Ford / Pond Water Shader (Ghibli × Untitled Goose Game)!
 * Features:
 * - Animated 3D vertex wave swells & directional downstream flow
 * - Dual-layer scrolling Voronoi caustics & crisp wave-crest ripple lines (ZERO polka-dot tile artifacts!)
 * - Pulsing white shoreline foam along banks (`uv.x` edges)
 * - Fresnel sky reflection + sunlit golden specular sparkles
 * - Optional organic noise-feathered entrance/exit blending via per-vertex `aEdgeBlend`!
 */
export function createStylizedRiverWaterMaterial(
  shallowHex: number,
  deepHex: number,
  sunDir: THREE.Vector3,
  options: {
    opacity?: number;
    flowSpeed?: number;
    shoreFoam?: boolean;
    feathered?: boolean;
    isPuddle?: boolean;
  } = {},
): THREE.ShaderMaterial {
  const {
    opacity = 0.88,
    flowSpeed = 1.0,
    shoreFoam = true,
    feathered = false,
    isPuddle = false,
  } = options;
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(shallowHex) },
      uDeepColor: { value: new THREE.Color(deepHex) },
      uSkyColor: { value: new THREE.Color(0xd8eefc) },
      uSunDir: { value: sunDir.clone().normalize() },
      uOpacity: { value: opacity },
      uFlowSpeed: { value: flowSpeed },
      uShoreFoam: { value: shoreFoam ? 1.0 : 0.0 },
      uFeathered: { value: feathered ? 1.0 : 0.0 },
      uIsPuddle: { value: isPuddle ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowSpeed;
      uniform float uFeathered;
      uniform float uIsPuddle;
      ${feathered ? 'attribute float aEdgeBlend;' : ''}
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vEdgeBlend;
      varying float vWaveH;

      void main() {
        vUv = uv;
        vEdgeBlend = ${feathered ? 'aEdgeBlend' : '1.0'};
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // Gentle real-time 3D wave undulation (dampened at feathered mouths so water meets road seamlessly!)
        float waveAmp = mix(1.0, smoothstep(0.15, 0.85, vEdgeBlend), uFeathered) * (uIsPuddle > 0.5 ? 0.35 : 1.0);
        float w1 = sin(uv.y * 2.8 - uTime * 3.1 * uFlowSpeed + uv.x * 3.2) * 0.032;
        float w2 = cos(wp.x * 0.72 + wp.z * 0.68 - uTime * 2.3 * uFlowSpeed) * 0.024;
        float h = (w1 + w2) * waveAmp;
        wp.y += h;
        vWaveH = h;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunDir;
      uniform float uOpacity;
      uniform float uFlowSpeed;
      uniform float uShoreFoam;
      uniform float uFeathered;
      uniform float uIsPuddle;

      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vEdgeBlend;
      varying float vWaveH;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }

      float voronoiEdge(vec2 p, float t) {
        vec2 g = floor(p);
        vec2 f = fract(p);
        float d1 = 8.0;
        float d2 = 8.0;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 o = vec2(float(x), float(y));
            float h = hash21(g + o);
            vec2 r = o + 0.5 + 0.34 * sin(t + 6.2831 * vec2(h, fract(h * 19.7))) - f;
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
        float t = uTime * uFlowSpeed;

        // World-space + UV-flowing multi-octave wave ripples & caustic lattice!
        vec2 flowA = vWorldPos.xz * 0.42 + vec2(0.0, -t * 0.55);
        vec2 flowB = vWorldPos.xz * 0.68 + vec2(t * 0.32, -t * 0.42);
        float cEdgeA = voronoiEdge(flowA, t * 1.15);
        float cEdgeB = voronoiEdge(flowB, -t * 0.95);
        float caustics = clamp((1.0 - smoothstep(0.02, 0.16, cEdgeA)) * 0.65 + (1.0 - smoothstep(0.02, 0.15, cEdgeB)) * 0.45, 0.0, 1.0);

        // Crisp stylized directional wave-crest streaks (Ghibli / Wind Waker flowing current lines!)
        float wStreak1 = sin(vWorldPos.x * 1.85 + sin(vWorldPos.z * 0.95 - t * 2.6) * 1.6 + t * 1.1);
        float wStreak2 = sin(vWorldPos.z * 2.1 - t * 3.4 + cos(vWorldPos.x * 1.1 + t * 1.4) * 1.3);
        float rippleLine = smoothstep(0.76, 0.96, (wStreak1 * 0.5 + wStreak2 * 0.5) * 0.5 + 0.5);

        // Optional concentric droplet ripples for circular water puddles!
        float puddleRing = 0.0;
        if (uIsPuddle > 0.5) {
          float rad = length(vUv - 0.5) * 2.0;
          float ringWave = sin(rad * 18.0 - uTime * 4.2);
          puddleRing = smoothstep(0.68, 0.96, ringWave * 0.5 + 0.5) * (1.0 - smoothstep(0.55, 0.98, rad));
        }

        // Analytical dual-layer perturbed water normal for real specular sun glints & crisp sky reflection!
        float nx = cos(vWorldPos.x * 1.9 + t * 2.6) * 0.19 + sin(vWorldPos.z * 2.7 - t * 1.9) * 0.08 + (caustics - 0.3) * 0.16;
        float nz = -sin(vWorldPos.z * 2.2 - t * 3.0) * 0.19 + cos(vWorldPos.x * 2.5 + t * 2.1) * 0.08 + (rippleLine - 0.2) * 0.20;
        vec3 N = normalize(vec3(nx, 1.0, nz));

        // Bank-to-center shallow turquoise -> rich cobalt depth gradient + Fresnel sky mirror reflection!
        float bankProx = 1.0 - smoothstep(0.0, 0.34, min(vUv.x, 1.0 - vUv.x));
        float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 2.35);
        vec3 col = mix(uDeepColor, uShallowColor, clamp(bankProx * 0.78 + (1.0 - fresnel) * 0.26, 0.0, 1.0));

        // Luminous Mario-Kart-8 underwater caustics & crisp painterly wave-crest highlights!
        float distFade = 1.0 - smoothstep(50.0, 165.0, camDist);
        col += vec3(0.24, 0.44, 0.44) * caustics * distFade;
        col = mix(col, vec3(0.96, 1.0, 1.0), (rippleLine * 0.42 + puddleRing * 0.52 + smoothstep(0.58, 0.94, caustics) * 0.48) * distFade);

        // Multi-band frothy animated white shoreline foam hugging left/right riverbanks!
        if (uShoreFoam > 0.5) {
          float edgeDist = min(vUv.x, 1.0 - vUv.x);
          float foamWave = sin(vUv.y * 6.0 - t * 4.0 + sin(vWorldPos.x * 1.9) * 1.6) * 0.036;
          float foamOuter = 1.0 - smoothstep(0.015, 0.16 + foamWave, edgeDist);
          float foamInner = smoothstep(0.11, 0.16 + foamWave, edgeDist) * (1.0 - smoothstep(0.16 + foamWave, 0.23 + foamWave, edgeDist));
          float foamBreak = smoothstep(0.24, 0.70, caustics + 0.38 + sin(vUv.y * 8.5 - t * 4.8) * 0.24);
          col = mix(col, vec3(0.99, 1.0, 1.0), clamp((foamOuter * foamBreak * 0.92 + foamInner * 0.46), 0.0, 0.94));
        }

        // Sparkling HDR golden-white sun diamonds dancing on ripples (catches restrained UnrealBloom!)
        vec3 H = normalize(uSunDir + V + vec3(0.0, 0.0001, 0.0));
        float ndh = max(dot(N, H), 0.0001);
        float glintJitter = sin(vWorldPos.x * 3.8 + t * 4.5) * cos(vWorldPos.z * 4.1 - t * 3.9);
        float spec = pow(ndh, 42.0) * 0.46 + pow(ndh, 175.0) * (1.45 + max(0.0, glintJitter) * 1.35 + rippleLine * 0.75);
        col += vec3(1.18, 1.08, 0.88) * spec;
        // Authentic sky dome mirror reflection at grazing angles!
        vec3 skyRefl = mix(uSkyColor * 0.95, vec3(1.04, 0.98, 0.88), pow(max(dot(reflect(-V, N), uSunDir), 0.0001), 6.0) * 0.55);
        col = mix(col, skyRefl, fresnel * 0.50);

        // Organic noise-feathered edge alpha when transitioning onto stone roads!
        float alpha = uOpacity;
        if (uFeathered > 0.5) {
          float n1 = sin(vWorldPos.x * 1.45 + cos(vWorldPos.z * 1.65)) * 0.5 + 0.5;
          float n2 = sin(vWorldPos.x * 4.2 - vWorldPos.z * 3.8) * 0.5 + 0.5;
          float orgNoise = n1 * 0.62 + n2 * 0.38;
          float latEdge = smoothstep(0.0, 0.14, vUv.x + (orgNoise - 0.5) * 0.09)
                        * smoothstep(1.0, 0.86, vUv.x + (orgNoise - 0.5) * 0.09);
          float latSoft = mix(latEdge, 1.0, smoothstep(0.62, 0.92, vEdgeBlend));
          float featherA = smoothstep(0.05, 0.92, vEdgeBlend * 1.18 + (orgNoise - 0.5) * 0.44) * latSoft;
          if (featherA < 0.04) discard;
          alpha *= featherA;
        }
        if (uIsPuddle > 0.5) {
          float rad = length(vUv - 0.5) * 2.0;
          float edgeA = 1.0 - smoothstep(0.76, 1.0, rad);
          if (edgeA < 0.04) discard;
          alpha *= edgeA;
        }
        // Depth-tinted transparency: shallower banks let riverbed/pebbles peek through cleanly!
        alpha = clamp(alpha * mix(1.0, 0.78, bankProx * 0.65), 0.0, 0.96);

        gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(2.8)), alpha);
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
