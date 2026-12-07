(function () {
  'use strict';
  var data = JSON.parse(document.getElementById('pilot-data').textContent);
  var feedbackData = JSON.parse(document.getElementById('feedback-data').textContent);
  var input = document.getElementById('alt-search');
  var results = document.getElementById('results');
  var count = document.getElementById('result-count');
  var activeType = 'todos';
  var activeAxis = null;
  var heading = document.getElementById('cards-heading');
  var activeLabel = document.getElementById('active-label');
  var modal = document.getElementById('feedback-modal');
  var contactModal = document.getElementById('contact-modal');
  var form = document.getElementById('feedback-form');
  var listEl = document.getElementById('feedback-list');
  var statusEl = document.getElementById('form-status');
  var nativeFetch = window.fetch;
  window.fetch = function (url, options) {
    if (String(url).indexOf('/mapa/cards/edit/') > -1 && options && options.body) {
      var name = window.prompt('Seu nome (obrigatório):');
      if (!name || !name.trim()) return Promise.reject(new Error('Informe seu nome para registrar a alteração.'));
      var payload = JSON.parse(options.body); payload.name = name.trim(); options.body = JSON.stringify(payload);
    }
    return nativeFetch(url, options);
  };
  function norm(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function esc(value) { return String(value || '').replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function cloudRank(value){var text=String(value),hash=2166136261;for(var n=0;n<text.length;n++){hash^=text.charCodeAt(n);hash=Math.imul(hash,16777619);}return hash>>>0;}
  var index = [];
  Object.keys(data.competencias || {}).forEach(function (letter) {
    var axis = data.competencias[letter];
    Object.keys(axis.subdivisions || {}).forEach(function (code) {
      var sub = axis.subdivisions[code];
      index.push({type:'competencia', label:'Competência', axis:letter, group:'Eixo '+letter+' · '+axis.title.replace(/^\w+\.\s*/,''), itemType:'competencia', key:code, title:code+' · '+sub.title,
        text:(sub.bullets || []).slice(0, 2).join(' · '), terms:[letter, axis.title, code, sub.title].concat(sub.bullets || [], sub.teams || []),
        bullets:sub.bullets || [], teams:sub.teams || [], href:'/?competencia='+encodeURIComponent(code)});
    });
  });
  (data.materialsLeft || []).forEach(function (item, i) {
    index.push({type:'materia', label:'Matéria-prima', group:'Matérias-primas', itemType:'material', key:item.nome, title:item.nome,
      text:item.explicacao || '', terms:[item.nome,item.explicacao].concat(item.produtos || []), bullets:item.produtos || [], teams:[], href:'/?materia='+i});
  });
  (data.sectorsRight || []).forEach(function (item, i) {
    index.push({type:'setor', label:'Setor', group:'Setores de aplicação', itemType:'setor', key:item.nome, title:item.nome, text:item.explicacao || '',
      terms:[item.nome,item.explicacao].concat(item.produtos || []), bullets:item.produtos || [], teams:[], href:'/?setor='+i});
  });
  function metaBadge(item) {
    var meta = (data.cardMeta || {})[item.itemType+':'+item.key];
    return meta ? '<span class="result-change '+(meta.is_new?'result-change-new':'result-change-edited')+'">'+(meta.is_new?'Novo':'Editado')+'</span>' : '';
  }
  function credBadges(item) {
    if (item.type !== 'competencia') return '';
    var cred = ((data.credenciamentos || {}).subdivisoes || {})[item.key] || {}, html = '';
    if ((cred.embrapii || []).length) html += '<span class="cred-badge cred-badge-e" title="Credenciada pela Embrapii" aria-label="Credenciada pela Embrapii">Embrapii</span>';
    if ((cred.anp || []).length) html += '<span class="cred-badge cred-badge-a" title="Credenciada pela ANP" aria-label="Credenciada pela ANP">ANP</span>';
    return html ? '<span class="cred-badges cred-badges-inline">'+html+'</span>' : '';
  }
  function mapCard(item, i) {
    var title=item.title.replace(/^\w+ · /,''), subline=item.type==='competencia'?(item.bullets.length+' capacidades'):item.type==='materia'?'Matéria-prima':'Setor de aplicação';
    var description=item.text||item.bullets.slice(0,2).join(' · ')||'Explore este caminho no mapa de competências.';
    var seed=String(item.key).split('').reduce(function(sum,ch){return sum+ch.charCodeAt(0);},0)%5;
    var globalIndex=index.indexOf(item);
    return '<article class="map-card map-card-'+item.type+' cloud-size-'+seed+'"><a class="map-card-link" href="'+item.href+'" title="'+esc(description)+'"><span class="map-card-top"><span class="map-card-kind"><i></i>'+esc(item.label)+'</span><span class="map-card-code">'+esc(item.type==='competencia'?item.key:'↗')+'</span></span>'+credBadges(item)+'<h3>'+esc(title)+'</h3><span class="map-card-bottom"><span>'+esc(subline)+'</span><b aria-hidden="true">↗</b></span></a><div class="map-card-actions"><button type="button" data-feedback-index="'+globalIndex+'">Dar opinião</button><button type="button" data-edit-index="'+globalIndex+'">Editar</button></div></article>';
  }
  function overviewCard(type,title,description,countValue,icon){return '<button class="category-card category-card-'+type+'" type="button" data-open-category="'+type+'"><span class="category-card-icon">'+icon+'</span><span class="category-card-title">'+title+'</span><span class="category-card-copy">'+description+'</span><span class="category-card-meta"><b>'+countValue+'</b> itens <i aria-hidden="true">↗</i></span></button>';}
  function render(query) {
    var q = norm(query).trim();
    var found = index.filter(function (item) { return (activeType === 'todos' || item.type === activeType) && (!activeAxis || q || item.type!=='competencia' || item.axis===activeAxis) && (!q || norm(item.terms.join(' ')).indexOf(q) > -1); });
    var typeNames={todos:'Visão geral',competencia:'Competências',materia:'Matérias-primas',setor:'Setores de aplicação'};
    var categoryCount=index.filter(function(item){return activeType==='todos'||item.type===activeType;}).length;
    activeLabel.textContent=q?'RESULTADOS DA BUSCA':(activeType==='todos'?'COMECE POR AQUI':(activeType==='competencia'?(activeAxis?'EIXO '+activeAxis:'EIXOS DAS COMPETÊNCIAS'):'EXPLORAR · '+typeNames[activeType].toUpperCase()));
    heading.textContent=q?'Resultados para “'+query.trim()+'”':(activeType==='todos'?'Explore o mapa de competências':(activeType==='competencia'?(activeAxis?'Competências do eixo '+activeAxis:'Escolha um eixo') :typeNames[activeType]));
    count.textContent=q?(found.length+' '+(found.length===1?'resultado':'resultados')):(activeType==='todos'?'Escolha uma categoria para começar':(activeType==='competencia'&&!activeAxis?Object.keys(data.competencias||{}).length+' eixos':found.length+' itens'));
    if(activeType==='todos'&&!q){results.innerHTML='<div class="category-grid">'+overviewCard('competencia','Competências','Explore capacidades organizadas por eixo.',index.filter(function(i){return i.type==='competencia';}).length,'⌘')+overviewCard('materia','Matérias-primas','Descubra rotas e aplicações para cada insumo.',index.filter(function(i){return i.type==='materia';}).length,'◌')+overviewCard('setor','Setores de aplicação','Encontre caminhos de P&D conectados a mercados.',index.filter(function(i){return i.type==='setor';}).length,'▦')+'</div><div class="quick-topics"><span>BUSCAS POPULARES</span><button type="button" data-query="biomassa">Biomassa</button><button type="button" data-query="efluentes">Efluentes</button><button type="button" data-query="hidrogênio">Hidrogênio</button></div>';}
    else if(activeType==='competencia'&&!q&&!activeAxis){var axisKeys=Object.keys(data.competencias||{}).sort(function(a,b){return cloudRank(a)-cloudRank(b);});results.innerHTML='<div class="axis-card-grid">'+axisKeys.map(function(letter){var axis=data.competencias[letter],axisTitle=String(axis.title||'').replace(/^\w+\.\s*/,''),axisCount=Object.keys(axis.subdivisions||{}).length,cloudSize=(letter.charCodeAt(0)+axisCount)%5;return '<button type="button" class="axis-card axis-card-'+letter+' axis-cloud-size-'+cloudSize+'" data-axis="'+esc(letter)+'"><span class="axis-card-letter">'+esc(letter)+'</span><span class="axis-card-title">'+esc(axisTitle)+'</span><span class="axis-card-meta"><b>'+axisCount+'</b> competências <i aria-hidden="true">↗</i></span></button>';}).join('')+'</div>';}
    else if(found.length){
      var backButton=activeType==='competencia'&&!q&&activeAxis?'<button type="button" class="axis-back" id="axis-back">← Todos os eixos</button>':'';
      var cloudItems=found.slice().sort(function(a,b){return cloudRank(a.key)-cloudRank(b.key);});
      results.innerHTML=backButton+'<div class="cards-grid-inner">'+cloudItems.map(mapCard).join('')+'</div>';
    } else results.innerHTML='<div class="empty-state">Nada encontrado. Tente outro termo.</div>';
    document.querySelectorAll('[data-total]').forEach(function(el){var type=el.dataset.total;el.textContent=index.filter(function(i){return type==='todos'||i.type===type;}).length;});
    results.querySelectorAll('[data-open-category]').forEach(function(button){button.addEventListener('click',function(){setCategory(button.dataset.openCategory);});});
    results.querySelectorAll('[data-axis]').forEach(function(button){button.addEventListener('click',function(){activeAxis=button.dataset.axis;render(input.value);});});
    var axisBack=document.getElementById('axis-back');if(axisBack)axisBack.addEventListener('click',function(){activeAxis=null;render(input.value);});
    results.querySelectorAll('[data-query]').forEach(function(button){button.addEventListener('click',function(){input.value=button.dataset.query;activeType='todos';setActiveMenu();render(input.value);input.focus();});});
    results.querySelectorAll('[data-feedback-index]').forEach(function(button){button.addEventListener('click',function(){openFeedback(index[Number(button.dataset.feedbackIndex)]);});});
    results.querySelectorAll('[data-edit-index]').forEach(function(button){button.addEventListener('click',function(){openEdit(index[Number(button.dataset.editIndex)]);});});
  }
  function setActiveMenu(){document.querySelectorAll('[data-filter]').forEach(function(button){button.setAttribute('aria-pressed',String(button.dataset.filter===activeType));});}
  function setCategory(type){activeType=type;activeAxis=null;input.value='';setActiveMenu();render('');}
  function openFeedback(item) {
    form.reset(); form.elements.item_type.value=item.itemType; form.elements.item_key.value=item.key; form.elements.item_title.value=item.title;
    document.getElementById('feedback-item').textContent=item.label+' · '+item.title; statusEl.textContent='';
    var entries=feedbackData.filter(function(e){return e.item_type===item.itemType&&e.item_key===item.key;});
    listEl.innerHTML=entries.length?entries.slice(0,8).map(function(e){return '<div class="feedback-entry"><strong>'+esc(e.name)+'</strong><time>'+esc(e.created_at)+'</time>'+(e.add?'<p><b>Acrescentaria:</b> '+esc(e.add)+'</p>':'')+(e.remove?'<p><b>Retiraria:</b> '+esc(e.remove)+'</p>':'')+(e.comments?'<p>'+esc(e.comments)+'</p>':'')+'</div>';}).join(''):'<p class="no-feedback">Ainda não há contribuições para este item.</p>';
    modal.hidden=false; form.elements.name.focus();
  }
  function openContacts(){
    var people=(data.leadResearchers||[]).concat(data.managementContacts||[]);
    people=people.slice().sort(function(a,b){return Number(b.email==='pfurio@firjan.com.br')-Number(a.email==='pfurio@firjan.com.br');});
    document.getElementById('contact-directory').innerHTML=people.map(function(source){
      if(source.situacao&&source.situacao!=='Ativo')return '';
      var key='diretorio/chefias/'+(data.leadResearchers||[]).concat(data.managementContacts||[]).indexOf(source);
      var person=(data.contacts||{})[key]||source;
      var phone=String(person.whatsapp||person.telefone||'').replace(/\D/g,'');
      if(phone.length===10||phone.length===11)phone='55'+phone;
      var role=String(person.cargo||'').split(/\s*·\s*/).filter(Boolean).map(esc).join('<br>');
      return '<article class="contact-person"><h3>'+esc(person.nome)+'</h3><p>'+role+'</p><div class="contact-links">'+(phone?'<a href="https://wa.me/'+phone+'" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>':'<span>WhatsApp não informado</span>')+(person.email?'<a href="mailto:'+esc(person.email)+'">'+esc(person.email)+'</a>':'<span>E-mail não informado</span>')+'</div></article>';
    }).join('');
    contactModal.hidden=false;
  }
  function closeContacts(){contactModal.hidden=true;}
  function saveCard(payload) {
    var password=window.prompt('Palavra de segurança:'); if(password===null)return;
    payload.password=password;
    fetch('/mapa/cards/edit/',{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':form.querySelector('[name=csrfmiddlewaretoken]').value},body:JSON.stringify(payload)})
      .then(function(r){return r.json().then(function(b){if(!r.ok)throw new Error(b.error||'Não foi possível salvar.');return b;});})
      .then(function(){window.location.reload();}).catch(function(err){window.alert(err.message);});
  }
  function openEdit(item) {
    var fields={};
    if(item.type==='competencia'){
      fields.letter=item.key.charAt(0);fields.code=item.key;fields.title=window.prompt('Título',item.title.replace(/^\w+ · /,''));if(fields.title===null)return;
      fields.bullets=window.prompt('Competências, uma por linha',item.bullets.join('\n')).split(/\r?\n/);fields.teams=window.prompt('Equipes, uma por linha',item.teams.join('\n')).split(/\r?\n/);
    }else{fields.nome=item.key;fields.explicacao=window.prompt('Explicação',item.text);if(fields.explicacao===null)return;fields.produtos=window.prompt('Produtos, um por linha',item.bullets.join('\n')).split(/\r?\n/);}
    saveCard({action:'update',item_type:item.itemType,item_key:item.key,fields:fields});
  }
  function addCard(){
    var type=window.prompt('Tipo: competencia, material ou setor','competencia'),fields={};if(!type)return;
    if(type==='competencia'){fields.letter=window.prompt('Eixo','A');fields.code=window.prompt('Código');fields.title=window.prompt('Título');fields.bullets=window.prompt('Competências, uma por linha','').split(/\r?\n/);fields.teams=window.prompt('Equipes, uma por linha','').split(/\r?\n/);}
    else{fields.nome=window.prompt('Nome');fields.explicacao=window.prompt('Explicação');fields.produtos=window.prompt('Produtos, um por linha','').split(/\r?\n/);}
    if(Object.keys(fields).some(function(k){return fields[k]===null;}))return;
    saveCard({action:'add',item_type:type,item_key:'',fields:fields});
  }
  function closeFeedback(){modal.hidden=true;}
  input.addEventListener('input',function(){activeAxis=null;render(input.value);});
  document.querySelectorAll('[data-query]').forEach(function(button){button.addEventListener('click',function(){activeType='todos';activeAxis=null;input.value=button.dataset.query;setActiveMenu();render(input.value);input.focus();});});
  document.querySelectorAll('[data-filter]').forEach(function(button){button.addEventListener('click',function(){setCategory(button.dataset.filter);});});
  document.getElementById('feedback-close').addEventListener('click',closeFeedback);
  document.getElementById('lead-contact-button').addEventListener('click',openContacts);
  document.getElementById('contact-close').addEventListener('click',closeContacts);
  document.getElementById('alt-add-card').addEventListener('click',addCard);
  modal.addEventListener('click',function(e){if(e.target===modal)closeFeedback();});
  contactModal.addEventListener('click',function(e){if(e.target===contactModal)closeContacts();});
  document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==input){e.preventDefault();input.focus();}if(e.key==='Escape'&&!modal.hidden)closeFeedback();if(e.key==='Escape'&&!contactModal.hidden)closeContacts();});
  form.addEventListener('submit',function(e){e.preventDefault();statusEl.textContent='Salvando...';var payload={};new FormData(form).forEach(function(v,k){payload[k]=v;});fetch('/alternativa_ux/feedback/',{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':form.querySelector('[name=csrfmiddlewaretoken]').value},body:JSON.stringify(payload)}).then(function(r){return r.json().then(function(b){if(!r.ok)throw new Error(b.error||'Não foi possível salvar.');return b;});}).then(function(b){feedbackData.unshift({item_type:payload.item_type,item_key:payload.item_key,item_title:payload.item_title,name:payload.name,add:payload.add,remove:payload.remove,comments:payload.comments,created_at:b.created_at});statusEl.textContent='Contribuição salva. Obrigado por ajudar a melhorar o mapa.';openFeedback(index.find(function(i){return i.itemType===payload.item_type&&i.key===payload.item_key;}));}).catch(function(err){statusEl.textContent=err.message;});});
  var params=new URLSearchParams(window.location.search); input.value=params.get('busca')||'';
  var initialType=params.get('tipo'); if(['competencia','materia','setor'].indexOf(initialType)>-1)activeType=initialType;
  setActiveMenu();
  render(input.value);
})();
