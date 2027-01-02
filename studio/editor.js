const W = 146, H = 118;
const inputs = type => type === 'blend' ? 2 : ['transform','levels','blur','invert','pixelate','output'].includes(type) ? 1 : 0;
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
    .vz-card small{margin-left:auto;color:#a9b2c0;font:10px monospace;max-width:60px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .vz-card canvas{display:block;width:130px;height:82px;margin:auto;pointer-events:none;object-fit:contain;background:#0b0d11;border-radius:2px}
    .vz-port{position:absolute;display:grid;place-items:center;width:24px;height:24px;transform:translate(-50%,-50%);cursor:crosshair}
    .vz-port:after{content:'';width:9px;height:9px;border:2px solid #151820;border-radius:50%;background:var(--tone)}
    .vz-port:hover:after{box-shadow:0 0 0 2px #fff;transform:scale(1.2)}
    .vz-board .vz-fit{position:absolute;bottom:12px;right:12px;color:#ced6df;padding:6px 10px;border:1px solid #404853;background:#21262e;border-radius:5px;font:11px monospace;cursor:pointer;z-index:4}
    .vz-board .vz-fit:hover{background:#333c48}
    </style>
    <div class="vz-board" role="group" tabindex="0" aria-label="Node graph. F fits all. Enter frames a node. Arrows move selection, Shift moves ten units. Escape clears selection. Delete removes selection.">
      <div class="vz-world"><svg class="vz-lines"></svg></div>
      <button type="button" class="vz-fit" title="Frame graph (F)"></button>
    </div>`;
  const board = host.querySelector('.vz-board'), world = board.firstElementChild;
  const lines = world.firstElementChild, fitButton = board.lastElementChild;
  const cards = new Map();
  let scale=1, dx=0, dy=0, drag=null;
  const node = id => model.nodes.find(n => n.id === id);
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
    if(model.selected!==id) {model.selected=id; commit();}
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
    for (const [id,card] of cards) {
      if (node(id)?.type !== card.dataset.type) { card.remove(); cards.delete(id); }
    }
    for (const n of model.nodes) {
      let card=cards.get(n.id);
      if (!card) {
        card=document.createElement('div');
        card.className='vz-card';
        card.tabIndex=0;
        card.setAttribute('role','button');
        card.setAttribute('aria-label',n.type+' '+n.id+', select and frame');
        card.title='Double-click or press Enter to frame';
        card.dataset.id=n.id;
        card.dataset.type=n.type;
        card.style.setProperty('--tone',tint(n.type));
        card.innerHTML='<header><span></span><small></small></header><canvas width="256" height="144"></canvas>';
        card.querySelector('span').textContent=n.type;
        card.querySelector('small').textContent=n.id;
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
      card.classList.toggle('active',model.selected===n.id);
      card.setAttribute('aria-pressed',String(model.selected===n.id));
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
    if(drag || e.button>1 || e.target===fitButton) return;
    board.focus({preventScroll:true});
    board.setPointerCapture(e.pointerId);
    const card=e.target.closest('.vz-card'), n=card && node(card.dataset.id);
    const p=point(e), start={id:e.pointerId,x:e.clientX,y:e.clientY};
    if(!n || e.button===1) drag={...start,kind:'pan',dx,dy,clear:e.button===0};
    else if(e.target.matches('.vz-port')) {
      const port=Number(e.target.dataset.port);
      const old=model.edges.find(edge=>edge.to===n.id && edge.port===port);
      drag={...start,kind:'wire',p,port,old,from:port<0?n:old?node(old.from):null,to:n};
      drawLines();
    } else {
      drag={...start,kind:'move',n,ox:p.x-n.x,oy:p.y-n.y};
      if(model.selected!==n.id) {model.selected=n.id; commit();}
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
    else {drag.n.x=Math.round(p.x-drag.ox); drag.n.y=Math.round(p.y-drag.oy); redraw();}
  };
  board.onpointerup=e=>{
    if(drag?.id!==e.pointerId) return;
    const d=drag;
    drag=null;
    if(d.kind==='pan' && !d.moved && d.clear) {model.selected=null; commit();}
    if(d.kind==='move' && d.moved) commit();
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
    if(drag?.id===e.pointerId) {const moved=drag.kind==='move' && drag.moved; drag=null; drawLines(); if(moved) changed();}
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
    if(card && world.contains(card) && !hit.closest('.vz-port')) focusNode(card.dataset.id);
  };
  board.onkeydown=e=>{
    if(drag || e.ctrlKey || e.metaKey || e.altKey) return;
    const card=e.target.closest('.vz-card');
    const selected=node(model.selected);
    if (e.target===fitButton) return;
    if(e.key.toLowerCase()==='f') fit();
    else if(e.key==='Escape') {
      e.preventDefault(); e.stopPropagation();
      board.focus({preventScroll:true});
      if(selected) {model.selected=null; commit();}
    }
    else if((e.key==='Enter' && (card || selected)) || (card && e.key===' ')) {
      e.preventDefault(); e.stopPropagation();
      focusNode(card?.dataset.id ?? selected.id);
    }
    else if(selected && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault(); e.stopPropagation();
      const step=e.shiftKey ? 10 : 1;
      selected.x+=step*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
      selected.y+=step*((e.key==='ArrowDown')-(e.key==='ArrowUp'));
      commit();
    }
    else if(['Delete','Backspace'].includes(e.key) && model.selected!==null) {
      e.preventDefault(); e.stopPropagation();
      const id=model.selected;
      model.nodes=model.nodes.filter(n=>n.id!==id);
      model.edges=model.edges.filter(edge=>edge.from!==id && edge.to!==id);
      model.selected=null; commit();
    }
  };
  fitButton.onclick=()=>{fit(); board.focus();};
  redraw.fit=fit;
  redraw.focus=focusNode;
  redraw.center=()=>({x:(board.clientWidth/2-dx)/scale-W/2,y:(board.clientHeight/2-dy)/scale-H/2});
  redraw(); fit();
  return redraw;
}
