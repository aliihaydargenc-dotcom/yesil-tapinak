export function getEnemyProgress(e, path) {
    const p = typeof path === 'function' ? path(e) : path;
    const prev = p[Math.max(0, e.wp - 1)];
    const next = p[e.wp];
    if (!next || !prev) return e.wp;
    const segLen = Math.hypot(next.x - prev.x, next.y - prev.y);
    if (segLen <= 0.0001) return e.wp;
    const distRem = Math.hypot(next.x - e.x, next.y - e.y);
    return e.wp - Math.min(1, distRem / segLen);
  }

export function selectTarget(u, st, def, enemies, path, aspect) {
    const mode = u.targetMode || 'first';
    let best = null;
    let bestScore = mode === 'last' || mode === 'weak' ? Infinity : -Infinity;

    for (const e of enemies) {
      if (e.hp <= 0) continue;
      if (u.type === 'monk' && e.isFlying) continue;
      if (u.type === 'monk' && e.blockedBy === u.id) return e;
      if (!def.globalRange && Math.hypot(u.x - e.x, (u.y - e.y) * aspect) > st.range) continue;

      const ePath = typeof path === 'function' ? path(e) : path;
      let score;
      if (mode === 'boss') score = (e.isBoss ? ePath.length + 1 : 0) + getEnemyProgress(e, ePath);
      else if (mode === 'first' || mode === 'last') score = getEnemyProgress(e, ePath);
      else score = e.hp;

      if (mode === 'last' || mode === 'weak') {
        if (score < bestScore) { bestScore = score; best = e; }
      } else {
        if (score > bestScore) { bestScore = score; best = e; }
      }
    }
    return best;
  }

export function waveScale(state, activeRegion, activeDifficulty) {
    const baseScale = 1 + (state.wave - 1) * 0.22 + (state.wave >= 5 ? (state.wave - 4) * 0.14 : 0);
    // Each endless wave adds pressure beyond the completed campaign.
    const endlessExp = state.endless ? Math.pow(1.135, Math.max(0, state.wave - activeRegion.waveCount)) : 1;
    return baseScale * endlessExp * activeRegion.diffMult * activeDifficulty.hpMult;
  }
