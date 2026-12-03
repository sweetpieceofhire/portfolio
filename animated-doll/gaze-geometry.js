export const neutral = Object.freeze([0, -13, 0, -13]);

export function ellipse(eye) {
  const circle = eye.shape === 'circle';
  const angle = (circle ? 0 : eye.angle) * Math.PI / 180;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  return {angle, sin, cos, rx:eye.rx, ry:circle ? eye.rx : eye.ry};
}

function ellipseExit(eye, ux, uy) {
  const {cos,sin,rx,ry} = ellipse(eye);
  const x = (ux*cos+uy*sin)/rx, y = (-ux*sin+uy*cos)/ry;
  const cx = (eye.cx*cos+eye.cy*sin)/rx, cy = (-eye.cx*sin+eye.cy*cos)/ry;
  const a = x*x+y*y, b = x*cx+y*cy;
  return (b+Math.sqrt(Math.max(0,b*b+a*(1-cx*cx-cy*cy))))/a;
}

function directionalExit(eye, x, y) {
  return 1 / Math.hypot(x ? x/eye[x<0?'left':'right'] : 0, y ? y/eye[y<0?'up':'down'] : 0);
}

export function movement(eye, x, y, squint, neutralX=0, neutralY=-13) {
  const strength = Math.hypot(x,y);
  if (!strength) return [0,0];
  const ux=x/strength, uy=y/strength;
  let limit = Math.min(ellipseExit(eye,ux,uy),directionalExit(eye,ux,uy));
  if (squint) {
    // Intersect the whole ray with the existing, narrower squint envelope.
    const fits = distance => {
      const px=neutralX+ux*distance, py=neutralY+uy*distance;
      return Math.hypot(px/squint[px<0?'left':'right'],py/squint[py<0?'up':'down'])<=1;
    };
    if (!fits(limit)) {
      let inside=0, outside=limit;
      for(let i=0;i<12;i++){
        const middle=(inside+outside)/2;
        if(fits(middle))inside=middle;
        else outside=middle;
      }
      limit=inside;
    }
  }
  const travel = limit * Math.min(1,strength);
  return [ux*travel,uy*travel];
}

export function calibratedOffsets(eyes, [x,y], squintEyes) {
  return eyes.flatMap((area,i)=>{
    const nx=neutral[2*i], ny=neutral[2*i+1];
    const [dx,dy]=movement(area,x,y,squintEyes?.[i],nx,ny);
    return [nx+dx,ny+dy];
  });
}
