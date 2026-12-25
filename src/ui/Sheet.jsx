import { useEffect, useState } from 'preact/hooks';
import { SLOTS, slotOf } from '../core/taxonomy.js';
import { alternatives, scoreOutfit, WEATHER } from '../core/recommend.js';
import { picked, pickedIds, ready, result, saveOutfit, settings, togglePick, weatherId } from '../store.js';
import { Icon, label, Pic } from './bits.jsx';

const slotName = (i) => SLOTS.find((s) => s.id === slotOf(i)).name;

// 옷을 바닥에 펼쳐 놓은 것처럼 자리마다 놓는다. [왼쪽, 위, 너비, 높이] %
function place(list) {
  const s = new Set(list.map(slotOf)), outer = s.has('outer');
  const side = ['head', 'feet', 'shoes', 'acc'].some((x) => s.has(x));
  const mx = outer ? 34 : side ? 8 : 18, mw = outer ? (side ? 40 : 62) : 64;
  const two = s.has('bottom') || (s.has('top') && s.has('onepiece'));
  return {
    outer: [2, 8, 34, 60], onepiece: two ? [mx, 40, mw, 58] : [mx, 6, mw, 88],
    top: two ? [mx, 3, mw, 45] : [mx, 15, mw, 70], bottom: s.has('top') ? [mx, 48, mw, 49] : [mx, 15, mw, 70],
    head: [76, 4, 21, 22], acc: [76, 28, 21, 20], feet: [76, 50, 21, 20], shoes: [75, 73, 23, 22],
  };
}

export function Board({ list, active, onTap, pins = [] }) {
  const pos = place(list);
  return (
    <div class="board">
      {list.map((i) => {
        const [x, y, w, h] = pos[slotOf(i)], style = { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` };
        const pin = pins.includes(i.id) && <span class="pin"><Icon name="check" size={12} /></span>;
        return onTap
          ? <button key={i.id} style={style} class={active === i.id ? 'on' : ''} aria-label={`${label(i)} 바꾸기`} onClick={() => onTap(i)}><Pic item={i} />{pin}</button>
          : <span key={i.id} style={style}><Pic item={i} /></span>;
      })}
    </div>
  );
}

function OutfitCard({ start, n }) {
  const [list, setList] = useState(start);
  const [target, setTarget] = useState(null);
  useEffect(() => { setList(start); setTarget(null); }, [start]);
  const weather = WEATHER.find((w) => w.id === weatherId.value);
  const { reasons } = scoreOutfit(list, weather);
  const cur = list.find((i) => i.id === target);
  const alts = cur ? alternatives({ items: ready.value, outfit: list, target: cur, weatherId: weatherId.value, babySize: settings.value.babySize }) : [];
  const swap = (to) => { setList(list.map((i) => (i.id === cur.id ? to : i))); setTarget(to.id); };
  return (
    <article class="outfit" aria-label={`추천 ${n}`}>
      <Board list={list} active={target} onTap={(i) => setTarget(target === i.id ? null : i.id)} pins={pickedIds.value} />
      {cur ? (
        <div class="swap">
          <div class="swap-head"><b>{label(cur)}</b>
            {!pickedIds.value.includes(cur.id) && <button class="link" onClick={() => togglePick(cur)}>이 옷 고르기</button>}
            {!pickedIds.value.includes(cur.id) && !['top', 'bottom', 'onepiece'].includes(slotOf(cur)) && <button class="link" onClick={() => { setList(list.filter((i) => i !== cur)); setTarget(null); }}>빼기</button>}
          </div>
          {pickedIds.value.includes(cur.id) ? <p>직접 고른 옷이에요. 옷장에서 한 번 더 누르면 풀려요.</p>
            : alts.length ? <div class="strip">{alts.slice(0, 15).map((a) => <button key={a.id} class="thumb" aria-label={`${label(a)}(으)로 바꾸기`} onClick={() => swap(a)}><Pic item={a} /></button>)}</div>
              : <p>바꿀 수 있는 다른 {slotName(cur)}이(가) 없어요.</p>}
        </div>
      ) : (
        <div class="outfit-foot">
          <p>{reasons.join(' · ') || (n === 1 ? '지금 옷장에서 가장 나은 조합' : '색다르게 입어 보는 조합')}</p>
          <button class="round" aria-label="코디 저장" onClick={() => saveOutfit(list)}><Icon name="heart" /></button>
        </div>
      )}
    </article>
  );
}

export function Sheet({ open, setOpen }) {
  const { outfits, missing } = result.value;
  const have = picked.value;
  return (
    <section class={`sheet ${open ? 'open' : ''}`} aria-label="추천 코디">
      <button class="sheet-bar" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span class="strip mini">{have.map((i) => <span class="thumb" key={i.id}><Pic item={i} /></span>)}</span>
        <b>{have.length ? `${have.length}개 골랐어요` : '옷장에서 알아서 추천'}</b>
        <Icon name={open ? 'down' : 'up'} />
      </button>
      {open && (
        <div class="sheet-in">
          <div class="weather" role="group" aria-label="날씨">
            {WEATHER.map((w) => <button key={w.id} aria-pressed={weatherId.value === w.id} onClick={() => { weatherId.value = w.id; }}>{w.name}<small>{w.hint}</small></button>)}
          </div>
          {missing.length > 0 && <p class="note">어울릴 {missing.join(', ')}이(가) 아직 없어요. 사진을 더 넣으면 함께 추천할게요.</p>}
          <div class="outfits">{outfits.map((o, n) => <OutfitCard key={o.items.map((i) => i.id).join()} start={o.items} n={n + 1} />)}</div>
        </div>
      )}
    </section>
  );
}
