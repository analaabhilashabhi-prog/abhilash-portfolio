const main = document.querySelector('main');
const frame = document.querySelector('.scene');
const canvas = frame.querySelector('canvas');
const image = frame.querySelector('img');
const full = document.querySelector('#full');
const motion = document.querySelector('#motion');
let hideTimer;
function reveal() {
  main.classList.remove('quiet');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => main.classList.add('quiet'), 2200);
}
for (const event of ['pointermove', 'pointerdown', 'keydown']) main.addEventListener(event, reveal);
reveal();
if (document.fullscreenEnabled) {
  full.hidden = false;
  full.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : main.requestFullscreen()).catch(reveal);
  document.addEventListener('fullscreenchange', () => { full.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'; });
}
const plate = new Image();
plate.src = './flower-plate.webp';
const leaves = document.querySelectorAll('.leaf');
const hint = document.querySelector('.hint');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let progress = 0;
let renderScroll = () => {};
function ease(x){
  x=Math.min(1,Math.max(0,x));
  return x*x*(3-2*x);
}
function scrollScene(){
  progress=Math.max(0,Math.min(1,main.scrollTop/Math.max(1,main.scrollHeight-main.clientHeight)));
  const closed=ease((progress-.10)/.32)*(1-ease((progress-.58)/.36));
  leaves.forEach((leaf,i)=>{
    const sign=i===0?-1:1;
    const distance=101*(1-closed);
    leaf.style.transform='translateX('+sign*distance+'%) rotate('+sign*5*(1-closed)+'deg)';
    leaf.style.visibility=closed===0?'hidden':'visible';
  });
  hint.style.opacity=1-ease(progress/.09);
  image.style.transformOrigin='85% 96%';
  image.style.transform=progress>=.5?'scale(2.35)':'scale(1)';
  image.alt=progress>=.5?'Sunlit pink wildflowers on the meadow slope':'Pink wildflowers on sunlit green hills beneath towering white clouds';
  renderScroll();
}
main.addEventListener('scroll',scrollScene,{passive:true});
new ResizeObserver(scrollScene).observe(main);
scrollScene();
await Promise.all([image.decode(), plate.decode()]);
const gl = canvas.getContext('webgl', {alpha:false,antialias:false,depth:false});
if (gl) start();
function start() {
  const program = gl.createProgram();
  function attach(kind, source) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  attach(gl.VERTEX_SHADER, 'attribute vec2 pos;varying vec2 uv;void main(){uv=vec2(pos.x,-pos.y)*.5+.5;gl_Position=vec4(pos,0.,1.);}');
  attach(gl.FRAGMENT_SHADER, `precision highp float;
  varying vec2 uv;
  uniform sampler2D photo;
  uniform sampler2D background;
  uniform vec2 crop;
  uniform float phase;
  uniform float travel;
  void main(){
    vec2 p=(uv-.5)*crop+.5;
    if(travel>=.5){
      p=(p-vec2(.85,.96))/2.35+vec2(.85,.96);
    }else{
      float rise=smoothstep(0.,.46,travel);
      p.y+=rise*(1.-p.y)*mix(.038,.125,smoothstep(.38,.78,p.y));
    }
    float angle=6.2831853*phase;
    // Translate cloud detail once. Pin the thin band above the skyline and
    // ease the displacement to zero at the image edges.
    float sky=1.-smoothstep(.46,.50,p.y);
    float edge=smoothstep(0.,.035,p.x)*smoothstep(0.,.035,1.-p.x);
    vec2 cloud=vec2(.0055*sin(angle),.0012*(1.-cos(angle))*smoothstep(0.,.03,p.y));
    vec3 base=texture2D(background,p-cloud*sky*edge).rgb;
    if(p.y>.68){
      // The detail layer is zero wherever the plate already equals the photo.
      // A wind gust travels across the flower clusters; the plate never moves.
      float gust=sin(5.*angle-7.*p.x)+.22*sin(8.*angle-12.*p.x);
      float depth=smoothstep(.69,.97,p.y);
      vec2 tip=p-vec2(.00155*gust,.00024*gust*gust)*depth;
      base+=texture2D(photo,tip).rgb-texture2D(background,tip).rgb;
    }
    gl_FragColor=vec4(base,1.);
  }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,'pos');
  gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  function bindImage(name,unit,img){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
    for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
    gl.uniform1i(gl.getUniformLocation(program,name),unit);
  }
  bindImage('photo',0,image);
  bindImage('background',1,plate);
  const phase=gl.getUniformLocation(program,'phase'),crop=gl.getUniformLocation(program,'crop');
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  let moving=!preference.matches, elapsed=0, last=null, raf=0;
  const travel=gl.getUniformLocation(program,"travel");
  function draw(){gl.uniform1f(travel,reduced.matches?(progress>=.5?1:0):progress);gl.uniform1f(phase,(elapsed%40000)/40000);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
  function fit(){
    const {width,height}=frame.getBoundingClientRect();
    const density=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(width*density);canvas.height=Math.round(height*density);
    gl.viewport(0,0,canvas.width,canvas.height);
    const ratio=(width/height)/(image.naturalWidth/image.naturalHeight);
    gl.uniform2f(crop,Math.min(1,ratio),Math.min(1,1/ratio));draw();
  }
  function tick(now){if(last!==null)elapsed+=now-last;last=now;draw();raf=requestAnimationFrame(tick);}
  function update(){
    cancelAnimationFrame(raf);last=null;
    motion.textContent=moving?'Pause':'Play';
    if(moving&&!document.hidden)raf=requestAnimationFrame(tick);
  }
  motion.onclick=()=>{moving=!moving;update();};
  preference.onchange=()=>{moving=!preference.matches;update();};
  document.addEventListener('visibilitychange',update);
  canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(raf);canvas.hidden=true;motion.hidden=true;});
  new ResizeObserver(fit).observe(frame);
  renderScroll=draw;
  fit();canvas.hidden=false;motion.hidden=false;update();
}
