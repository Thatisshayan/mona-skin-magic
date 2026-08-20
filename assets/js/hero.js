/* ═══════════════ WEBGL SUPPORT + MOTION PREFERENCE ═══════════════ */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch (e) { return false; }
}
const canUse3D = hasWebGL() && !prefersReducedMotion && window.innerWidth > 480;

const heroCanvasEl = document.getElementById('hero-canvas');
const rippleCanvasEl = document.getElementById('ripple-canvas');

if (!canUse3D) {
  if (heroCanvasEl) heroCanvasEl.style.display = 'none';
  const bgPhoto = document.querySelector('.hero-bg-photo');
  if (bgPhoto) bgPhoto.style.opacity = '0.85';
  const sweep = document.getElementById('lightSweep');
  if (sweep) sweep.remove();
} else if (heroCanvasEl || rippleCanvasEl) {
  /* Three.js (~150KB) is only fetched when a WebGL scene will actually run —
     reduced-motion, no-WebGL, and narrow-viewport visitors never pay for it. */
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js';
  script.onload = () => {
    if (heroCanvasEl) initHeroScene();
    if (rippleCanvasEl) initRippleScene();
  };
  document.head.appendChild(script);
}

/* ═══════════════ SOFT PARTICLE SPRITE ═══════════════ */
function makeParticleTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
  g.addColorStop(0, 'rgba(255,232,204,0.9)');
  g.addColorStop(0.4, 'rgba(255,232,204,0.35)');
  g.addColorStop(1, 'rgba(255,232,204,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/* ═══════════════ HERO: TRANSFORMATION MORPH SCENE ═══════════════ */
function initHeroScene() {
  const canvas = document.getElementById('hero-canvas');
  const heroSection = document.getElementById('cinematic-hero');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 5;

  const loader = new THREE.TextureLoader();
  const morphTexture = loader.load('assets/before-after-2.jpg');
  morphTexture.minFilter = THREE.LinearFilter;
  morphTexture.magFilter = THREE.LinearFilter;

  const morphUniforms = {
    uImage: { value: morphTexture },
    uProgress: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uImageRes: { value: new THREE.Vector2(960, 1920) }
  };

  const morphMaterial = new THREE.ShaderMaterial({
    uniforms: morphUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uImage;
      uniform float uProgress;
      uniform vec2 uResolution;
      uniform vec2 uImageRes;
      varying vec2 vUv;

      vec2 fitUv(vec2 uv, vec2 res, vec2 imgRes, float fitAmount) {
        float containScale = min(res.x / imgRes.x, res.y / imgRes.y);
        float coverScale = max(res.x / imgRes.x, res.y / imgRes.y);
        float scale = mix(containScale, coverScale, fitAmount);
        vec2 displaySize = imgRes * scale;
        vec2 offset = (res - displaySize) * 0.5;
        vec2 pix = uv * res;
        return (pix - offset) / displaySize;
      }

      void main() {
        vec2 uv = fitUv(vUv, uResolution, uImageRes, 0.42);

        float outside = max(
          max(0.0 - uv.x, uv.x - 1.0),
          max(0.0 - uv.y, uv.y - 1.0)
        );
        vec2 clampedUv = clamp(uv, 0.001, 0.999);

        vec2 beforeUv = vec2(clampedUv.x * 0.5, clampedUv.y);
        vec2 afterUv = vec2(0.5 + clampedUv.x * 0.5, clampedUv.y);

        vec4 beforeColor = texture2D(uImage, beforeUv);
        vec4 afterColor = texture2D(uImage, afterUv);

        float edge = clampedUv.x + (clampedUv.y - 0.5) * 0.18;
        float wipe = smoothstep(uProgress - 0.10, uProgress + 0.10, edge);
        float mixFactor = 1.0 - wipe;

        vec4 color = mix(beforeColor, afterColor, mixFactor);

        float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));
        vec3 desat = vec3(lum);
        vec3 graded = mix(desat * 0.82, color.rgb * 1.06, clamp(uProgress * 1.15, 0.0, 1.0));

        float vignette = smoothstep(1.05, 0.35, length(vUv - 0.5));
        graded *= mix(0.55, 1.0, vignette);

        vec3 stageColor = vec3(0.043, 0.035, 0.031);
        float edgeFade = smoothstep(0.0, 0.06, outside);
        graded = mix(graded, stageColor, edgeFade);

        gl_FragColor = vec4(graded, 1.0);
      }
    `
  });

  const morphGeo = new THREE.PlaneGeometry(1, 1);
  const morphPlane = new THREE.Mesh(morphGeo, morphMaterial);
  scene.add(morphPlane);

  const particleCount = 140;
  const positions = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 8;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
    positions[i * 3 + 2] = Math.random() * 2 - 1;
    speeds[i] = 0.05 + Math.random() * 0.12;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    size: 0.05,
    map: makeParticleTexture(),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  function resize() {
    const w = heroSection.clientWidth;
    const h = heroSection.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    morphUniforms.uResolution.value.set(w, h);

    const dist = camera.position.z;
    const vFov = (camera.fov * Math.PI) / 180;
    const planeH = 2 * Math.tan(vFov / 2) * dist;
    const planeW = planeH * camera.aspect;
    morphPlane.scale.set(planeW, planeH, 1);
  }
  resize();
  window.addEventListener('resize', resize);

  const startDelay = 350;
  const autoplayDuration = 2300;
  const startTime = performance.now() + startDelay;
  let autoplayValue = 0;
  let autoplayDone = false;

  const sweep = document.getElementById('lightSweep');
  setTimeout(() => { if (sweep) sweep.classList.add('run'); }, startDelay);

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  let scrollScrub = 0;
  function onScroll() {
    const r = heroSection.getBoundingClientRect();
    const progressThroughHero = Math.min(Math.max(-r.top / (r.height * 0.9), 0), 1);
    scrollScrub = progressThroughHero * 0.85;
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const camBaseX = camera.position.x;
  const camBaseY = camera.position.y;
  let camTargetX = camBaseX;
  let camTargetY = camBaseY;
  if (canHover) {
    heroSection.addEventListener('pointermove', (e) => {
      const r = heroSection.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      camTargetX = camBaseX + nx * 0.16;
      camTargetY = camBaseY - ny * 0.10;
    });
    heroSection.addEventListener('pointerleave', () => {
      camTargetX = camBaseX;
      camTargetY = camBaseY;
    });
  }

  function animate(now) {
    requestAnimationFrame(animate);

    if (!autoplayDone) {
      const t = Math.min(Math.max((now - startTime) / autoplayDuration, 0), 1);
      autoplayValue = easeInOutCubic(t);
      if (t >= 1) autoplayDone = true;
    }

    morphUniforms.uProgress.value = Math.max(autoplayValue, scrollScrub);

    camera.position.x += (camTargetX - camera.position.x) * 0.06;
    camera.position.y += (camTargetY - camera.position.y) * 0.06;

    const posAttr = particleGeo.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let y = posAttr.array[i * 3 + 1] + speeds[i] * 0.008;
      if (y > 3.2) y = -3.2;
      posAttr.array[i * 3 + 1] = y;
    }
    posAttr.needsUpdate = true;
    particles.rotation.z += 0.0003;

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}

/* ═══════════════ TRANSFORMATION DIVIDER: RIPPLE ═══════════════ */
function initRippleScene() {
  const canvas = document.getElementById('ripple-canvas');
  const section = document.getElementById('transformation-divider');
  let renderer, scene, camera, mesh, uniforms, running = false, initialized = false;

  function setup() {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(50, 1, 0.1, 10);
    camera.position.set(0, 1.4, 2.6);
    camera.lookAt(0, 0, 0);

    const geo = new THREE.PlaneGeometry(6, 4, 90, 60);
    uniforms = { uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      wireframe: false,
      transparent: true,
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        varying float vElevation;
        void main() {
          vec3 pos = position;
          float dist = length(pos.xy);
          float ripple = sin(dist * 4.0 - uTime * 1.1) * 0.09 * smoothstep(3.0, 0.0, dist);
          pos.z += ripple;
          vElevation = ripple;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying float vElevation;
        void main() {
          vec3 base = vec3(0.788, 0.659, 0.560);
          vec3 color = base + vElevation * 2.2;
          float alpha = 0.5 + vElevation * 1.5;
          gl_FragColor = vec4(color, clamp(alpha, 0.08, 0.6));
        }
      `
    });
    mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2.6;
    scene.add(mesh);

    resize();
    window.addEventListener('resize', resize);
    initialized = true;
  }

  function resize() {
    if (!renderer) return;
    const w = section.clientWidth;
    const h = section.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function loop(now) {
    if (!running) return;
    uniforms.uTime.value = now * 0.001;
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        if (!initialized) setup();
        if (!running) { running = true; requestAnimationFrame(loop); }
      } else {
        running = false;
      }
    });
  }, { threshold: 0.05 });
  io.observe(section);
}
