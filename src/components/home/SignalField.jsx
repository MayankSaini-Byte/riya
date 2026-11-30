import { useEffect, useRef } from 'react'
import gsap from '../../lib/gsap'
import { env } from '../../motion'

// The home hero's object: a slowly breathing shell of points ("a mind"),
// displaced by 3D simplex noise, with a few points pulsing like signal bits.
// Mouse parallax and a soft light follow the pointer (reference P9: rotation
// y = -.05·mx, x = -.02·my, lerp .05; light lerp .1). three.js is loaded on
// demand so it never weighs on other routes.

const VERT = /* glsl */`
uniform float uTime;
uniform float uSize;
uniform vec2 uLight;
attribute float aSeed;
varying float vAlpha;
varying float vPulse;

vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}

void main(){
  vec3 p = position;
  float n = snoise(p * 1.35 + vec3(0., 0., uTime * 0.12));
  p += normal * n * 0.2;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = clamp((-mv.z - 1.6) / 2.6, 0.0, 1.0);
  vec2 ndc = gl_Position.xy / gl_Position.w;
  float lit = 1.0 - smoothstep(0.0, 1.1, distance(ndc, uLight));
  vPulse = step(0.93, aSeed) * (0.5 + 0.5 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 40.0));
  vAlpha = mix(1.0, 0.3, depth) * (0.6 + 0.4 * lit) + vPulse * 0.5;
  gl_PointSize = uSize * (1.0 + vPulse * 1.2) * (4.6 / -mv.z);
}`

const FRAG = /* glsl */`
uniform vec3 uColorA;
uniform vec3 uColorB;
varying float vAlpha;
varying float vPulse;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float soft = 1.0 - smoothstep(0.32, 0.5, d);
  vec3 col = mix(uColorA, uColorB, clamp(vAlpha + vPulse, 0.0, 1.0));
  gl_FragColor = vec4(col, soft * vAlpha);
}`

export default function SignalField({ className = '', density = 1 }) {
  const hostRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    let disposed = false
    let cleanup = () => {}

    import('three').then((THREE) => {
      if (disposed) return
      const lite = env.touch || env.reduced
      const count = Math.round((lite ? 4200 : 9000) * density)

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      renderer.setClearColor(0x000000, 0)
      host.appendChild(renderer.domElement)

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50)
      camera.position.set(0, -0.1, 4.6)

      // Fibonacci-sphere shell with a thin inner layer.
      const positions = new Float32Array(count * 3)
      const normals = new Float32Array(count * 3)
      const seeds = new Float32Array(count)
      const golden = Math.PI * (3 - Math.sqrt(5))
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2
        const r = Math.sqrt(1 - y * y)
        const t = golden * i
        const x = Math.cos(t) * r
        const z = Math.sin(t) * r
        const shell = i % 7 === 0 ? 0.72 + Math.random() * 0.2 : 1 + (Math.random() - 0.5) * 0.04
        positions.set([x * shell, y * shell, z * shell], i * 3)
        normals.set([x, y, z], i * 3)
        seeds[i] = Math.random()
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
      geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))

      const material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: 2.4 },
          uLight: { value: new THREE.Vector2(0.3, 0.2) },
          uColorA: { value: new THREE.Color('#415a77') },
          uColorB: { value: new THREE.Color('#e0e1dd') },
        },
      })
      const points = new THREE.Points(geometry, material)
      const group = new THREE.Group()
      group.add(points)
      scene.add(group)

      const resize = () => {
        const w = host.clientWidth || 1
        const h = host.clientHeight || 1
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        // keep the shell a comfortable size on narrow screens
        camera.position.z = w / h < 0.8 ? 6.2 : 4.6
        camera.updateProjectionMatrix()
        material.uniforms.uSize.value = Math.max(0.8, h / 900) * 2.1 * renderer.getPixelRatio()
      }
      resize()
      const ro = new ResizeObserver(resize)
      ro.observe(host)

      // camera dolly-in (reference: y -0.1 -> 0, z 0.9 -> 1 over 3s power2.out)
      const dolly = { y: -0.1, s: 1.12 }
      if (!env.reduced) gsap.to(dolly, { y: 0, s: 1, duration: 3, ease: 'power2.out', delay: 0.2 })
      else { dolly.y = 0; dolly.s = 1 }

      const mouse = { x: 0, y: 0, tx: 0, ty: 0, lx: 0.3, ly: 0.2 }
      const onMove = (e) => {
        mouse.tx = (e.clientX / window.innerWidth) * 2 - 1
        mouse.ty = (e.clientY / window.innerHeight) * 2 - 1
      }
      if (!lite) window.addEventListener('pointermove', onMove, { passive: true })

      let visible = true
      const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }, { threshold: 0 })
      io.observe(host)

      const tick = (time) => {
        if (!visible) return
        mouse.x += (mouse.tx - mouse.x) * 0.05
        mouse.y += (mouse.ty - mouse.y) * 0.05
        mouse.lx += (mouse.tx - mouse.lx) * 0.1
        mouse.ly += (-mouse.ty * 0.6 + 0.3 - mouse.ly) * 0.1
        material.uniforms.uTime.value = env.reduced ? 0 : time
        material.uniforms.uLight.value.set(mouse.lx, mouse.ly)
        group.rotation.y = (env.reduced ? 0 : time * 0.04) - 0.05 * mouse.x * 4
        group.rotation.x = -0.02 * mouse.y * 4
        group.scale.setScalar(1 / dolly.s)
        group.position.y = dolly.y
        renderer.render(scene, camera)
      }
      gsap.ticker.add(tick)

      cleanup = () => {
        gsap.ticker.remove(tick)
        window.removeEventListener('pointermove', onMove)
        ro.disconnect()
        io.disconnect()
        geometry.dispose()
        material.dispose()
        renderer.dispose()
        renderer.forceContextLoss()
        renderer.domElement.remove()
      }
    }).catch(() => {})

    return () => { disposed = true; cleanup() }
  }, [density])

  return <div ref={hostRef} className={`signal-field ${className}`} aria-hidden="true" />
}
