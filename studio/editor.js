import {inputs} from './render.js';

const W = 146, H = 118;
const inlet = (node, port) => node.y + H/2 + (inputs(node.type) === 2 ? (port ? 22 : -22) : 0);
const tint = type => type === 'output' ? '#55d7b1' : type === 'blend' ? '#eea95e' : inputs(type) ? '#61bfff' : '#b59bff';
const clamp = n => Math.min(2.5, Math.max(.15, n));

export function mountEditor(host, model, changed) {
  host.innerHTML = `
    <style>
    .vz-board{position:relative;overflow:hidden;height:100%;width:100%;touch-action:none;user-select:none;outline:none;background-color:#111419;background-image:radial-gradient(#363c46 1px,transparent 1.2px);cursor:grab;font:12px system-ui;color:#e7ebf0}
    .vz-board *{box-sizing:border-box}
    .vz-world{position:absolute;top:0;left:0;transform-origin:0 0}
    .vz-lines{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none}
    .vz-lines path{fill:none;stroke-linecap:round}
    .vz-hit{stroke:transparent;stroke-width:14;cursor:crosshair;pointer-events:stroke}
    .vz-hit:hover + path{stroke:#fff}
    .vz-card{position:absolute;width:${W}px;height:${H}px;border-radius:6px;box-shadow:0 0 0 1px #414955,0 7px 16px #0005;background:#232831;cursor:move}
    .vz-card:hover{box-shadow:0 0 0 1px #838f9e}
    .vz-card:focus-visible{outline:2px solid white;outline-offset:4px}
    .vz-card.active{box-shadow:0 0 0 2px var(--tone),0 7px 20px #0008;z-index:2}
    .vz-card header{display:flex;align-items:center;gap:6px;height:27px;padding:0 9px;font:600 12px system-ui;text-transform:capitalize;pointer-events:none}
    .vz-card header:before{content:'';width:6px;height:6px;border-radius:50%;background:var(--tone)}
    .vz-card header span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .vz-card small{color:#ffbc68;font:10px monospace}
    .vz-card small:empty{display:none}
    .vz-card .vz-preview{pointer-events:auto;padding:0;width:21px;height:19px;line-height:1;color:#acb5c6;background:#16191e;border:0;flex:none;cursor:pointer}
    .vz-card .vz-preview:hover{color:white}
    .vz-card .vz-preview[aria-pressed=true]{background:#70efc3;color:#102017}
    .vz-box{position:absolute;pointer-events:none;z-index:3;background:#69d6ff18;border:1px solid #69d6ff}
    .vz-card canvas{display:block;width:130px;height:82px;margin:auto;pointer-events:none;object-fit:contain;background:#0b0d11;border-radius:2px}
    .vz-port{position:absolute;display:grid;place-items:center;width:24px;height:24px;transform:translate(-50%,-50%);cursor:crosshair}
    .vz-port:after{content:'';width:9px;height:9px;border:2px solid #151820;border-radius:50%;background:var(--tone)}
    .vz-port:hover:after{box-shadow:0 0 0 2px #fff;transform:scale(1.2)}
    .vz-board .vz-fit{position:absolute;bottom:12px;right:12px;color:#ced6df;padding:6px 10px;border:1px solid #404853;background:#21262e;border-radius:5px;font:11px monospace;cursor:pointer;z-index:4}
    .vz-board .vz-fit:hover{background:#333c48}
    </style>
    <div class="vz-board" role="group" tabindex="0" aria-label="Node graph. Shift drag to select. V toggles viewer. F fits all. Enter frames a node. Arrows move selection, Shift moves ten units. Escape clears selection. Delete removes selection.">
      <div class="vz-world"><svg class="vz-lines"></svg></div>
      <button type="button" class="vz-fit" title="Frame graph (F)"></button>
    </div>`;
  const board = host.querySelector('.vz-board'), world = board.firstElementChild;
  const lines = world.firstElementChild, fitButton = board.lastElementChild;
  const cards = new Map();
  const box = document.createElement('div');
  box.className='vz-box';
  let scale=1, dx=0, dy=0, drag=null;
  const node = id => model.nodes.find(n => n.id === id);
  function select(ids, primary=ids.at(-1)) {
    model.selection=ids;
    model.selected=primary ?? null;
  }
  function preview(id) {
    model.viewer=model.viewer===id ? null : id;
    commit();
  }
  function view() {
    world.style.transform = `translate(${dx}px,${dy}px) scale(${scale})`;
    const grid = scale * (scale < .5 ? 64 : 24);
    board.style.backgroundSize = `${grid}px ${grid}px`;
    board.style.backgroundPosition = `${dx-grid/2}px ${dy-grid/2}px`;
    fitButton.textContent = Math.round(scale*100) + '%  ·  Fit';
  }
  function fit() {
    const ns = model.nodes;
    if (!ns.length || !board.clientWidth || !board.clientHeight) return view();
    const x = Math.min(...ns.map(n=>n.x)), y = Math.min(...ns.map(n=>n.y));
    const w = Math.max(...ns.map(n=>n.x)) + W - x, h = Math.max(...ns.map(n=>n.y)) + H - y;
    scale = clamp(Math.min(1.15,(board.clientWidth-70)/w,(board.clientHeight-76)/h));
    dx = (board.clientWidth-w*scale)/2-x*scale;
    dy = (board.clientHeight-h*scale)/2-y*scale;
    view();
  }
  function focusNode(id) {
    const n=node(id);
    if (!n || drag) return;
    scale=clamp(Math.min(1.6,board.clientWidth/(W+60),board.clientHeight/(H+88)));
    dx=board.clientWidth/2-(n.x+W/2)*scale;
    dy=board.clientHeight/2-(n.y+H/2)*scale;
    view();
    if(model.selected!==id || model.selection.length>1) {select([id]); commit();}
    board.focus({preventScroll:true});
  }
  function point(e) {
    const rect = board.getBoundingClientRect();
    return {x:(e.clientX-rect.left-dx)/scale,y:(e.clientY-rect.top-dy)/scale};
  }
  function wire(x,y,u,v,color,index) {
    const d = Math.max(42,Math.abs(u-x)*.52);
    const path = document.createElementNS(lines.namespaceURI,'path');
    path.setAttribute('d',`M${x},${y} C${x+d},${y} ${u-d},${v} ${u},${v}`);
    if (index !== undefined) {
      const hit = path.cloneNode();
      hit.setAttribute('class','vz-hit');
      hit.dataset.edge = index;
      lines.append(hit);
    } else path.setAttribute('stroke-dasharray','6 5');
    path.setAttribute('stroke',color);
    path.setAttribute('stroke-width','2.5');
    lines.append(path);
  }
  function drawLines() {
    lines.replaceChildren();
    model.edges.forEach((edge,i)=>{
      if (edge === drag?.old) return;
      const a=node(edge.from), b=node(edge.to);
      if (a && b) wire(a.x+W,a.y+H/2,b.x,inlet(b,edge.port),tint(a.type),i);
    });
    if (drag?.kind === 'wire') {
      const {from,to,port,p} = drag;
      if (from) wire(from.x+W,from.y+H/2,p.x,p.y,tint(from.type));
      else wire(p.x,p.y,to.x,inlet(to,port),'#ccd8eb');
    }
  }
  function redraw() {
    if (!node(model.selected)) select([]);
    else if (!model.selection?.includes(model.selected)) select([model.selected]);
    else select(model.selection.filter(id=>node(id)),model.selected);
    if (model.viewer && !node(model.viewer)) model.viewer=null;
    for (const [id,card] of cards) {
      if (node(id)?.type !== card.dataset.type) { card.remove(); cards.delete(id); }
    }
    for (const n of model.nodes) {
      let card=cards.get(n.id);
      if (!card) {
        card=document.createElement('div');
        card.className='vz-card';
        card.tabIndex=0;
        card.setAttribute('role','group');
        card.dataset.id=n.id;
        card.dataset.type=n.type;
        card.style.setProperty('--tone',tint(n.type));
        card.innerHTML='<header><span></span><small></small><button type="button" class="vz-preview" title="Toggle viewer (V)">◉</button></header><canvas width="256" height="144"></canvas>';
        card.querySelector('button').onclick=()=>{preview(card.dataset.id); board.focus({preventScroll:true});};
        card.querySelector('canvas').dataset.node=n.id;
        function port(index,y) {
          const el=document.createElement('div');
          el.className='vz-port';
          el.dataset.port=index;
          el.title=index<0?'Output · drag to connect':'Input '+(index+1)+' · drag to connect or detach';
          el.style.left=index<0?'100%':'0';
          el.style.top=y+'px';
          card.append(el);
        }
        for(let i=0;i<inputs(n.type);i++) port(i,inlet(n,i)-n.y);
        if(n.type!=='output') port(-1,H/2);
        cards.set(n.id,card);
        world.append(card);
      }
      card.style.left=n.x+'px';
      card.style.top=n.y+'px';
      const active=model.selection.includes(n.id);
      card.classList.toggle('active',active);
      const label=n.label || n.type;
      card.querySelector('span').textContent=label;
      card.querySelector('small').textContent=n.bypass?'BYP':'';
      card.title=label+' · '+n.type+' · '+n.id+'\nDouble-click to frame · Shift-click to toggle selection';
      card.setAttribute('aria-label',label+(active?', selected':'')+(n.bypass?', bypassed':''));
      const button=card.querySelector('button');
      button.setAttribute('aria-label','Preview '+label);
      button.setAttribute('aria-pressed',String(model.viewer===n.id));
    }
    drawLines();
  }
  function commit() { redraw(); changed(); }
  function cycle(from,to) {
    const pending=[to], seen=new Set();
    while (pending.length) {
      const id=pending.pop();
      if (id===from) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      for(const e of model.edges) if(e.from===id) pending.push(e.to);
    }
    return false;
  }
  board.onpointerdown=e=>{
    if(drag || e.button>1 || e.target.closest('button')) return;
    board.focus({preventScroll:true});
    board.setPointerCapture(e.pointerId);
    const card=e.target.closest('.vz-card'), n=card && node(card.dataset.id);
    const p=point(e), start={id:e.pointerId,x:e.clientX,y:e.clientY};
    if(!n && e.button===0 && e.shiftKey) {
      drag={...start,kind:'box',p};
    }
    else if(!n || e.button===1) drag={...start,kind:'pan',dx,dy,clear:e.button===0};
    else if(e.target.matches('.vz-port')) {
      const port=Number(e.target.dataset.port);
      const old=model.edges.find(edge=>edge.to===n.id && edge.port===port);
      drag={...start,kind:'wire',p,port,old,from:port<0?n:old?node(old.from):null,to:n};
      drawLines();
    } else {
      const included=model.selection.includes(n.id);
      if(e.shiftKey && included) {
        select(model.selection.filter(id=>id!==n.id));
        return commit();
      }
      if(!included || model.selected!==n.id) {
        select(included ? model.selection : e.shiftKey ? [...model.selection,n.id] : [n.id],n.id);
        commit();
      }
      const group=model.nodes.filter(item=>model.selection.includes(item.id))
        .map(item=>({item,x:item.x,y:item.y}));
      drag={...start,kind:'move',group,single:e.shiftKey?null:n.id};
    }
  };
  board.onpointermove=e=>{
    if(drag?.id!==e.pointerId) return;
    const a=e.clientX-drag.x,b=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(a,b)<3) return;
    drag.moved=true;
    if(drag.kind==='pan') {dx=drag.dx+a; dy=drag.dy+b; view(); return;}
    const p=point(e);
    if(drag.kind==='wire') { drag.p=p; drawLines(); }
    else if(drag.kind==='box') {
      if(!box.isConnected) world.append(box);
      box.style.left=Math.min(drag.p.x,p.x)+'px';
      box.style.top=Math.min(drag.p.y,p.y)+'px';
      box.style.width=Math.abs(drag.p.x-p.x)+'px';
      box.style.height=Math.abs(drag.p.y-p.y)+'px';
    } else {
      for(const {item,x,y} of drag.group) {
        item.x=x+Math.round(a/scale);
        item.y=y+Math.round(b/scale);
        const card=cards.get(item.id);
        card.style.left=item.x+'px';
        card.style.top=item.y+'px';
      }
      drawLines();
    }
  };
  board.onpointerup=e=>{
    if(drag?.id!==e.pointerId) return;
    const d=drag;
    drag=null;
    if(d.kind==='pan' && !d.moved && d.clear) {select([]); commit();}
    if(d.kind==='box') {
      box.remove();
      if(!d.moved) return;
      const p=point(e);
      const hits=model.nodes.filter(n=>n.x+W>=Math.min(p.x,d.p.x) && n.x<=Math.max(p.x,d.p.x)
        && n.y+H>=Math.min(p.y,d.p.y) && n.y<=Math.max(p.y,d.p.y));
      select(hits.map(n=>n.id));
      return commit();
    }
    if(d.kind==='move') {
      if(d.moved) return commit();
      if(d.single && d.group.length>1) {select([d.single]); commit();}
    }
    if(d.kind!=='wire') return;
    const target=document.elementFromPoint(e.clientX,e.clientY);
    const n=target?.closest('.vz-card'), port=Number(target?.dataset.port);
    if(d.moved && n && board.contains(n) && (d.from?port>=0:port===-1)) {
      const from=d.from?d.from.id:n.dataset.id, to=d.from?n.dataset.id:d.to.id;
      const slot=d.from?port:d.port;
      if(!cycle(from,to)) {
        model.edges=model.edges.filter(edge=>edge!==d.old && !(edge.to===to && edge.port===slot));
        model.edges.push({from,to,port:slot});
        return commit();
      }
    } else if(d.moved && d.old && target===board) {
      model.edges=model.edges.filter(edge=>edge!==d.old);
      return commit();
    }
    drawLines();
  };
  board.onlostpointercapture=e=>{
    if(drag?.id===e.pointerId) {const moved=drag.kind==='move' && drag.moved; box.remove(); drag=null; drawLines(); if(moved) changed();}
  };
  board.oncontextmenu=e=>{
    if(e.target.dataset.edge!==undefined) {
      e.preventDefault();
      model.edges.splice(Number(e.target.dataset.edge),1); commit();
    }
  };
  board.addEventListener('wheel',e=>{
    e.preventDefault();
    if(drag) return;
    const p=point(e), next=clamp(scale*Math.exp(-e.deltaY*.0015));
    dx+=p.x*(scale-next); dy+=p.y*(scale-next); scale=next;
    view();
  },{passive:false});
  board.ondblclick=e=>{
    // Pointer capture can retarget the click to the board.
    const hit=document.elementFromPoint(e.clientX,e.clientY);
    const card=hit?.closest('.vz-card');
    if(card && world.contains(card) && !hit.closest('.vz-port,button')) focusNode(card.dataset.id);
  };
  board.onkeydown=e=>{
    if(drag || e.altKey || e.target.closest('button')) return;
    if(e.ctrlKey || e.metaKey) {
      if(e.key.toLowerCase()==='a') {
        e.preventDefault(); e.stopPropagation();
        select(model.nodes.map(n=>n.id)); commit();
      }
      return;
    }
    const card=e.target.closest('.vz-card');
    const selected=node(model.selected);
    if(e.key.toLowerCase()==='f') fit();
    else if(e.key.toLowerCase()==='v' && (card || selected)) {
      e.preventDefault(); e.stopPropagation();
      preview(card?.dataset.id ?? selected.id);
    }
    else if(e.key==='Escape') {
      e.preventDefault(); e.stopPropagation();
      board.focus({preventScroll:true});
      if(selected) {select([]); commit();}
    }
    else if((e.key==='Enter' && (card || selected)) || (card && e.key===' ')) {
      e.preventDefault(); e.stopPropagation();
      focusNode(card?.dataset.id ?? selected.id);
    }
    else if(selected && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault(); e.stopPropagation();
      const step=e.shiftKey ? 10 : 1;
      for(const n of model.nodes) if(model.selection.includes(n.id)) {
        n.x+=step*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
        n.y+=step*((e.key==='ArrowDown')-(e.key==='ArrowUp'));
      }
      commit();
    }
    else if(['Delete','Backspace'].includes(e.key) && model.selected!==null) {
      e.preventDefault(); e.stopPropagation();
      const removed=new Set(model.selection);
      model.nodes=model.nodes.filter(n=>!removed.has(n.id));
      model.edges=model.edges.filter(edge=>!removed.has(edge.from) && !removed.has(edge.to));
      select([]); commit();
    }
  };
  fitButton.onclick=()=>{fit(); board.focus();};
  redraw.fit=fit;
  redraw.focus=focusNode;
  redraw.center=()=>({x:(board.clientWidth/2-dx)/scale-W/2,y:(board.clientHeight/2-dy)/scale-H/2});
  redraw(); fit();
  return redraw;
}
