// A mesma tela atende o site e os atalhos já instalados.
const QuintalOvos = (() => {
  const destino = 'Destino do ovo';
  const marca = 'Marca da chocadeira';
  const maquina = 'Colocado na chocadeira';
  const natural = 'Deixado no ninho para choco natural';
  const opcoes = [
    [maquina, 'Chocadeira', 'M3 5h18v14H3z M3 9h18 M6 7h1 M10 7h1 M9 15c0-2 1.6-4 3-4s3 2 3 4a3 3 0 0 1-6 0Z'],
    [natural, 'Choco natural', 'M2 12q10 4 20 0c-2 11-18 11-20 0Z M6 13c-1-4 1-8 3-8s3 2 3 5 M12 14c0-4 2-7 4-7s3 3 2 6 M4 17h16'],
    ['Retirado do ninho', 'Retirado do ninho', 'M3 10h18l-2 10H5z M7 10l4-7 M17 10l-4-7 M9 14v3 M15 14v3'],
    ['Quebrado', 'Quebrado', 'M5 11c1-4 4-9 7-9s6 5 7 9l-4-2-3 3-3-3z M5 15l4-2 3 3 3-3 4 2a7 7 0 0 1-14 0Z']
  ];
  const campos = [destino, marca, 'Quantidade#', 'Data', 'Espécie', 'Raça', 'Origem'];
  const especies = ['Galinha', 'Faisão', 'Codorna', 'Pato', 'Pato-mudo', 'Ganso', 'Pavão', 'Peru', 'Angola', 'Outra'];
  const normalizar = v => v === 'Deixado no ninho' ? natural : v === 'Chocadeira' ? maquina : v;
  const quantidade = d => Number(d.Quantidade || 1);
  const dataLocal = data => new Date(data).toLocaleDateString('sv-SE');
  const lista = valores => [...new Set(valores.filter(Boolean))].sort((a,b) => a.localeCompare(b, 'pt-BR'));
  const sugestoes = valores => lista(valores).map(v => '<option value="' + esc(v) + '"></option>').join('');

  function campoMarca(registros, valor) {
    const marcas = registros.filter(x => ['Incubação','Ovos'].includes(x.modulo))
      .map(x => String(x.dados[marca] || '').trim());
    return `<label class="qv-marca">${marca}
      <input name="${marca}" list="qv-marcas" placeholder="Digite a marca" value="${esc(valor)}">
      <datalist id="qv-marcas">${sugestoes(marcas)}</datalist>
    </label>`;
  }

  function alternarMarca(form, ativo) {
    const input = form.elements.namedItem(marca);
    input.disabled = !ativo;
    input.closest('label').hidden = !ativo;
  }

  function prepararLote(form, registros, dados) {
    const metodo = form.elements.namedItem('Método');
    metodo.closest('label').insertAdjacentHTML('afterend', campoMarca(registros, dados?.[marca]));
    const mostrar = () => alternarMarca(form, metodo.value === 'Chocadeira');
    metodo.addEventListener('change', mostrar);
    mostrar();
  }

  function salvarMarca(dados, form) {
    const campo = form.elements.namedItem(marca);
    if (campo.disabled || !campo.value.trim()) delete dados[marca];
    else dados[marca] = campo.value.trim();
  }

  function ficha({id, dados: d}) {
    const status = normalizar(d[destino]);
    const nome = opcoes.find(([valor]) => valor === status)?.[1] || status;
    const titulo = [d.Espécie, d.Raça].filter(Boolean).join(' · ') || 'Ovos';
    const data = d.Data ? d.Data.split('-').reverse().join('/') : '';
    const resumo = [nome, status === maquina && d[marca], data].filter(Boolean).join(' · ');
    const detalhes = [d.Origem, d.Observações].filter(Boolean);
    const n = quantidade(d);
    return `<article class="qv-ficha">
      <div class="qv-linha"><b>${esc(titulo)}</b><b>${n} ${n === 1 ? 'ovo' : 'ovos'}</b></div>
      <div>${esc(resumo)}</div>
      ${detalhes.map(v => '<div>' + esc(v) + '</div>').join('')}
      <button type="button" data-edit="${esc(id)}">Editar</button>
      <button type="button" data-del="${esc(id)}">Excluir</button>
    </article>`;
  }

  function renderizar(c, registros, registro) {
    const ovos = registros.filter(x => x.modulo === 'Ovos').reverse();
    const d = registro?.dados || {};
    const antigo = registros.find(x => x.modulo === 'Incubação' && d.Lote && x.dados.Código === d.Lote)?.dados;
    const selecionado = normalizar(d[destino]) || (antigo?.Método === 'Chocadeira' ||
      (!registro && location.hash === '#chocadeira') ? maquina : '');
    const especie = d.Espécie || 'Galinha';
    const data = d.Data || dataLocal(registro?.criado || Date.now());
    const destinos = [...opcoes];
    if (selecionado && !destinos.some(([v]) => v === selecionado)) destinos.push([selecionado, selecionado, '']);
    const total = ovos.reduce((s,x) => s + quantidade(x.dados), 0);
    const especiesAtuais = especies.includes(especie) ? especies : [...especies, especie];
    c.innerHTML = `<div class="qv-ovos">
      <div class="qv-linha"><h2>Ovos</h2><span>${total} ${total === 1 ? 'ovo registrado' : 'ovos registrados'}</span></div>
      <section><form id="entry">
        ${registro ? '<h3>Editar registro</h3>' : ''}
        <fieldset><legend>Destino do ovo</legend><div class="qv-opcoes">
        ${destinos.map(([valor,nome,icone]) => `<label>
          <input type="radio" name="${destino}" value="${esc(valor)}" ${valor === selecionado ? 'checked' : ''} required>
          <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icone}"/></svg>${esc(nome)}</span>
        </label>`).join('')}
        </div></fieldset>
        <div class="qv-campos">
          ${campoMarca(registros, d[marca] ?? antigo?.[marca])}
          <label>Quantidade de ovos<input name="Quantidade" type="number" min="1" step="1" inputmode="numeric" required placeholder="Ex. 12" value="${registro ? quantidade(d) : ''}"></label>
          <label>Data<input type="date" name="Data" required value="${esc(data)}"></label>
          <label>Espécie<select name="Espécie" required>${especiesAtuais.map(s => `<option ${especie === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
          <label>Raça<input name="Raça" list="qv-racas" placeholder="Opcional" value="${esc(d.Raça)}"><datalist id="qv-racas"></datalist></label>
          <label>Origem<input name="Origem" placeholder="Criatório ou fornecedor" value="${esc(d.Origem)}"></label>
          <label class="qv-notas">Observações<input name="Observações" placeholder="Opcional" value="${esc(d.Observações)}"></label>
        </div>
        <button type="submit">${registro ? 'Salvar alterações' : 'Salvar registro'}</button>
        ${registro ? '<button type="button" class="qv-cancelar">Cancelar</button>' : ''}
      </form></section>
      <div class="qv-contagem">${opcoes.map(([valor,nome]) => {
        const soma = ovos.filter(x => normalizar(x.dados[destino]) === valor).reduce((s,x) => s + quantidade(x.dados),0);
        return `<div><b>${soma}</b>${nome}</div>`;
      }).join('')}</div>
      ${ovos.length ? '<h3>Registros de ovos</h3>' : ''}
      <div class="qv-historico">${ovos.map(ficha).join('')}</div>
    </div>`;
    const form = c.querySelector('#entry');
    const destinoAtual = () => alternarMarca(form, form.elements.namedItem(destino).value === maquina);
    form.querySelector('fieldset').addEventListener('change', destinoAtual);
    destinoAtual();
    const atualizarRacas = () => {
      const s = form.elements.namedItem('Espécie').value;
      form.querySelector('#qv-racas').innerHTML = sugestoes(registros
        .filter(x => ['Aves','Ovos'].includes(x.modulo) && x.dados.Espécie === s)
        .map(x => String(x.dados.Raça || '').trim()));
    };
    form.elements.namedItem('Espécie').addEventListener('change', atualizarRacas);
    atualizarRacas();
    const cancelar = c.querySelector('.qv-cancelar');
    if (cancelar) cancelar.onclick = () => { editing = null; render(); };
    if (ovos.length) {
      const busca = document.createElement('input');
      busca.type = 'search';
      busca.placeholder = 'Buscar por marca, raça ou origem';
      busca.setAttribute('aria-label', 'Buscar registros de ovos');
      c.querySelector('.qv-historico').before(busca);
      busca.oninput = () => c.querySelectorAll('article').forEach(a => {
        a.hidden = !a.textContent.toLowerCase().includes(busca.value.toLowerCase().trim());
      });
    }
  }
  return { campos, destinos: opcoes.map(([v]) => v), prepararLote, salvarMarca, renderizar };
})();

