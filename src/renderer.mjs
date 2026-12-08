import { createSpriteAnimator, frameIndex, poseFrame, enemyVisualOffset } from './animation.mjs';
import { drawLivingMap } from './ambient-scene.mjs';
/** Canvas renderer. The simulation owns state; the renderer receives a frame snapshot. */
export function createRenderer({ ctx, IMGS, UNIT_DEFS, computeUnitStats, findNearestValidPad, getFrame, drawBackground = () => false }) {
  let cw, ch, state, activeRegion, activePads;
  const animator=createSpriteAnimator();
  // === RENDERER (60 FPS, Zero ctx.filter, Custom Hazard & New Enemy Visuals) ===
  function drawShieldEmblem(px, py, r, strokeCol, fillCol) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px, py - r); ctx.lineTo(px + r * 0.85, py - r * 0.45);
    ctx.lineTo(px + r * 0.72, py + r * 0.35); ctx.lineTo(px, py + r);
    ctx.lineTo(px - r * 0.72, py + r * 0.35); ctx.lineTo(px - r * 0.85, py - r * 0.45);
    ctx.closePath();
    if (fillCol) { ctx.fillStyle = fillCol; ctx.fill(); }
    ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  }

  function drawStar(cx, cy, r, col) {
    ctx.save(); ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
      else ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
    }
    ctx.closePath(); ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 1.4;
    ctx.stroke(); ctx.fill(); ctx.restore();
  }

  function drawUnit(u) {
    const px = u.x * cw, py = u.y * ch;
    const im = IMGS[`${u.type}_${u.level === 3 ? 3 : 1}`];
    const size = cw * (u.level === 3 ? 0.172 : 0.146);
    const idleBreath = 1 + Math.sin(state.time * 4 + u.id) * 0.032;

    let offX = 0, offY = 0, rot = 0, sx = 1, sy = idleBreath, chargeGlow = 0;
    if (u.animT > 0) {
      const p = 1 - u.animT / u.animDur;
      if (p < 0.24) {
        const a = p / 0.24; chargeGlow = a;
        if (u.type === 'monk') { offY = a * 4; offX = -a * 5 * u.facing; rot = -a * 0.22 * u.facing; sx = 1 + a * 0.10; sy = 1 - a * 0.12; }
        else if (u.type === 'archer') { offX = -a * 8 * u.facing; rot = -a * 0.14 * u.facing; sx = 1 - a * 0.08; sy = 1 + a * 0.08; }
        else if (u.type === 'mage' || u.type === 'sage') { offY = -a * 10; sx = 1 - a * 0.06; sy = 1 + a * 0.12; }
        else { offY = -a * 6; rot = -a * 0.10; }
      } else if (p < 0.58) {
        const s = Math.sin(((p - 0.24) / 0.34) * Math.PI); chargeGlow = 1;
        if (u.type === 'monk') { offY = -s * 18; offX = s * 14 * u.facing; rot = s * 0.42 * u.facing; sx = 1 + s * 0.16; sy = 1 - s * 0.10; }
        else if (u.type === 'archer') { offX = s * 7 * u.facing; rot = s * 0.12 * u.facing; sx = 1 + s * 0.14; sy = 1 - s * 0.08; }
        else if (u.type === 'mage' || u.type === 'sage') { offY = -10 - s * 9; sx = 1 + s * 0.16; sy = 1 + s * 0.14; }
        else { offY = -6 - s * 7; rot = s * 0.18 * u.facing; sx = 1 + s * 0.12; sy = 1 + s * 0.10; }
      } else {
        const r = (p - 0.58) / 0.42;
        const bounce = Math.sin(r * Math.PI) * (1 - r);
        offY = bounce * 4; sx = 1 + bounce * 0.08; sy = 1 - bounce * 0.07;
      }
    }

    if (u.level === 3) {
      const orbCol = UNIT_DEFS[u.type].color;
      for (let oi = 0; oi < 2; oi++) {
        const ang = state.time * 2.8 + oi * Math.PI + u.id;
        const ox = px + Math.cos(ang) * size * 0.44;
        const oy = py - size * 0.12 + Math.sin(ang) * size * 0.22;
        ctx.save(); ctx.fillStyle = orbCol; ctx.shadowColor = orbCol; ctx.shadowBlur = 8;
        ctx.globalAlpha = 0.72;
        ctx.beginPath(); ctx.arc(ox, oy, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    if (chargeGlow > 0.2) {
      ctx.save(); ctx.beginPath();
      ctx.arc(px + offX, py - size * 0.15 + offY, size * 0.32 * chargeGlow, 0, Math.PI * 2);
      ctx.strokeStyle = UNIT_DEFS[u.type].color; ctx.globalAlpha = 0.35 * chargeGlow; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    const shadowScale = Math.max(0.65, 1 + offY * 0.02);
    ctx.beginPath();
    ctx.ellipse(px, py + size * 0.22, size * 0.34 * shadowScale, size * 0.13 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();

    if (u.level >= 2) {
      ctx.save(); ctx.translate(px, py + size * 0.2); ctx.scale(1, 0.42);
      ctx.rotate(state.time * (u.level === 3 ? 2.0 : 1.0));
      ctx.beginPath(); ctx.arc(0, 0, size * (u.level === 3 ? 0.52 : 0.42), 0, Math.PI * 2);
      ctx.strokeStyle = u.ascend > 0 ? '#b388ff' : (u.level === 3 ? '#f5c969' : '#3de0a8');
      ctx.lineWidth = u.level === 3 ? 3 : 2; ctx.setLineDash([6, 4]); ctx.stroke();
      ctx.restore();
    }

    if (u.type === 'monk' && u.respawnTimer > 0) ctx.globalAlpha = 0.35;

    if (im && im.complete && im.naturalWidth > 0) {
      ctx.save();
      ctx.translate(px + offX, py - size * 0.12 + offY);
      ctx.rotate(rot);
      ctx.scale(u.facing * sx, sy);
      if (u.evolveGlow > 0 || u.animT > 0) {
        ctx.shadowColor = u.evolveGlow > 0 ? '#f5c969' : UNIT_DEFS[u.type].color;
        ctx.shadowBlur = u.evolveGlow > 0 ? 22 * u.evolveGlow : 12;
      }
      const attacking=u.animT>0&&u.animDur>0;
      animator.draw(ctx,im,attacking?'attack':'idle',attacking?poseFrame(1-u.animT/u.animDur):frameIndex(state.time,5,u.id),size);
      ctx.restore();
    }

    const starSpacing = 9;
    const startX = px - ((u.level - 1) * starSpacing) / 2;
    for (let s = 0; s < u.level; s++) drawStar(startX + s * starSpacing, py + size * 0.36, 4.1, u.level === 3 ? '#f5c969' : '#8bf5cb');
    if (u.ascend > 0) {
      ctx.font = '900 10px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#000'; ctx.lineWidth = 2.6;
      ctx.strokeText(`+${u.ascend}`, px, py - size * 0.56);
      ctx.fillStyle = '#d8c2ff'; ctx.fillText(`+${u.ascend}`, px, py - size * 0.56);
    }

    u.relics.forEach((r, idx) => {
      const rx = px + size * 0.36, ry = py - size * 0.26 + idx * 11;
      ctx.beginPath(); ctx.arc(rx, ry, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = r.color; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    });

    if (u.moveCd > 0) {
      ctx.font = '800 9px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb74d';
      ctx.fillText(`⏱${Math.ceil(u.moveCd)}`, px - size * 0.35, py - size * 0.36);
    }

    if (u.type === 'monk' && u.respawnTimer <= 0 && u.hp < u.maxHp) {
      const bw = size * 0.68;
      ctx.fillStyle = 'rgba(0,0,0,0.68)'; ctx.fillRect(px - bw / 2, py - size * 0.58, bw, 4);
      ctx.fillStyle = '#3de0a8'; ctx.fillRect(px - bw / 2, py - size * 0.58, bw * Math.max(0, u.hp / u.maxHp), 4);
    }
    ctx.restore();
  }

  function drawEnemy(e) {
    const offset=enemyVisualOffset(e,activeRegion.path,cw,ch);
    const px=e.x*cw+offset.x,py=e.y*ch+offset.y;
    const im = IMGS[e.img];
    const size = cw * e.size;
    const lift = e.isFlying ? 15 + Math.sin(state.time * 7 + e.id) * 4 : 0;
    const bob = e.isFlying || e.stunTimer > 0 || e.blockedBy ? 0 : Math.abs(Math.sin(state.time * (e.isBoss ? 5 : 9) + e.id)) * 3.5;

    ctx.save();
    if (e.isBoss && e.bossTelegraph > 0) {
      const p = 1 - e.bossTelegraph / 1.1;
      ctx.beginPath(); ctx.arc(px, py, cw * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 61, 0, ${0.15 + 0.22 * p})`; ctx.fill();
      ctx.strokeStyle = '#ff5252'; ctx.lineWidth = 2.5; ctx.stroke();
    }

    // Ground shadow
    ctx.beginPath();
    ctx.ellipse(px, py + size * 0.26, size * (e.isFlying ? 0.24 : 0.35), size * (e.isFlying ? 0.09 : 0.14), 0, 0, Math.PI * 2);
    ctx.fillStyle = e.isFlying ? 'rgba(0,0,0,0.36)' : 'rgba(0,0,0,0.5)';
    ctx.fill();

    if (e.mutated) {
      ctx.beginPath(); ctx.ellipse(px, py + size * 0.24, size * 0.42, size * 0.16, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(179, 136, 255, 0.72)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    if (e.slowTimer > 0) {
      ctx.beginPath(); ctx.ellipse(px, py + size * 0.22, size * 0.40, size * 0.15, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#5ce1e6'; ctx.lineWidth = 2; ctx.stroke();
    }

    // Flying Wings behind sprite
    if (e.isFlying) {
      const flap = Math.sin(state.time * 16 + e.id) * 7;
      ctx.save();
      ctx.translate(px, py - size * 0.12 - lift);
      ctx.fillStyle = 'rgba(92, 225, 230, 0.34)';
      ctx.strokeStyle = '#80deea'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(-size * 0.55, -14 + flap, -size * 0.65, -2 + flap);
      ctx.lineTo(-size * 0.2, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(size * 0.55, -14 + flap, size * 0.65, -2 + flap);
      ctx.lineTo(size * 0.2, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Magic Shield (Spirit Warden)
    if (e.magicResist > 0) {
      ctx.save();
      ctx.translate(px, py - size * 0.1 - lift - bob);
      ctx.rotate(state.time * 2.4);
      ctx.beginPath(); ctx.arc(0, 0, size * 0.48, 0, Math.PI * 1.4);
      ctx.strokeStyle = '#b388ff'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, size * 0.48, Math.PI, Math.PI * 2.2);
      ctx.strokeStyle = '#5ce1e6'; ctx.lineWidth = 2.0; ctx.stroke();
      ctx.restore();
    }

    // Stone Golem rocky glow
    if (e.splitOnDeath > 0 || e.isMini) {
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py - size * 0.08 - bob, size * 0.40, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffab40'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 4]); ctx.stroke();
      ctx.restore();
    }

    // Sprite (zero ctx.filter!)
    if (im && im.complete && im.naturalWidth > 0) {
      ctx.save();
      ctx.translate(px, py - size * 0.1 - bob - lift);
      const stride=e.isFlying||e.stunTimer>0||e.blockedBy?0:Math.sin(state.time*(e.isBoss?5:9)+e.id)*.025;
      ctx.scale(e.facing*(1+stride),1-stride);
      if (e.type === 'stone_golem' || e.isMini) ctx.scale(1.12, 0.94);
      if (e.type === 'spirit_warden') ctx.scale(0.95, 1.05);
      const frozen=e.stunTimer>0,walking=!e.isFlying&&!e.blockedBy&&!frozen;
      animator.draw(ctx,im,walking?'walk':'idle',frozen?0:frameIndex(state.time,walking?10:5,e.id),size);
      if (e.hitFlash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255, 240, 190, 0.42)';
        ctx.beginPath(); ctx.arc(0, 0, size * 0.36, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Freeze / Stun Ice Crystal Overlay
    if (e.stunTimer > 0) {
      const cy = py - size * 0.12 - bob - lift;
      ctx.save();
      ctx.fillStyle = 'rgba(92, 225, 230, 0.28)';
      ctx.strokeStyle = '#e0fcff'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(px, cy - size * 0.36); ctx.lineTo(px + size * 0.26, cy);
      ctx.lineTo(px, cy + size * 0.34); ctx.lineTo(px - size * 0.26, cy);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // Foreground health indicators remain visible above battle effects.
  function drawEnemyHealth(e) {
    const offset=enemyVisualOffset(e,activeRegion.path,cw,ch);
    const px=e.x*cw+offset.x,py=e.y*ch+offset.y,size=cw*e.size;
    const lift=e.isFlying?15+Math.sin(state.time*7+e.id)*4:0;
    const bob=e.isFlying||e.stunTimer>0||e.blockedBy?0:Math.abs(Math.sin(state.time*(e.isBoss?5:9)+e.id))*3.5;
    const bw=Math.max(e.isBoss?38:19,size*(e.isBoss?.95:.72)),bh=e.isBoss?6:4;
    const x=Math.max(2,Math.min(cw-bw-2,px-bw/2));
    const y=Math.max(2,Math.min(ch-bh-2,py-size*.56-bob-lift));
    const ratio=e.maxHp>0?Math.max(0,Math.min(1,e.hp/e.maxHp)):0;
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.9)';ctx.fillRect(x-1,y-1,bw+2,bh+2);
    ctx.fillStyle='#38292a';ctx.fillRect(x,y,bw,bh);
    ctx.fillStyle=e.burnTimer>0?'#ff8a50':e.isBoss?'#ff7043':e.isFlying?'#5ce1e6':'#ef5350';
    ctx.fillRect(x,y,bw*ratio,bh);
    if(e.antiHealTimer>0){
      ctx.fillStyle='#b388ff';ctx.font='900 9px Inter,sans-serif';ctx.textAlign='center';
      ctx.fillText('✕',Math.min(cw-5,x+bw+5),y+4);
    }
    ctx.restore();
  }

  function render() {
    ({ cw, ch, state, activeRegion, activePads } = getFrame());
    const mapIm=IMGS[activeRegion.imgKey];
    const gpuActive=drawBackground(mapIm,state.ambient,activeRegion,state.time);
    ctx.clearRect(0,0,cw,ch);
    ctx.save();
    if(!gpuActive){
      if(mapIm&&mapIm.complete&&mapIm.naturalWidth>0)ctx.drawImage(mapIm,0,0,cw,ch);
      else {ctx.fillStyle='#101d1a';ctx.fillRect(0,0,cw,ch);}
      for(const p of state.ambient){ctx.save();ctx.globalAlpha=.55;ctx.fillStyle=p.isLeaf?activeRegion.leafCol:activeRegion.ambientCol;
        ctx.beginPath();ctx.arc(p.x*cw,p.y*ch,p.r,0,Math.PI*2);ctx.fill();ctx.restore();}
    }
    drawLivingMap(ctx,activeRegion,cw,ch,state.time,gpuActive);
    if(state.shakeTime>0){const mag=Math.min(3,state.shakeMag);ctx.translate((Math.random()-.5)*mag*2,(Math.random()-.5)*mag*2);}

    // Pre-wave animated path flow
    if (!state.waveActive && !state.ended) {
      ctx.save(); ctx.beginPath();
      activeRegion.path.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(pt.x * cw, pt.y * ch); else ctx.lineTo(pt.x * cw, pt.y * ch); });
      ctx.strokeStyle = 'rgba(245, 201, 105, 0.38)'; ctx.lineWidth = 3;
      ctx.setLineDash([8, 14]); ctx.lineDashOffset = -state.time * 42; ctx.stroke(); ctx.restore();
    }

    // Region Hazard Visuals
    if (state.blizzardTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(92, 225, 230, 0.12)';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = 'rgba(224, 252, 255, 0.35)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        const sx = ((state.time * 180 + i * 73) % (cw + 80)) - 40;
        const sy = ((state.time * 240 + i * 97) % (ch + 80)) - 40;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 18, sy + 24); ctx.stroke();
      }
      ctx.restore();
    } else if (activeRegion.hazard && activeRegion.hazard.id === 'swamp_fog' && state.waveActive) {
      ctx.save();
      const fg = ctx.createRadialGradient(cw * 0.5, ch * 0.5, cw * 0.25, cw * 0.5, ch * 0.5, ch * 0.72);
      fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(65, 28, 92, 0.22)');
      ctx.fillStyle = fg; ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }

    // Lava zones
    for (const lz of state.lavaZones) {
      const lx = lz.x * cw, ly = lz.y * ch, lr = lz.r * cw;
      ctx.save();
      const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      g.addColorStop(0, 'rgba(255, 112, 67, 0.58)'); g.addColorStop(0.65, 'rgba(216, 67, 21, 0.32)'); g.addColorStop(1, 'rgba(216, 67, 21, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    // Pads
    const activeCard = state.draggingCard || state.selectedCard;
    const selDef = activeCard ? UNIT_DEFS[activeCard] : null;
    for (const pad of activePads) {
      if (state.units.some(u => u.padId === pad.id)) continue;
      const px = pad.x * cw, py = pad.y * ch;
      if (selDef && selDef.kind === pad.kind) {
        const pulse = 0.72 + Math.sin(state.time * 6) * 0.25;
        ctx.save(); ctx.beginPath(); ctx.arc(px, py, cw * 0.055, 0, Math.PI * 2);
        ctx.fillStyle = pad.kind === 'melee' ? `rgba(245,201,105,${0.26 * pulse})` : `rgba(61,224,168,${0.26 * pulse})`;
        ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = pad.kind === 'melee' ? '#f5c969' : '#3de0a8'; ctx.stroke();
        if (pad.kind === 'melee') drawShieldEmblem(px, py, 8, '#fff7d6', 'rgba(245,201,105,0.45)');
        else { ctx.strokeStyle = '#eafff7'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(px - 6, py); ctx.lineTo(px + 6, py); ctx.moveTo(px, py - 6); ctx.lineTo(px, py + 6); ctx.stroke(); }
        ctx.restore();
      } else if (pad.kind === 'melee' && !selDef) {
        drawShieldEmblem(px, py, 7, 'rgba(245, 201, 105, 0.30)', null);
      }
    }

    // Synergy arcs (reads cachedStats!)
    for (const u of state.units) {
      const st = u.cachedStats || computeUnitStats(u);
      for (const link of st.links) {
        ctx.save(); ctx.beginPath(); ctx.moveTo(u.x * cw, u.y * ch); ctx.lineTo(link.to.x * cw, link.to.y * ch);
        ctx.strokeStyle = link.color; ctx.globalAlpha = 0.17 + Math.sin(state.time * 4) * 0.06;
        ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.restore();
      }
    }

    // Inspected range OR Equip highlight
    if (state.equippingRelicIdx !== null) {
      for (const u of state.units) {
        if (u.relics.length >= 2) continue;
        ctx.save(); ctx.beginPath(); ctx.arc(u.x * cw, u.y * ch, cw * 0.075, 0, Math.PI * 2);
        ctx.strokeStyle = '#3de0a8'; ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.restore();
      }
    } else if (state.inspectedUnitId) {
      const iu = state.units.find(x => x.id === state.inspectedUnitId);
      if (iu && !UNIT_DEFS[iu.type].globalRange) {
        const st = iu.cachedStats || computeUnitStats(iu);
        const rng = st.range * cw;
        ctx.save(); ctx.beginPath(); ctx.arc(iu.x * cw, iu.y * ch, rng, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(245, 201, 105, 0.10)'; ctx.fill();
        ctx.strokeStyle = 'rgba(245, 201, 105, 0.78)'; ctx.lineWidth = 1.8; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.restore();
      }
    }

    // Depth-sorted units & enemies (flying enemies drawn above ground units!)
    const drawList = [];
    for (const u of state.units) drawList.push({ y: u.y, fly: 0, kind: 'unit', obj: u });
    for (const e of state.enemies) drawList.push({ y: e.y, fly: e.isFlying ? 1 : 0, kind: 'enemy', obj: e });
    drawList.sort((a, b) => (a.fly - b.fly) || (a.y - b.y));
    for (const item of drawList) { if (item.kind === 'unit') drawUnit(item.obj); else drawEnemy(item.obj); }

    // Projectiles
    for (const p of state.projectiles) {
      const px = p.x * cw, py = p.y * ch;
      ctx.save();
      if (p.trail.length > 1) {
        ctx.beginPath();
        p.trail.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(pt.x * cw, pt.y * ch); else ctx.lineTo(pt.x * cw, pt.y * ch); });
        ctx.lineTo(px, py);
        ctx.strokeStyle = p.color; ctx.globalAlpha = 0.30; ctx.lineWidth = p.kind === 'fireball' ? 4 : 2; ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (p.kind === 'fireball') {
        const g = ctx.createRadialGradient(px, py, 2, px, py, 11);
        g.addColorStop(0, '#fff7cc'); g.addColorStop(0.5, '#ff7043'); g.addColorStop(1, 'rgba(255,61,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'spirit') {
        ctx.fillStyle = '#3de0a8'; ctx.shadowColor = '#3de0a8'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
      } else {
        const ang = Math.atan2((p.ty - p.y) * ch, (p.tx - p.x) * cw);
        ctx.translate(px, py); ctx.rotate(ang);
        ctx.strokeStyle = p.color; ctx.lineWidth = p.isCrit ? 4 : 3;
        ctx.shadowColor = p.color; ctx.shadowBlur = 9;
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(8, 0); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(8, 0, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Piercing Dragon Sword Waves
    for (const pw of state.piercingWaves) {
      ctx.save();
      ctx.translate(pw.x * cw, pw.y * ch); ctx.rotate(pw.ang);
      ctx.globalAlpha = Math.min(1, pw.life / (pw.maxLife * 0.45));
      ctx.strokeStyle = pw.color; ctx.shadowColor = pw.color; ctx.shadowBlur = 14;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(-6, 0, 22, -0.95, 0.95); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-4, 0, 20, -0.75, 0.75); ctx.stroke();
      ctx.restore();
    }

    // Jade Dragon Ulti
    if (state.dragonSweep && state.dragonSweep.trail.length > 2) {
      const ds = state.dragonSweep;
      ctx.save();
      for (let ti = 0; ti < ds.trail.length; ti++) {
        const pt = ds.trail[ti];
        const frac = (ti + 1) / ds.trail.length;
        ctx.beginPath();
        ctx.arc(pt.x * cw, pt.y * ch, 5 + frac * 16, 0, Math.PI * 2);
        ctx.fillStyle = ti % 2 === 0 ? `rgba(61, 224, 168, ${frac * 0.75})` : `rgba(245, 201, 105, ${frac * 0.65})`;
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(ds.x * cw, ds.y * ch, 20, 0, Math.PI * 2);
      ctx.fillStyle = '#eafff7'; ctx.shadowColor = '#3de0a8'; ctx.shadowBlur = 26; ctx.fill();
      ctx.strokeStyle = '#f5c969'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }

    // Sky Strikes
    for (const sk of state.skyStrikes) {
      if (sk.delay > 0) continue;
      const p = Math.min(1, sk.t / sk.dur);
      const sx = sk.tx * cw, sy = sk.ty * ch;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(sx, sy, sk.splash * cw * (0.4 + 0.6 * Math.min(1, p * 1.5)), sk.splash * cw * 0.45, 0, 0, Math.PI * 2);
      ctx.strokeStyle = sk.color; ctx.globalAlpha = (1 - p) * 0.85; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]); ctx.stroke();
      ctx.setLineDash([]);
      for (const off of sk.offsets) {
        const lp = Math.max(0, Math.min(1, (p - off.lag) / 0.62));
        if (lp <= 0 || lp >= 1.15) continue;
        const bx = (sk.tx + off.ox) * cw;
        const targetY = (sk.ty + off.oy) * ch;
        const startY = targetY - ch * 0.32;
        const curY = startY + (targetY - startY) * Math.min(1, lp * 1.25);
        const fade = lp > 0.8 ? (1 - (lp - 0.8) / 0.35) : 1;
        ctx.globalAlpha = Math.max(0, fade);
        ctx.strokeStyle = '#e0f7fa'; ctx.shadowColor = sk.color; ctx.shadowBlur = 14;
        ctx.lineWidth = sk.executeBoss ? 6 : 3.2;
        ctx.beginPath(); ctx.moveTo(bx, curY - 38); ctx.lineTo(bx, curY); ctx.stroke();
        ctx.strokeStyle = '#f5c969'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(bx - 7, curY - 26); ctx.lineTo(bx + 7, curY - 26); ctx.stroke();
      }
      ctx.restore();
    }

    // Effects
    for (const fx of state.effects) {
      const t = 1 - fx.life / fx.maxLife;
      const fxX = fx.x * cw, fxY = fx.y * ch;
      ctx.save();
      if (fx.kind === 'thunder') {
        ctx.strokeStyle = '#e0fcff'; ctx.shadowColor = '#5ce1e6'; ctx.shadowBlur = 20;
        ctx.lineWidth = Math.max(1, 6 * (1 - t));
        ctx.beginPath(); ctx.moveTo(fxX + 12, 0); ctx.lineTo(fxX - 12, fxY * 0.34);
        ctx.lineTo(fxX + 14, fxY * 0.67); ctx.lineTo(fxX, fxY); ctx.stroke();
        ctx.beginPath(); ctx.arc(fxX, fxY, fx.r * cw * (0.35 + 0.65 * t), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(92,225,230,${1 - t})`; ctx.lineWidth = 3.5; ctx.stroke();
      } else if (fx.kind === 'slash_arc' && fx.extra) {
        const dir = fx.extra.dir;
        ctx.translate(fxX, fxY - 8);
        ctx.beginPath();
        const a0 = dir > 0 ? -1.1 + t * 0.8 : Math.PI - 0.8 - t * 0.8;
        ctx.arc(0, 0, fx.r * cw, a0, a0 + 1.5);
        ctx.strokeStyle = fx.color; ctx.globalAlpha = 1 - t; ctx.lineWidth = 5 * (1 - t * 0.5);
        ctx.shadowColor = fx.color; ctx.shadowBlur = 12; ctx.stroke();
      } else if (fx.kind === 'cast_sigil') {
        ctx.translate(fxX, fxY + 8); ctx.scale(1, 0.45); ctx.rotate(t * 3.5);
        ctx.beginPath(); ctx.arc(0, 0, fx.r * cw * (0.6 + 0.5 * t), 0, Math.PI * 2);
        ctx.strokeStyle = fx.color; ctx.globalAlpha = 1 - t; ctx.lineWidth = 2.6; ctx.setLineDash([6, 4]); ctx.stroke();
      } else if (fx.kind === 'bolt' && fx.extra) {
        ctx.strokeStyle = '#5ce1e6'; ctx.lineWidth = 2.6; ctx.globalAlpha = 1 - t;
        ctx.beginPath();
        const mx = (fxX + fx.extra.tx * cw) / 2 + (Math.random() - 0.5) * 14;
        const my = (fxY + fx.extra.ty * ch) / 2 + (Math.random() - 0.5) * 14;
        ctx.moveTo(fxX, fxY); ctx.lineTo(mx, my); ctx.lineTo(fx.extra.tx * cw, fx.extra.ty * ch); ctx.stroke();
      } else if (fx.kind === 'burst') {
        ctx.beginPath(); ctx.arc(fxX, fxY, fx.r * cw * (0.28 + 0.72 * t), 0, Math.PI * 2);
        ctx.fillStyle = fx.color; ctx.globalAlpha = 0.44 * (1 - t); ctx.fill();
        ctx.globalAlpha = 0.88 * (1 - t); ctx.strokeStyle = fx.color; ctx.lineWidth = 2.6; ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(fxX, fxY, fx.r * cw * (0.35 + 0.65 * t), 0, Math.PI * 2);
        ctx.strokeStyle = fx.color; ctx.globalAlpha = 1 - t; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
    }

    // Dynamic Particles
    // Rendering budget only: gameplay particle lifetimes and simulation remain intact.
    const particleStride = state.particles.length > 140 ? 2 : 1;
    for (let i = 0; i < state.particles.length; i += particleStride) {
      const p = state.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x * cw, p.y * ch, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Unit Reposition / Swap Ghost
    if (state.unitDrag && state.unitDrag.dragging && state.dragPos) {
      const du = state.units.find(x => x.id === state.unitDrag.unitId);
      if (du) {
        const wantKind = UNIT_DEFS[du.type].kind;
        for (const pad of activePads) {
          if (pad.kind !== wantKind || pad.id === du.padId) continue;
          const occ = state.units.find(x => x.padId === pad.id);
          ctx.save(); ctx.beginPath(); ctx.arc(pad.x * cw, pad.y * ch, cw * 0.06, 0, Math.PI * 2);
          ctx.fillStyle = occ ? 'rgba(245, 201, 105, 0.28)' : 'rgba(61, 224, 168, 0.26)';
          ctx.fill(); ctx.lineWidth = 2.5;
          ctx.strokeStyle = occ ? '#f5c969' : '#3de0a8'; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(occ ? '⇄' : '↓', pad.x * cw, pad.y * ch);
          ctx.restore();
        }
        const im = IMGS[`${du.type}_${du.level === 3 ? 3 : 1}`];
        if (im && im.complete) {
          const s = cw * 0.16;
          ctx.save(); ctx.globalAlpha = 0.88;
          ctx.drawImage(im, state.dragPos.x * cw - s / 2, state.dragPos.y * ch - s * 0.65, s, s);
          ctx.restore();
        }
      }
    }

    // Card Drag Ghost
    if (state.draggingCard && state.dragPos) {
      const def = UNIT_DEFS[state.draggingCard];
      const snap = findNearestValidPad(state.dragPos.x, state.dragPos.y, def.kind);
      const gx = (snap ? snap.x : state.dragPos.x) * cw, gy = (snap ? snap.y : state.dragPos.y) * ch;
      ctx.save();
      if (!def.globalRange) {
        const rangeMult = (activeRegion.hazard && activeRegion.hazard.id === 'swamp_fog') ? 0.92 : 1;
        ctx.beginPath(); ctx.arc(gx, gy, def.range[0] * rangeMult * cw, 0, Math.PI * 2);
        ctx.fillStyle = snap ? 'rgba(61,224,168,0.14)' : 'rgba(239,83,80,0.10)'; ctx.fill();
        ctx.strokeStyle = snap ? '#3de0a8' : '#ef5350'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.stroke();
      }
      const im = IMGS[`${state.draggingCard}_1`];
      if (im && im.complete) { const s = cw * 0.15; ctx.globalAlpha = snap ? 0.92 : 0.6; ctx.drawImage(im, gx - s / 2, gy - s * 0.62, s, s); }
      ctx.restore();
    }

    // Floating texts
    for (const f of state.floatTexts) {
      ctx.save(); ctx.globalAlpha = Math.min(1, f.life / (f.maxLife * 0.5));
      const label=f.count>1?f.text+' ×'+f.count:f.text;
      ctx.font=`800 ${Math.min(f.numeric?12:13,f.size)}px Inter,sans-serif`;ctx.textAlign='center';
      ctx.lineWidth=2.5;ctx.strokeStyle='rgba(0,0,0,.88)';
      const x=Math.max(5,Math.min(cw-5,f.x*cw)),y=Math.max(13,f.y*ch);
      ctx.strokeText(label,x,y,cw*.76);ctx.fillStyle=f.color;ctx.fillText(label,x,y,cw*.76);
      ctx.restore();
    }

    for(const e of state.enemies)if(e.hp>0&&!e.isBoss)drawEnemyHealth(e);
    for(const e of state.enemies)if(e.hp>0&&e.isBoss)drawEnemyHealth(e);
    ctx.restore();
  }



  return render;
}
