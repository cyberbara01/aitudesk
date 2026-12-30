// Buttons of glass: the picture under a button is bent at its edge, a little soft in its middle, and light runs along the rim.
// Drawn here and not by CSS: Safari has no way to bend what lies under an element.
function glass(cv, tell) { const g = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" }); if (!g) return null;
  const mini = document.createElement("canvas"), mc = mini.getContext("2d", { alpha: false }); let P, U, tx, vao;
  const VS = "#version 300 es\nprecision highp float;uniform vec4 box;uniform vec2 size;out vec2 p;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;p=q*(box.zw+34.);vec2 s=(box.xy+p)/size;gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.);}",
    FS = `#version 300 es
precision highp float;uniform sampler2D T;uniform vec4 box;uniform vec2 size;uniform float r,a,D,S,soft,tint,light,edge;in vec2 p;out vec4 o;
float sd(vec2 q,vec2 b,float r){q=abs(q)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 at(vec2 q,float l){return textureLod(T,clamp(q/size,.001,.999),l).rgb;}
void main(){float d=sd(p,box.zw,r);float cover=clamp(.5-d*D,0.,1.);
 float e2=max(sd(p-vec2(0.,7.),box.zw-2.,r),0.),shade=(light>.5?.13:.3)*exp(-e2*e2/210.);
 vec2 q=abs(p)-box.zw+r,s=sign(p),n=min(q.x,q.y)>0.?normalize(q)*s:(q.x>q.y?vec2(s.x,0.):vec2(0.,s.y));
 float x=1.-clamp(-d/edge,0.,1.),bend=1.-sqrt(max(0.,1.-x*x));vec2 w=box.xy+p-n*bend*edge*1.9;
 float k=soft*(1.-.55*x),l=max(0.,log2(max(k*S*.8,1.)));vec3 c=at(w,l)*2.;for(int i=0;i<12;i++){float t=float(i)*2.39996,m=sqrt((float(i)+.5)/12.);c+=at(w+vec2(cos(t),sin(t))*k*m*1.5,l);}c/=14.;
 float y=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(y),c,1.18),0.);c=light>.5?mix(c,vec3(1.),tint):mix(c,vec3(.17,.18,.215),tint*3.4);c+=x*x*x*(light>.5?.1:.07);
 float lit=pow(abs(dot(n,normalize(vec2(.55,1.)))),1.6),top=n.y<0.||(n.y==0.&&n.x<0.)?1.:.72,rim=smoothstep(1.5,.2,abs(d+.75));
 c=mix(c,vec3(1.),rim*(.2+.8*lit)*top*(light>.5?.95:.62));if(light>.5)c*=1.-.05*smoothstep(3.5,1.8,abs(d+3.2))*x;
 float ring=light>.5?.16*smoothstep(1.2,.2,abs(d-.4)):0.;float out_=max(shade,ring);vec3 dark=light>.5?vec3(.1,.2,.45):vec3(0.,.01,.05);
 o=vec4(c*cover+dark*out_*(1.-cover),cover+out_*(1.-cover))*a;}`;
  const init = () => { P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(q)); g.attachShader(P, q); } g.linkProgram(P); U = {}; for (const k of ["T", "box", "size", "r", "a", "D", "S", "soft", "tint", "light", "edge"]) U[k] = g.getUniformLocation(P, k); vao = g.createVertexArray(); tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); };
  init(); cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); tell(false); }); cv.addEventListener("webglcontextrestored", () => { init(); tell(true); });
  // list: [x, y, w, h, corner, strength 0…1, softness, how white]
  return (from, W, H, D, list, light) => { if (g.isContextLost()) return; const w = Math.round(W * D), h = Math.round(H * D), S = W < 860 ? 1.5 : 1; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const mw = Math.round(W * S), mh = Math.round(H * S); if (mini.width !== mw || mini.height !== mh) { mini.width = mw; mini.height = mh; } for (const c of from) mc.drawImage(c, 0, 0, mw, mh);
    g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(P); g.bindVertexArray(vao); g.bindTexture(g.TEXTURE_2D, tx); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, mini); g.generateMipmap(g.TEXTURE_2D); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.uniform2f(U.size, W, H); g.uniform1f(U.D, D); g.uniform1f(U.S, S); g.uniform1f(U.light, light ? 1 : 0);
    for (const [x, y, bw, bh, r, a, soft, tint] of list) { g.uniform4f(U.box, x + bw / 2, y + bh / 2, bw / 2, bh / 2); g.uniform1f(U.r, Math.min(r, bh / 2, bw / 2)); g.uniform1f(U.a, a); g.uniform1f(U.soft, soft); g.uniform1f(U.tint, tint); g.uniform1f(U.edge, Math.min(20, bh * .42, r)); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); } }; }
