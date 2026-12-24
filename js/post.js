// The camera's finishing: soft contact shadows in every corner, light that spills, and colour that stays true.
import * as T from '../vendor/three.js';
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const quad = (fs, uni) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: uni, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false });
export class Post {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new T.Mesh(new T.PlaneGeometry(2, 2)); this.mesh.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.mesh);
    const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
    this.main = rt({ samples: 4, depthBuffer: true }); this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); this.ao = rt(); this.b = [0, 1, 2].map(() => [rt(), rt()]);
    const u = (v) => ({ value: v }); this.u = { d: u(this.main.depthTexture), px: u(new T.Vector2()), nf: u(new T.Vector2()), pr: u(new T.Vector2()), of: u(new T.Vector2()), rad: u(3.2), on: u(1) };
    this.mAO = quad(`varying vec2 v; uniform sampler2D d; uniform vec2 px, nf, pr, of; uniform float rad;
      float z(vec2 p){ float k = texture2D(d, p).x; return nf.x * nf.y / (nf.y - k * (nf.y - nf.x)); }
      vec3 P(vec2 p){ float q = z(p); return vec3((p * 2. - 1. + of) * pr * q, -q); }
      void main(){ float k0 = texture2D(d, v).x; if (k0 > .99999) { gl_FragColor = vec4(1.); return; } vec3 c = P(v), r = P(v + vec2(px.x, 0.)) - c, l = c - P(v - vec2(px.x, 0.)), t = P(v + vec2(0., px.y)) - c, b = c - P(v - vec2(0., px.y)); vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
      float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, o = 0.; vec2 R = clamp(vec2(rad / (-c.z)) / pr * .5, px * 2., vec2(.09));
      for (int i = 0; i < 14; i++) { float f = (float(i) + .5) / 14.; vec2 q = v + vec2(cos(a), sin(a)) * R * f; a += 2.39996; vec3 w = P(q) - c; float m = dot(w, w); o += max(0., dot(w, n) - .02 * -c.z * .06 - .03) / (m + .15) * smoothstep(rad * rad * 2.2, 0., m); } gl_FragColor = vec4(clamp(1. - o * rad * .16, 0., 1.), -c.z, 0., 1.); }`, { d: this.u.d, px: this.u.px, nf: this.u.nf, pr: this.u.pr, of: this.u.of, rad: this.u.rad });
    this.mDown = quad('varying vec2 v; uniform sampler2D t; uniform float cut; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.) * px; c += min(texture2D(t, v + o).rgb, vec3(3.4)); } c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(cut > 0. ? c * smoothstep(cut, cut * 2., l) : c, 1.); }', { t: u(null), cut: u(0), px: u(new T.Vector2()) });
    this.mBlur = quad('varying vec2 v; uniform sampler2D t; uniform vec2 dir; void main(){ vec3 c = texture2D(t, v).rgb * .227; c += (texture2D(t, v + dir * 1.385).rgb + texture2D(t, v - dir * 1.385).rgb) * .316; c += (texture2D(t, v + dir * 3.231).rgb + texture2D(t, v - dir * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: u(null), dir: u(new T.Vector2()) });
    this.mEnd = quad(`varying vec2 v; uniform sampler2D c, a, b0, b1, b2, d; uniform vec2 apx, nf; uniform float bloom, on, night;
      float z(vec2 p){ float k = texture2D(d, p).x; return nf.x * nf.y / (nf.y - k * (nf.y - nf.x)); }
      vec3 neutral(vec3 c){ float s = .76, x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float e = 1. - s, q = 1. - e * e / (p + e - s); c *= q / p; float g = 1. - 1. / (.15 * (p - q) + 1.); return mix(c, vec3(q), g); }
      void main(){ vec4 k = texture2D(c, v); k.a = clamp(k.a, 0., 1.); float o = 1.; if (on > .5) { float z0 = z(v), s = 0., w = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 q = texture2D(a, v + (vec2(float(x), float(y)) + .5) * apx).rg; float g = exp(-abs(q.g - z0) * 24. / z0) + 1e-4; s += q.r * g; w += g; } o = s / w; o = mix(1., o, k.a); }
      vec3 h = k.rgb * mix(vec3(.16, .13, .34) + .84 * o * vec3(1., 1., .93), vec3(1.), o * o); vec3 bl = texture2D(b0, v).rgb * .5 + texture2D(b1, v).rgb * .35 + texture2D(b2, v).rgb * .3; h += bl * bloom; h = neutral(max(h, 0.)); h = mix(h * 12.92, 1.055 * pow(max(h, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, h)); h += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; gl_FragColor = vec4(h * step(.0001, k.a + night), clamp(k.a + max(bl.r, max(bl.g, bl.b)) * bloom * night, 0., 1.)); }`, { c: u(this.main.texture), a: u(this.ao.texture), b0: u(this.b[0][0].texture), b1: u(this.b[1][0].texture), b2: u(this.b[2][0].texture), d: this.u.d, apx: u(new T.Vector2()), nf: this.u.nf, bloom: u(0.5), on: this.u.on, night: u(0) });
  }
  size(w, h) { w = Math.max(4, Math.round(w)); h = Math.max(4, Math.round(h)); this.w = w; this.h = h; this.main.setSize(w, h); const a = [w >> 1, h >> 1]; this.ao.setSize(...a); this.b.forEach((p, i) => p.forEach((t) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2))))); }
  pass(m, t) { this.mesh.material = m; this.r.setRenderTarget(t); this.r.render(this.s, this.cam); }
  render(scene, cam, { night, ao = true, rad = 3.2 }) {
    const r = this.r, U = this.u; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); U.nf.value.set(cam.near, cam.far); const m = cam.projectionMatrix.elements; U.pr.value.set(1 / m[0], 1 / m[5]); U.of.value.set(m[8], m[9]); U.px.value.set(1 / this.w, 1 / this.h); U.rad.value = rad; U.on.value = ao ? 1 : 0; r.shadowMap.needsUpdate = false;
    if (ao) this.pass(this.mAO, this.ao);
    let src = this.main; this.b.forEach(([a, b], i) => { const D = this.mDown.uniforms; D.t.value = src.texture; D.cut.value = i ? 0 : 1.15 - night * 0.35; D.px.value.set(0.5 / src.width, 0.5 / src.height).multiplyScalar(i ? 1 : 2); this.pass(this.mDown, a); const B = this.mBlur.uniforms; for (let k = 0; k < 2; k++) { B.t.value = a.texture; B.dir.value.set((1 + k) / a.width, 0); this.pass(this.mBlur, b); B.t.value = b.texture; B.dir.value.set(0, (1 + k) / a.height); this.pass(this.mBlur, a); } src = a; });
    const E = this.mEnd.uniforms; E.apx.value.set(1 / this.ao.width, 1 / this.ao.height); E.bloom.value = 0.3 + night * 0.55; E.night.value = night; this.pass(this.mEnd, null);
  }
}
