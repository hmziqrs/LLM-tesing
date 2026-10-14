// Renderer, lighting, starfield and the shared rim-glow shader.

import * as THREE from 'three';
import { mulberry32 } from './textures.js';

const TAU = Math.PI * 2;

export const createRenderer = (canvas) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
};

// The Sun lights the system with no distance falloff so the outer planets stay
// readable; a low ambient term keeps night sides from being pure black.
export const createLights = (scene) => {
  const ambient = new THREE.AmbientLight(0x9db4d6, 0.62);
  const sunlight = new THREE.PointLight(0xfff2dc, 3.1, 0, 0);
  scene.add(ambient, sunlight);
};

const STAR_VERTEX = `
  attribute float starSize;
  attribute vec3 tint;
  uniform float uPixelRatio;
  varying vec3 vTint;
  void main() {
    vTint = tint;
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = starSize * uPixelRatio;
  }
`;

const STAR_FRAGMENT = `
  varying vec3 vTint;
  void main() {
    float radius = length(gl_PointCoord - vec2(0.5));
    float alpha = smoothstep(0.5, 0.06, radius);
    gl_FragColor = vec4(vTint, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const createStarfield = ({ count, minRadius, maxRadius, seed, tints, pixelRatio }) => {
  const random = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const tints3 = new Float32Array(count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const cosTheta = random() * 2 - 1;
    const phi = random() * TAU;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    const radius = minRadius + Math.pow(random(), 0.55) * (maxRadius - minRadius);
    positions[i * 3] = Math.cos(phi) * sinTheta * radius;
    positions[i * 3 + 1] = cosTheta * radius;
    positions[i * 3 + 2] = Math.sin(phi) * sinTheta * radius;
    sizes[i] = 0.9 + Math.pow(random(), 2.6) * 2.8;
    let pick = random();
    let tint = tints[tints.length - 1][0];
    for (const [hex, weight] of tints) {
      pick -= weight;
      if (pick <= 0) {
        tint = hex;
        break;
      }
    }
    color.set(tint).multiplyScalar(0.6 + random() * 0.4);
    tints3[i * 3] = color.r;
    tints3[i * 3 + 1] = color.g;
    tints3[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('starSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('tint', new THREE.BufferAttribute(tints3, 3));

  const uniforms = { uPixelRatio: { value: pixelRatio } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    setPixelRatio: (value) => {
      uniforms.uPixelRatio.value = value;
    },
  };
};

// Additive fresnel shell: Earth's atmospheric limb.
export const createRimGlowMaterial = ({ color, intensity = 1.3, power = 1.5 }) => new THREE.ShaderMaterial({
  uniforms: {
    uColor: { value: new THREE.Color(color).multiplyScalar(intensity) },
    uPower: { value: power },
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vView = normalize(-viewPosition.xyz);
      gl_Position = projectionMatrix * viewPosition;
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uPower;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
      float glow = pow(rim, uPower);
      gl_FragColor = vec4(uColor * glow, glow);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.BackSide,
});

// Corona shell: alpha falls off with the fragment's distance from the view
// axis, so the halo fades to nothing at the shell's own silhouette instead of
// leaving the hard rim a fresnel shell would draw there.
export const createGlowShellMaterial = ({ color, intensity = 1.4, power = 1.8, inner = 1, outer = 1.8 }) => new THREE.ShaderMaterial({
  uniforms: {
    uColor: { value: new THREE.Color(color).multiplyScalar(intensity) },
    uPower: { value: power },
    uInner: { value: inner },
    uOuter: { value: outer },
  },
  vertexShader: `
    varying vec3 vViewPosition;
    varying vec3 vViewCenter;
    void main() {
      vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = viewPosition.xyz;
      vViewCenter = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      gl_Position = projectionMatrix * viewPosition;
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uPower;
    uniform float uInner;
    uniform float uOuter;
    varying vec3 vViewPosition;
    varying vec3 vViewCenter;
    void main() {
      float radial = length(vViewPosition.xy - vViewCenter.xy);
      float t = clamp((radial - uInner) / max(uOuter - uInner, 0.0001), 0.0, 1.0);
      float glow = pow(1.0 - t, uPower);
      gl_FragColor = vec4(uColor * glow, glow);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.BackSide,
});
