// ---------- Boussole 4.1 : le TABLEAU DE BORD du trader IA, le même sur l’ordinateur (onglet Dashboard) et sur l’iPhone.
// Fonction pure : elle reçoit les données préparées par l’ordinateur (donneesTableau() dans trader.js) et rend du HTML.
(function () {
  const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n2 = (v, d = 2) => (v == null || !isFinite(v) ? '–' : v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const eu = (v, d = 2, signe = true) => (v == null || !isFinite(v) ? '–' : `${signe ? (v >= 0 ? '+' : '−') : v < 0 ? '−' : ''}${n2(Math.abs(v), d)} €`);
  const pc = (v) => (v == null || !isFinite(v) ? '–' : `${v >= 0 ? '+' : '−'}${n2(Math.abs(v), 1)} %`);
  const cl = (v) => (v >= 0 ? 'tb-up' : 'tb-down');
  const jour = (t, o = { day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('fr-FR', o);
  const heure = (t) => new Date(t).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const nomMois = (k) => new Date(k + '-15').toLocaleDateString('fr-FR', { month: 'long' });

  // ---------- 4.5 : GRAPHIQUES, les mêmes sur l’ordinateur et sur l’iPhone. Règle : un graphique = une question, des chiffres écrits dessus.
  const pctY = (v, lo, hi) => (hi > lo ? (1 - (v - lo) / (hi - lo)) * 100 : 50);
  // la valeur du portefeuille : une ligne, le départ en pointillés, le plus haut et le plus bas écrits, la valeur du jour au bout
  function courbe(pts, depart, { H = 170 } = {}) {
    if (!pts || pts.length < 2) return '<p class="tb-vide">La courbe apparaît après les premiers trades.</p>';
    const W = 600, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = xs[0], x1 = xs.at(-1);
    const mn = Math.min(...ys), mx = Math.max(...ys), lo0 = Math.min(depart, mn), hi0 = Math.max(depart, mx), pad = (hi0 - lo0) * 0.14 || 1, lo = lo0 - pad, hi = hi0 + pad;
    const X = (x) => ((x - x0) / (x1 - x0 || 1)) * W, Y = (y) => (pctY(y, lo, hi) / 100) * H;
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(''), fin = ys.at(-1), c = fin >= depart ? 'var(--tb-vert)' : 'var(--tb-rouge)';
    const lab = (v, cls, txt) => `<span class="tbg-y ${cls}" style="top:${pctY(v, lo, hi).toFixed(1)}%">${txt}</span>`;
    const ecart = (a, b) => Math.abs(pctY(a, lo, hi) - pctY(b, lo, hi)) > 9;
    return `<div class="tbg-courbe" style="height:${H}px" role="img" aria-label="Valeur : départ ${n2(depart)} €, aujourd’hui ${n2(fin)} €, plus haut ${n2(mx)} €, plus bas ${n2(mn)} €">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="tbg-g${H}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>
        <line x1="0" x2="${W}" y1="${Y(depart).toFixed(1)}" y2="${Y(depart).toFixed(1)}" class="tbg-depart"/>
        <path d="${d}L${W},${H}L0,${H}Z" fill="url(#tbg-g${H})"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>
      ${lab(depart, 'tbg-ref', `départ ${n2(depart, 0)} €`)}
      ${mx > depart && ecart(mx, depart) && ecart(mx, fin) ? lab(mx, '', `plus haut ${n2(mx)} €`) : ''}
      ${mn < depart && ecart(mn, depart) && ecart(mn, fin) ? lab(mn, '', `plus bas ${n2(mn)} €`) : ''}
      <i class="tbg-pt" style="top:${pctY(fin, lo, hi).toFixed(1)}%;background:${c}"></i>
      <b class="tbg-fin" style="top:${pctY(fin, lo, hi).toFixed(1)}%;color:${c}">${n2(fin)} €</b>
    </div>
    <div class="tb-axe"><span>${jour(x0)}</span><span>aujourd’hui</span></div>`;
  }
  // histogramme jour par jour : le chiffre le plus haut écrit, le plafond en pointillés, aujourd’hui en plein, les week-ends en clair
  function barres(J, val, { plafond, fmt, H = 120, nomPlafond = 'plafond' } = {}) {
    const max = Math.max(plafond || 0, ...J.map(val)) * 1.1 || 1, vmax = Math.max(...J.map(val));
    const cols = J.map((x, i) => {
      const v = val(x), h = v > 0 ? Math.max(2, (v / max) * 100) : 0, info = `${jour(x.j + 'T12:00', { weekday: 'short', day: 'numeric', month: 'short' })} : ${fmt(v)}`;
      return `<div class="tbg-col${i === J.length - 1 ? ' auj' : ''}${x.ouvre === false ? ' we' : ''}" title="${e(info)}"><i style="height:${h.toFixed(1)}%"></i></div>`;
    }).join('');
    return `<div class="tbg-barres" style="height:${H}px" role="img" aria-label="Sur 30 jours, au plus ${e(fmt(vmax))} par jour">
      ${plafond ? `<span class="tbg-plafond" style="bottom:${((plafond / max) * 100).toFixed(1)}%"><em>${e(nomPlafond)} ${e(fmt(plafond))}</em></span>` : ''}
      ${vmax > 0 ? `<span class="tbg-max">${e(fmt(vmax))}</span>` : ''}${cols}</div>
      <div class="tb-axe"><span>${jour(J[0].j + 'T12:00')}</span><span>aujourd’hui</span></div>`;
  }
  // répartition : une barre par usage, la somme et la part écrites
  function repartition(L) {
    const tot = L.reduce((s, x) => s + x.eur, 0) || 1;
    return `<div class="tbg-rep">${L.map((x) => `<div class="tbg-rep-l"><span>${e(x.nom)}</span><b>${ct(x.eur)}</b><div class="tbg-rep-b"><i style="width:${Math.max(2, (x.eur / tot) * 100).toFixed(1)}%"></i></div><small>${Math.round((x.eur / tot) * 100)} %</small></div>`).join('')}</div>`;
  }
  const ct = (v) => (v == null || !isFinite(v) ? '–' : v > 0 && v < 0.1 ? n2(v * 100, 1) + ' cts' : n2(v) + ' €');

  // ---------- L’IA : ce qu’elle coûte (Dashboard de l’ordinateur et onglet Argent de l’iPhone)
  function sectionIA(I, { court = false } = {}) {
    if (!I) return '';
    // un PC pilote encore en 4.4 envoie l’ancien format : on le lit aussi
    I = { ...I, mois: I.mois ?? I.coutMois ?? 0, jour: I.jour ?? I.coutJour ?? 0, decisions: I.decisions ?? I.nMois ?? 0,
      reussite: I.reussite ?? (I.nMois ? Math.round((1 - (I.errMois || 0) / I.nMois) * 100) : null), jours: (I.jours || []).map((x) => ({ ...x, eur: x.eur ?? x.cout ?? 0 })) };
    if (!I.jours.length) I.jours = [{ j: new Date().toLocaleDateString('sv-SE'), eur: I.jour, ouvre: true }];
    const P = I.payant && I.plafond, part = P ? Math.max(0, Math.min(1, I.mois / I.plafond)) : 0;
    const L = (I.derniers || []).slice(0, court ? 4 : 6).map((x) => `<div class="tbg-dec${x.ok ? '' : ' ko'}"><div><b>${e(String(x.motif || '').replace(/^./, (c) => c.toUpperCase()))}</b><small>${heure(x.t)} · ${x.ok ? (x.n ? `${x.n} action${x.n > 1 ? 's' : ''}` : 'rien fait') : 'échec : ' + e(x.erreur)}</small></div><span>${ct(x.cout)}</span></div>`).join('');
    return `<section class="tb-carte tb-ia"><h3>L’IA : ce qu’elle coûte</h3>
      <div class="tbg-budget">
        <div class="tbg-budget-h"><span>Ce mois-ci</span><b>${n2(I.mois)} €</b>${P ? `<em>sur ${n2(I.plafond, 0)} €</em>` : ''}</div>
        ${P ? `<div class="tb-barre"><i style="width:${Math.round(part * 100)}%"></i></div><small>${Math.round(part * 100)} % du budget du mois${I.estimation ? ` · à ce rythme : ≈ ${n2(I.estimation)} € à la fin du mois` : ''}</small>` : ''}
      </div>
      <div class="tbg-k">
        <div><small>Aujourd’hui</small><b>${ct(I.jour)}</b></div>
        ${I.appels != null ? `<div><small>Appels ce mois</small><b>${I.appels}</b></div>` : ''}
        <div><small>Décisions du trader</small><b>${I.decisions}</b>${I.reussite != null && I.reussite < 100 ? `<small>${I.reussite} % réussies</small>` : ''}</div>
      </div>
      <div class="tbg-duo"><div><h4>Dépense par jour</h4>${barres(I.jours, (x) => x.eur, { fmt: ct, H: court ? 100 : 130 })}</div>
      ${I.cats?.length ? `<div><h4>À quoi sert l’argent ce mois-ci</h4>${repartition(I.cats)}</div>` : ''}</div>
      ${L ? `<h4>Dernières décisions du trader</h4><div class="tbg-decs">${L}</div>` : ''}
      ${court ? '' : '<div class="tb-actions"><button type="button" class="btn clair" data-depenses-google>Mes dépenses Google ↗</button></div>'}
    </section>`;
  }
  window.tbGraph = { courbe, barres, repartition, sectionIA };

  window.tableauHTML = function (d) {
    if (!d) return '<div class="tb"><p class="tb-vide">Le trader IA n’a pas encore démarré : ouvrez Boussole sur un ordinateur.</p></div>';
    const S = d.stats || {}, P = d.positions || [], O = d.objectifs || [];
    const objs = O.map((o) => `<div class="tb-obj"><div class="tb-obj-h"><b>${e(o.texte)}</b><span>avant le ${jour(o.date + 'T12:00', { day: 'numeric', month: 'long' })}</span></div>
      <div class="tb-barre"><i style="width:${Math.round(Math.max(0, Math.min(1, o.gain / o.cible)) * 100)}%"></i></div>
      <small><b class="${cl(o.gain)}">${eu(o.gain)}</b> sur +${n2(o.cible, 0)} € · ${o.atteint ? 'atteint ✓' : o.depasse ? 'date passée' : `reste ${eu(o.reste, 2, false)} en ${o.jours} jour${o.jours > 1 ? 's' : ''} de bourse`}</small></div>`).join('');
    const pos = P.map((p) => `<div class="tb-pos"><div><b>${e(p.nom)}</b><small>${eu(p.mise, 2, false)} · depuis le ${jour(p.depuis)}${p.stop ? ` · stop ${e(p.stop)}` : ' · sans stop'}</small>${p.raison ? `<small class="tb-pq">${e(p.raison)}</small>` : ''}</div><div class="tb-droite"><b class="${cl(p.eur)}">${eu(p.eur)}</b><small class="${cl(p.pct)}">${pc(p.pct)}</small></div></div>`).join('');
    const mois = (d.mois || []).map((m) => `<div class="tb-mois"><small>${nomMois(m.mois)}${m.enCours ? ' · en cours' : ''}</small><b class="${cl(m.gain)}">${eu(m.gain)}</b></div>`).join('');
    const J = (d.journal || []).map((x) => `<li class="tb-j-${e(x.type)}"><time>${heure(x.t)}</time><span>${e(x.texte)}</span></li>`).join('');
    const T = (d.trades || []).map((x) => `<tr><td>${jour(x.tFin)}</td><td><b>${e(x.nom)}</b><small>${e(x.motif)}</small></td><td class="${cl(x.eur)}">${eu(x.eur)}</td></tr>`).join('');
    return `<div class="tb">
      ${Date.now() - d.t > 30 * 6e4 ? `<section class="tb-carte tb-alerte"><b>⚠️ Le trader IA est à l’arrêt depuis ${heure(d.t)}</b><p>Aucun PC ne fait tourner Boussole : ouvre-la sur un ordinateur (elle démarre aussi avec Windows).</p></section>` : ''}
      <section class="tb-carte tb-hero">
        <p class="tb-sur">Trader IA · 100 € virtuels depuis le ${jour(d.debut, { day: 'numeric', month: 'long' })}</p>
        <div class="tb-valeur">${n2(d.valeur)} €</div>
        <p class="tb-ligne"><b class="${cl(d.total)}">${eu(d.total)} (${pc(d.totalPct)})</b> depuis le départ · aujourd’hui <b class="${cl(d.jour)}">${eu(d.jour)}</b></p>
        ${courbe(d.courbe, d.depart)}
        <p class="tb-etat">${d.enCours ? 'Analyse en cours…' : `Prochaine décision : ${d.prochain ? heure(d.prochain) : '–'}`}${d.pilote ? ` · piloté par ${e(d.pilote)}` : ''} · mis à jour ${heure(d.t)}</p>
      </section>
      <section class="tb-carte"><h3>Objectifs</h3>${objs || '<p class="tb-vide">Aucun objectif.</p>'}</section>
      <section class="tb-carte tb-chiffres">
        <div><small>Trades terminés</small><b>${S.n || 0}</b></div><div><small>Gagnants</small><b>${S.n ? Math.round(S.gagnants / S.n * 100) + ' %' : '–'}</b></div>
        <div><small>Gain moyen</small><b class="tb-up">${S.n ? eu(S.moyG) : '–'}</b></div><div><small>Perte moyenne</small><b class="tb-down">${S.n ? eu(S.moyP) : '–'}</b></div>
        <div><small>Positions</small><b>${P.length}</b></div><div><small>Coût IA ce mois</small><b>${eu(d.coutMois, 2, false)}</b></div>
      </section>
      ${mois ? `<section class="tb-carte"><h3>Mois par mois</h3><div class="tb-mois-l">${mois}</div></section>` : ''}
      <section class="tb-carte"><h3>En portefeuille</h3>${pos || '<p class="tb-vide">Aucune position : il attend une occasion.</p>'}</section>
      ${d.derniere ? `<section class="tb-carte"><h3>Sa dernière analyse</h3><p class="tb-texte">${e(d.derniere.resume)}</p><small class="tb-gris">${heure(d.derniere.t)} · ${e(d.derniere.motif)}</small></section>` : ''}
      <section class="tb-carte"><h3>Ce qu’il a fait</h3>${J ? `<ul class="tb-journal">${J}</ul>` : '<p class="tb-vide">Rien encore.</p>'}</section>
      ${(d.lecons || []).length ? `<section class="tb-carte"><h3>Ce qu’il a appris</h3><ul class="tb-lecons">${d.lecons.map((l) => `<li>${e(l)}</li>`).join('')}</ul></section>` : ''}
      ${sectionIA(d.ia)}
      ${T ? `<section class="tb-carte"><h3>Trades terminés</h3><table class="tb-table">${T}</table></section>` : ''}
    </div>`;
  };
})();
