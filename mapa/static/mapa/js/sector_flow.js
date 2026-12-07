(function () {
  'use strict';
  var data = JSON.parse(document.getElementById('flow-data').textContent);
  var root = document.getElementById('flow');
  var sectors = data.sectors;
  var competences = data.competences;
  var materials = data.materials;
  var state = {sector: null, compare: null};
  var sectorSearchText = sectors.map(function (sector) {
    var fields = [sector.name];
    sector.codes.forEach(function (code) {
      fields.push(code, competences[code].title, sector.reasons[code]);
    });
    sector.materials.forEach(function (name) {
      fields.push(name, sector.materialReasons[name]);
    });
    return searchText(fields.join(' '));
  });

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char];
    });
  }
  function word(count, singular, plural) { return count + ' ' + (count === 1 ? singular : plural); }
  function searchText(value) { return value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function sectorName(index) { return sectors[index] && sectors[index].name; }
  function shared(a, b) {
    var other = new Set(sectors[b].codes);
    return sectors[a].codes.filter(function (code) { return other.has(code); });
  }
  function sharedMaterials(a, b) {
    var other = new Set(sectors[b].materials);
    return sectors[a].materials.filter(function (name) { return other.has(name); });
  }
  function sectorIndexesFor(code, exclude) {
    return sectors.map(function (sector, index) { return sector.codes.includes(code) && index !== exclude ? index : -1; })
      .filter(function (index) { return index >= 0; });
  }
  function urlFor(code) {
    return root.dataset.competenceUrl.replace('__code__', encodeURIComponent(code)) + location.search;
  }
  function materialUrl(name) { return root.dataset.materialUrl.replace(/0\/$/, materials[name].index + '/') + location.search; }
  function materialCard(name, current, compared) {
    var reason = sectors[current].materialReasons[name];
    var otherReason = compared === null ? '' : sectors[compared].materialReasons[name];
    return '<details class="material-card compact-item"><summary><span>' + escapeHtml(name) + '</span><span class="expand-label">Detalhes</span></summary><div class="compact-detail">' +
      (reason ? '<p><strong>Em ' + escapeHtml(sectorName(current)) + ':</strong> ' + escapeHtml(reason) + '</p>' : '') +
      (otherReason ? '<p><strong>Em ' + escapeHtml(sectorName(compared)) + ':</strong> ' + escapeHtml(otherReason) + '</p>' : '') +
      '<a href="' + materialUrl(name) + '">Ver matéria-prima →</a></div></details>';
  }
  function competenceCard(code, current, compared) {
    var item = competences[code];
    var others = sectorIndexesFor(code, current);
    var reason = sectors[current].reasons[code];
    var otherReason = compared === null ? '' : sectors[compared].reasons[code];
    var badges = (item.embrapii ? ' <span class="cred-badge cred-badge-e" aria-label="Credenciada pela Embrapii">Embrapii</span>' : '') +
      (item.anp ? ' <span class="cred-badge cred-badge-a" aria-label="Credenciada pela ANP">ANP</span>' : '');
    return '<details class="competence-card compact-item"><summary><span>' + escapeHtml(item.title) + badges + '</span><span class="expand-label">Detalhes</span></summary><div class="compact-detail"><span class="code">' + escapeHtml(code) + '</span>' +
      (reason ? '<p><strong>Em ' + escapeHtml(sectorName(current)) + ':</strong> ' + escapeHtml(reason) + '</p>' : '') +
      (otherReason ? '<p><strong>Em ' + escapeHtml(sectorName(compared)) + ':</strong> ' + escapeHtml(otherReason) + '</p>' : '') +
      '<a href="' + urlFor(code) + '">Ver competência →</a>' +
      (compared === null && others.length ? '<div class="also"><span class="muted">Também em:</span>' + others.map(function (index) {
        return '<button type="button" data-compare="' + index + '" aria-label="Comparar com ' + escapeHtml(sectorName(index)) + '">' + escapeHtml(sectorName(index)) + '</button>';
      }).join('') + '</div>' : '') + '</div></details>';
  }
  function setState(sector, compare) {
    state.sector = Number.isInteger(sector) && sector >= 0 && sector < sectors.length ? sector : null;
    state.compare = state.sector !== null && Number.isInteger(compare) && compare >= 0 && compare < sectors.length && compare !== sector ? compare : null;
    var params = new URLSearchParams();
    if (state.sector !== null) params.set('setor', state.sector);
    if (state.compare !== null) params.set('comparar', state.compare);
    history.pushState(null, '', location.pathname + (params.size ? '?' + params : ''));
    render();
    root.scrollIntoView({behavior: 'smooth', block: 'start'});
  }
  function readState() {
    var params = new URLSearchParams(location.search);
    var sector = params.has('setor') ? Number(params.get('setor')) : null;
    var compare = params.has('comparar') ? Number(params.get('comparar')) : null;
    state.sector = Number.isInteger(sector) && sector >= 0 && sector < sectors.length ? sector : null;
    state.compare = state.sector !== null && Number.isInteger(compare) && compare >= 0 && compare < sectors.length && compare !== state.sector ? compare : null;
    render();
  }
  function renderLanding() {
    root.innerHTML = '<section class="panel"><h2><span class="step">1</span> Escolha um setor</h2>' +
      '<p class="intro">Pode ser o mercado em que você atua ou aquele que deseja atender.</p>' +
      '<label class="search"><span>Buscar por setor, competência ou matéria-prima</span><input id="sector-search" type="search" placeholder="Digite uma ou mais palavras" autocomplete="off"></label>' +
      '<p id="search-status" class="muted" role="status"></p><div class="sector-grid">' + sectors.map(function (sector, index) {
        return '<button type="button" class="sector-card" data-sector="' + index + '"><strong>' + escapeHtml(sector.name) + '</strong><small>' + word(sector.materials.length, 'matéria-prima', 'matérias-primas') + ' · ' + word(sector.codes.length, 'competência', 'competências') + '</small></button>';
      }).join('') + '</div></section>';
    var search = document.getElementById('sector-search');
    search.addEventListener('input', function () {
      var term = searchText(search.value);
      var words = term ? term.split(' ') : [];
      var count = 0;
      root.querySelectorAll('[data-sector]').forEach(function (button) {
        var content = sectorSearchText[button.dataset.sector];
        button.hidden = !words.every(function (word) { return content.includes(word); });
        if (!button.hidden) count++;
      });
      document.getElementById('search-status').textContent = term ? (count ? word(count, 'setor encontrado', 'setores encontrados') : 'Nenhum setor encontrado. Tente outro termo.') : '';
    });
  }
  function renderSelected() {
    var current = sectors[state.sector];
    var suggestions = sectors.map(function (sector, index) {
      return {index: index, codes: index === state.sector ? [] : shared(state.sector, index), materials: index === state.sector ? [] : sharedMaterials(state.sector, index)};
    }).filter(function (item) { return item.codes.length || item.materials.length; })
      .sort(function (a, b) { return b.codes.length - a.codes.length || b.materials.length - a.materials.length || sectors[a.index].name.localeCompare(sectors[b.index].name, 'pt-BR'); });
    function suggestionCard(item) {
      return '<button type="button" class="compare-card" data-compare="' + item.index + '"><strong>' + escapeHtml(sectorName(item.index)) + '</strong><small>' + word(item.materials.length, 'matéria-prima', 'matérias-primas') + ' e ' + word(item.codes.length, 'competência', 'competências') + ' em comum</small></button>';
    }
    root.innerHTML = '<button type="button" class="back" data-reset>← Escolher outro setor</button>' +
      '<div class="flow-grid"><section class="panel"><h2><span class="step">2</span> ' + escapeHtml(current.name) + '</h2>' +
      '<p class="intro">Escolha um item para entender como ele se relaciona com o setor.</p>' +
      '<p class="summary"><span class="badge">' + word(current.materials.length, 'matéria-prima', 'matérias-primas') + '</span><span class="badge">' + word(current.codes.length, 'competência', 'competências') + '</span></p>' +
      '<div class="catalog-grid"><section><h3 class="group-title">Matérias-primas</h3><p class="muted">Insumos usados no setor.</p>' +
      '<div class="stack">' + (current.materials.length ? current.materials.map(function (name) { return materialCard(name, state.sector, null); }).join('') : '<div class="empty">Nenhuma matéria-prima cadastrada.</div>') + '</div></section>' +
      '<section><h3 class="group-title">Competências técnicas</h3><p class="muted">O que as equipes sabem fazer.</p>' +
      '<div class="stack">' + (current.codes.length ? current.codes.map(function (code) { return competenceCard(code, state.sector, null); }).join('') : '<div class="empty">Nenhuma competência cadastrada.</div>') + '</div></section></div></section>' +
      '<aside class="panel"><h2 class="side-title"><span class="step">3</span> Onde mais elas se aplicam?</h2>' +
      '<p class="muted">Compare com outro setor para ver insumos e competências em comum.</p>' +
      (suggestions.length ? suggestions.slice(0, 4).map(suggestionCard).join('') +
        (suggestions.length > 4 ? '<details class="more-compare"><summary>Ver mais ' + word(suggestions.length - 4, 'setor', 'setores') + '</summary>' + suggestions.slice(4).map(suggestionCard).join('') + '</details>' : '') : '<div class="empty">Não há conexões compartilhadas cadastradas para este setor.</div>') + '</aside></div>';
  }
  function renderComparison() {
    var a = sectors[state.sector], b = sectors[state.compare];
    var common = shared(state.sector, state.compare);
    var commonSet = new Set(common);
    var commonMaterials = sharedMaterials(state.sector, state.compare);
    var commonMaterialSet = new Set(commonMaterials);
    var uniqueA = a.codes.filter(function (code) { return !commonSet.has(code); });
    var uniqueB = b.codes.filter(function (code) { return !commonSet.has(code); });
    var uniqueMaterialsA = a.materials.filter(function (name) { return !commonMaterialSet.has(name); });
    var uniqueMaterialsB = b.materials.filter(function (name) { return !commonMaterialSet.has(name); });
    function uniqueList(codes, names, label) {
      return '<details><summary>Outras conexões de ' + escapeHtml(label) + '</summary>' +
        '<h4>Matérias-primas</h4>' + (names.length ? '<ul>' + names.map(function (name) { return '<li><a href="' + materialUrl(name) + '">' + escapeHtml(name) + '</a></li>'; }).join('') + '</ul>' : '<p class="muted">Nenhuma exclusiva.</p>') +
        '<h4>Competências</h4>' + (codes.length ? '<ul>' + codes.map(function (code) { return '<li><a href="' + urlFor(code) + '">' + escapeHtml(competences[code].title) + '</a></li>'; }).join('') + '</ul>' : '<p class="muted">Nenhuma exclusiva.</p>') + '</details>';
    }
    root.innerHTML = '<button type="button" class="back" data-back>← Voltar para ' + escapeHtml(a.name) + '</button>' +
      '<div class="flow-grid comparison"><section class="panel"><span class="eyebrow">Comparação entre setores</span><h2>' + escapeHtml(a.name) + ' + ' + escapeHtml(b.name) + '</h2>' +
      '<p class="intro">Abra um item para entender como ele conecta os dois setores.</p>' +
      '<p class="summary"><span class="badge">' + word(commonMaterials.length, 'matéria-prima compartilhada', 'matérias-primas compartilhadas') + '</span><span class="badge">' + word(common.length, 'competência compartilhada', 'competências compartilhadas') + '</span></p>' +
      '<div class="catalog-grid"><section><h3 class="group-title">Matérias-primas em comum</h3>' +
      (commonMaterials.length ? '<div class="stack">' + commonMaterials.map(function (name) { return materialCard(name, state.sector, state.compare); }).join('') + '</div>' : '<div class="empty">Nenhuma cadastrada.</div>') + '</section>' +
      '<section><h3 class="group-title">Competências em comum</h3>' +
      (common.length ? '<div class="stack">' + common.map(function (code) { return competenceCard(code, state.sector, state.compare); }).join('') + '</div>' : '<div class="empty">Nenhuma cadastrada.</div>') + '</section></div>' +
      '</section><aside class="panel comparison-sidebar" aria-label="Outras conex?es dos setores"><div class="unique-grid">' + uniqueList(uniqueA, uniqueMaterialsA, a.name) + uniqueList(uniqueB, uniqueMaterialsB, b.name) + '</div></aside></div>';
  }
  function render() {
    if (state.sector === null) renderLanding();
    else if (state.compare === null) renderSelected();
    else renderComparison();
  }
  root.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-sector')) setState(Number(button.dataset.sector), null);
    else if (button.hasAttribute('data-compare')) setState(state.sector, Number(button.dataset.compare));
    else if (button.hasAttribute('data-back')) setState(state.sector, null);
    else if (button.hasAttribute('data-reset')) setState(null, null);
  });
  window.addEventListener('popstate', readState);
  readState();
}());
