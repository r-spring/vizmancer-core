const knob = (key,label,min,max,step,value) => ({key,label,min,max,step,value});
export const geometryFields = [
  knob('mesh','Torus / sphere / cube',0,2,1,0),
  knob('orbit','Orbit °',-180,180,1,25),
  knob('tilt','Tilt °',-90,90,1,28),
  knob('speed','Orbit °/s',-180,180,1,24),
  knob('distance','Camera distance',2,10,0.01,3.5),
  knob('wireframe','Wireframe',0,1,1,0),
  {key:'color',label:'Surface',color:true,value:'#5cdcc5'},
  {key:'background',label:'Background',color:true,value:'#0c1020'}
];

function surface(sphere) {
  const vertices = [], faces = [];
  const columns = 36, rows = 18;
  for (let j=0; j<=rows; j++) {
    const v = sphere ? Math.PI*(j/rows-0.5) : 2*Math.PI*j/rows;
    const r = sphere ? Math.cos(v) : 0.72+0.28*Math.cos(v);
    const z = (sphere ? 1 : 0.28)*Math.sin(v);
    for (let i=0; i<columns; i++) {
      const u = 2*Math.PI*i/columns;
      vertices.push([r*Math.cos(u),r*Math.sin(u),z]);
      if (j===rows) continue;
      const a = j*columns+i, b = j*columns+(i+1)%columns;
      if (sphere && j===0) faces.push([a,b+columns,a+columns]);
      else if (sphere && j===rows-1) faces.push([a,b,b+columns]);
      else faces.push([a,b,b+columns,a+columns]);
    }
  }
  return {vertices,faces};
}

const cube = {
  vertices:Array.from({length:8},(_,i)=>[1,2,4].map(bit=>(i&bit) ? 0.65 : -0.65)),
  faces:[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]
};
const meshes = [surface(false),surface(true),cube];

export function drawGeometry(ctx,p,timeSeconds) {
  const {width,height} = ctx.canvas;
  const {vertices,faces} = meshes[p.mesh];
  const az = (p.orbit+timeSeconds*p.speed)*Math.PI/180;
  const el = p.tilt*Math.PI/180;
  const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
  const focal = Math.min(width,height)*1.4;
  const points = vertices.map(([x,y,z])=>{
    const u = ca*x+sa*z, d = ca*z-sa*x;
    const v = ce*y-se*d, depth = p.distance-(se*y+ce*d);
    return {x:u,y:v,z:-depth,sx:width/2+u*focal/depth,sy:height/2-v*focal/depth};
  });
  const visible = [];
  for (const face of faces) {
    const a = points[face[0]], b = points[face[1]], c = points[face[2]];
    const ux=b.x-a.x, uy=b.y-a.y, uz=b.z-a.z;
    const vx=c.x-a.x, vy=c.y-a.y, vz=c.z-a.z;
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    if (nx*a.x+ny*a.y+nz*a.z>=0) continue;
    const light = Math.max(0,(-0.36*nx+0.48*ny+0.8*nz)/Math.hypot(nx,ny,nz));
    const depth = face.reduce((sum,i)=>sum+points[i].z,0)/face.length;
    visible.push({face,light,depth});
  }
  visible.sort((a,b)=>a.depth-b.depth);
  const rgb = p.color.slice(1).match(/../g).map(hex=>parseInt(hex,16));
  ctx.save();
  ctx.fillStyle=p.background;
  ctx.fillRect(0,0,width,height);
  ctx.lineJoin='round';
  ctx.lineWidth=p.wireframe ? 1.2 : 0.75;
  for (const {face,light} of visible) {
    const color = rgb.map(channel=>Math.min(255,Math.round(channel*(0.19+0.81*light)+80*light**18)));
    ctx.beginPath();
    for (const id of face) ctx.lineTo(points[id].sx,points[id].sy);
    ctx.closePath();
    ctx.strokeStyle='rgb('+color.join(',')+')';
    ctx.fillStyle=p.wireframe ? p.background : ctx.strokeStyle;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
