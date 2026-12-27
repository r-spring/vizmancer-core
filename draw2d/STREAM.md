# STREAM v1
unit=texel Rgba32f; ints stored as exact f32; i->(i%4096,i/4096); T=16px tile
origin bottom-left, y up: tile row 0, pixel row 0, texture row 0 = bottom
0: (w,h,cols,rows)  1: (bg,0,0,0) encoder writes 0; renderer sets bg=1 to start from texture b2  2: clear premul rgba  3: 0
4..4+cols*rows: tile row-major (first_cmd_texel,n_cmd,0,0)
then any order: cmds,segs,covers,paints
cmd=2 texels: c0(op,seg_first,seg_n,paint_first) c1(cover_first,back,rule,0)
op: 1 fill; 2 k=cov; 3 k=k*cov; 4 k=1 (clip mask k starts 1 per tile)
rule: 0 nonzero 1 evenodd; cover_first 0=none
seg=(x0,y0,x1,y1) px relative to the tile corner nearest (0,0); y in [0,16] (clipped to tile row, endpoints in contour order), x unclipped
cover=4 texels=16 f32: winding at pixel-row r from segs wholly left of the tile
paint=5 texels+2*stops: p0(kind,blend,extend,n_stops) p1(inv a,b,c,d) p2(inv e,f,0,0) p3 params p4 rgba premul; stop=(t,0,0,0),(premul rgba)
kind 0 solid | 1 linear p3=(ax,ay,bx,by) | 2 radial p3=(cx,cy,r,0) | 3 image p3=(slot,w,h,smooth)
blend 0 over 1 add 2 multiply 3 screen; extend 0 pad 1 repeat 2 reflect

## coverage at pixel (i,j) tile-local
w=back + cover[j] + sum(seg) S
S: x(y)=x0+(x1-x0)*((y-y0)/(y1-y0)); ya,yb=clamp(y0,j,j+1),clamp(y1,j,j+1); dy=yb-ya; dy==0->0; xa,xb=x at ya,yb; ua=i+1-xa ub=i+1-xb
 m = 1 if min(ua,ub)>=1; 0 if max(ua,ub)<=0; |ub-ua|<1e-3 -> clamp((ua+ub)/2,0,1); else (G(ub)-G(ua))/(ub-ua)
 G(u)=0 u<=0; u*u/2 u<1; u-1/2
 S=dy*m
nonzero: min(|w|,1); evenodd: t=|w|-2*floor(|w|/2); t>1 ? 2-t : t

## pixel
D = bg if given else clear; k=1; per cmd in order: cov=coverage(cmd); fill: S=paint(p)*(cov*k); D=blend(S,D)
p=pixel centre in device px, q=inv*p
gradient t: linear dot(q-a,b-a)/|b-a|^2; radial |q-c|/r; pad: as is; repeat t-floor(t); reflect u=t-2*floor(t/2), u>1?2-u:u
 color: t<=t0 -> c0; t>=tn -> cn; else lerp in the first pair with t<t[i+1]; result*rgba
image: s=clamp(q/(w,h),0,1)*texture size; smooth=bilinear from 4 texels around s-0.5, clamp edge; else texel floor(s); result*rgba
over S+D(1-Sa); add S+D, a=min(1); multiply S*D+S(1-Da)+D(1-Sa); screen S+D-S*D; all 4 channels

## encoder rules
seg->tile row r: clip y to [16r,16r+16], drop if dy==0; for col c: xmax<=16c -> cover; xmin>=16c+16 -> nothing; else seg list
cover values within 1e-4 of an integer snap to it; all 16 equal integer -> back, no cover
no segs and back==0 (or even under evenodd) -> tile skipped; clip chain: any empty -> op skipped; full -> omitted; partial -> op 2 then 3..
re-emit clip cmds only when the tile's active mask changes; mask back to none -> op 4
solid paint, a>=1, over, full tile, no partial clip -> drop the tile's earlier cmds
paint written once per op, only if some tile uses it

## bindings
shader=src/tiles.frag (GLSL 4.60); samplers in declaration order: 1 data, 2 bg, 3..6 image slot 0..3; reads only by texelFetch; no UBO; push block unused
