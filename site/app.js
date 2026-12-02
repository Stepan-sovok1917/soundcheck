'use strict';

const $ = (selector) => document.querySelector(selector);
const stage = $('#stage');
const storageKey = 'soundcheck-v1';
const maxChannels = 16;
const places = ['Дальняя слева','Дальняя по центру','Дальняя справа','Средняя слева','Середина','Средняя справа','Ближняя слева','Ближняя по центру','Ближняя справа'];
const presets = {
  vocal: ['Вокальный микрофон','Микрофон'],
  di: ['Линия через DI','DI'],
  instrument: ['Микрофон инструмента','Микрофон'],
  other: ['Своё подключение','Другое'],
};
const example = {
  band: 'Трио', selected: 'bass', nextId: 1,
  players: [
    {id:'drums', name:'Даня', instrument:'Ударные', cell:1, signals:[{ch:1, label:'Бочка', kind:'instrument'},{ch:2, label:'Малый барабан', kind:'instrument'}]},
    {id:'guitar', name:'Аня', instrument:'Вокал / гитара', cell:7, signals:[{ch:3, label:'Основной вокал', kind:'vocal'},{ch:4, label:'Акустическая гитара', kind:'di'}]},
    {id:'bass', name:'Миша', instrument:'Бас', cell:5, signals:[{ch:5, label:'Бас через DI', kind:'di'}]},
  ],
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && typeof saved.band === 'string' && Array.isArray(saved.players)) return saved;
  } catch { /* Start with the example if saved data is inaccessible. */ }
  return structuredClone(example);
}
const state = load();
const selected = () => state.players.find((p) => p.id === state.selected);
const at = (cell) => state.players.find((p) => p.cell === cell);
const playerName = (p) => p.name.trim() || 'Без имени';
const role = (p) => p.instrument.trim() || 'Без инструмента';
const channelId = (ch) => String(ch).padStart(2, '0');
const rows = () => state.players.flatMap((p) => p.signals.map((s) => ({...s, player:p}))).sort((a,b) => a.ch-b.ch);
const signalName = (s) => s.label.trim() || presets[s.kind][0];
let gesture;
let pendingRemoval;

function save() {
  const status = $('#storage');
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    status.classList.remove('error');
    status.lastElementChild.textContent = 'Сохранено в браузере';
  } catch {
    status.classList.add('error');
    status.lastElementChild.textContent = 'Браузер не сохраняет изменения. Сохраните PDF до закрытия страницы.';
  }
}
function el(tag, className='', text='') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  return node;
}
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  const use = document.createElementNS(ns,'use');
  use.setAttribute('href',`#i-${name}`);
  svg.setAttribute('aria-hidden','true');
  svg.append(use);
  return svg;
}
function roleIcon(p) {
  if (/удар|барабан/i.test(p.instrument)) return 'drum';
  if (/вокал/i.test(p.instrument)) return 'mic';
  if (/бас|гитар/i.test(p.instrument)) return 'strings';
  return 'person';
}
function notice(message) { $('#notification').textContent = message; }
function markerFor(id) { return [...stage.querySelectorAll('.marker')].find((marker) => marker.dataset.player === id); }
function numList(p) {
  return [...p.signals].sort((a,b) => a.ch-b.ch).map((s) => channelId(s.ch));
}
function screenStage() {
  stage.replaceChildren(...places.map((place,cell) => {
    const slot = el('div','cell');
    slot.dataset.cell = cell;
    const p = at(cell);
    if (!p) {
      const button = el('button','slot');
      button.type = 'button';
      button.disabled = !selected();
      button.setAttribute('aria-label',`Переместить сюда: ${place.toLowerCase()}`);
      button.append(icon('plus'));
      button.onclick = () => { if (selected()) move(selected(),cell,true); };
      slot.append(button);
      return slot;
    }
    const marker = el('button','marker');
    marker.type = 'button';
    marker.dataset.player = p.id;
    marker.setAttribute('aria-pressed',String(p.id===state.selected));
    marker.setAttribute('aria-label',`${playerName(p)}, ${role(p)}. ${place}. Для перемещения используйте стрелки.`);
    marker.title = `${playerName(p)} · ${role(p)}`;
    const nums = numList(p);
    marker.append(icon(roleIcon(p)), el('strong','',playerName(p)), el('span','role',role(p)), el('span','nums',nums.length ? `Кан. ${nums.join(' · ')}` : 'Без каналов'));
    if (p.id === state.selected) {
      const grip = icon('grip');
      grip.classList.add('grip');
      marker.prepend(grip);
    }
    marker.onclick = () => { if (!gesture && state.selected !== p.id) selectPlayer(p,true); };
    marker.onkeydown = (event) => {
      const deltas = {ArrowUp:-3, ArrowDown:3, ArrowLeft:-1, ArrowRight:1};
      const delta = deltas[event.key];
      if (delta === undefined) return;
      event.preventDefault();
      const dest = p.cell + delta;
      if (dest < 0 || dest >= places.length || (Math.abs(delta) === 1 && Math.floor(dest/3) !== Math.floor(p.cell/3))) return;
      move(p,dest,true);
    };
    slot.append(marker);
    return slot;
  }));
}
function printStage() {
  $('#sheet-stage').replaceChildren(...places.map((_,cell) => {
    const slot = el('div','paper-cell');
    const p = at(cell);
    if (p) {
      const box = el('div','paper-person');
      const nums = numList(p);
      box.append(el('strong','',playerName(p)), el('span','',role(p)), el('span','paper-nums',nums.length ? `Каналы: ${nums.join(', ')}` : 'Без подключений'));
      slot.append(box);
    }
    return slot;
  }));
}
function tableRow(signal, print) {
  const {player,kind,ch} = signal;
  const tr = el('tr',!print && player.id===state.selected ? 'selected' : '');
  tr.dataset.channel = ch;
  const source = el('td','',signalName(signal));
  if (!print) source.append(el('span','person',playerName(player)));
  tr.append(el('td','num',channelId(ch)),source);
  if (print) tr.append(el('td','',playerName(player)));
  tr.append(el('td','',presets[kind][1]));
  return tr;
}
function emptyRow(cols) {
  const tr = el('tr');
  const td = el('td','empty','Нет подключений');
  td.colSpan = cols;
  tr.append(td);
  return tr;
}
function updateOutput() {
  const signals = rows();
  $('#channels tbody').replaceChildren(...(signals.length ? signals.map((s) => tableRow(s,false)) : [emptyRow(3)]));
  $('#sheet-table tbody').replaceChildren(...(signals.length ? signals.map((s) => tableRow(s,true)) : [emptyRow(4)]));
  $('#channel-count').textContent = signals.length;
  $('#sheet-total').textContent = `Всего: ${signals.length}`;
  const needsCompact = signals.length > 10 || state.band.length > 28 || signals.some((s) => signalName(s).length > 27 || playerName(s.player).length > 17);
  $('.sheet').classList.toggle('compact',needsCompact);
  $('#sheet-band').textContent = state.band.trim() || 'Группа без названия';
  $('#add-player').disabled = state.players.length >= places.length;
  $('#stage-hint').textContent = state.players.length === places.length ? 'Все места заняты. Перетащите музыканта на другого, чтобы поменять их местами.' : 'Перетащите музыканта или выберите его и нажмите на нужное место.';
  printStage();
}
function signalEditor(signal,p) {
  const li = el('li');
  const input = el('input');
  input.value = signal.label;
  input.maxLength = 34;
  input.placeholder = presets[signal.kind][0];
  input.setAttribute('aria-label',`Источник канала ${channelId(signal.ch)}`);
  input.oninput = () => { signal.label = input.value; updateOutput(); save(); };
  const remove = el('button','icon-button');
  remove.type = 'button';
  remove.setAttribute('aria-label',`Удалить подключение ${channelId(signal.ch)}`);
  remove.append(icon('close'));
  remove.onclick = () => {
    p.signals = p.signals.filter((s) => s !== signal);
    render();
    $('#add-signal').focus();
    notice(`Подключение ${channelId(signal.ch)} удалено.`);
  };
  li.append(el('span','num',channelId(signal.ch)),input,remove);
  return li;
}
function inspector() {
  const p = selected();
  $('#no-player').hidden = !!p;
  $('#person-fields').hidden = !p;
  $('#delete-player').hidden = !p;
  if (!p) return;
  $('#person-name').value = p.name;
  $('#instrument').value = p.instrument;
  const limit = rows().length >= maxChannels;
  $('#capacity').hidden = !limit;
  $('#signal-type').disabled = limit;
  $('#add-signal').disabled = limit;
  $('#signal-count').textContent = p.signals.length;
  $('#signals').replaceChildren(...(p.signals.length ? [...p.signals].sort((a,b) => a.ch-b.ch).map((s) => signalEditor(s,p)) : [el('li','empty','Пока нет подключений')]));
}
function render() { screenStage(); inspector(); updateOutput(); save(); }
function selectPlayer(p, focus) {
  state.selected = p.id;
  render();
  if (focus) markerFor(p.id)?.focus({preventScroll:true});
}
function move(p, cell, focus) {
  const displaced = at(cell);
  if (displaced && displaced !== p) displaced.cell = p.cell;
  p.cell = cell;
  selectPlayer(p,focus);
  notice(`${playerName(p)}: ${places[cell].toLowerCase()}.`);
}
function cellAt(event) {
  const slot = document.elementFromPoint(event.clientX,event.clientY)?.closest('#stage .cell');
  return slot || null;
}
stage.addEventListener('pointerdown',(event) => {
  const marker = event.target.closest('.marker');
  if (!marker || !event.isPrimary || event.button!==0 || gesture) return;
  gesture = {id:event.pointerId, marker, x:event.clientX, y:event.clientY, dragged:false, target:null};
  marker.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointermove',(event) => {
  if (gesture?.id!==event.pointerId) return;
  if (!gesture.dragged && Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<7) return;
  gesture.dragged = true;
  gesture.marker.classList.add('is-dragging');
  gesture.target?.classList.remove('is-target');
  gesture.target = cellAt(event);
  gesture.target?.classList.add('is-target');
});
function endGesture(event) {
  if (gesture?.id!==event.pointerId) return;
  const {marker, dragged, target} = gesture;
  gesture = undefined;
  marker.classList.remove('is-dragging');
  target?.classList.remove('is-target');
  if (!dragged || event.type!=='pointerup') return;
  const dest = cellAt(event);
  const p = state.players.find((entry) => entry.id === marker.dataset.player);
  if (p && dest) move(p, Number(dest.dataset.cell), event.pointerType==='mouse');
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(event,endGesture);

$('#band').value = state.band;
$('#band').oninput = (event) => { state.band = event.target.value; updateOutput(); save(); };
for (const [selector,key] of [['#person-name','name'],['#instrument','instrument']]) {
  $(selector).oninput = (event) => {
    const p = selected();
    if (!p) return;
    p[key] = event.target.value;
    screenStage(); updateOutput(); save();
  };
}
$('#add-player').onclick = () => {
  const cell = [6,8,4,3,5,0,2,7,1].find((position) => !at(position));
  if (cell === undefined) return;
  const p = {id:`player-${state.nextId++}`, name:'', instrument:'', cell, signals:[]};
  state.players.push(p);
  selectPlayer(p,false);
  $('#person-name').focus();
};
$('#delete-player').onclick = () => {
  pendingRemoval = selected()?.id;
  if (!pendingRemoval) return;
  $('#delete-detail').textContent = `${playerName(selected())} и все подключения будут удалены из этой схемы.`;
  $('#delete-dialog').showModal();
};
$('#confirm-delete').onclick = () => {
  state.players = state.players.filter((p) => p.id !== pendingRemoval);
  state.selected = state.players[0]?.id ?? null;
  render();
  notice('Музыкант и его подключения удалены.');
};
$('#delete-dialog').addEventListener('close', () => {
  if ($('#delete-dialog').returnValue === 'delete') (markerFor(state.selected) || $('#add-player')).focus({preventScroll:true});
  $('#delete-dialog').returnValue = '';
});
$('#add-signal').onclick = () => {
  const p = selected();
  if (!p) return;
  const inUse = new Set(rows().map((s) => s.ch));
  if (inUse.size >= maxChannels) return;
  let ch = 1;
  while (inUse.has(ch)) ch++;
  const kind = $('#signal-type').value;
  p.signals.push({ch,kind,label:presets[kind][0]});
  render();
  if ($('#add-signal').disabled) $('#signals input:last-of-type')?.focus();
  notice(`Добавлен канал ${channelId(ch)}.`);
};
$('#print').onclick = () => window.print();
render();
