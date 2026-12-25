import { useState } from 'preact/hooks';
import { MATERIALS, MOODS, PATTERNS, SLOTS, TYPES, slotOf } from '../core/taxonomy.js';
import { COLORS } from '../core/color.js';
import { CLOTHES_SIZES, SHOE_SIZES } from '../core/size.js';
import { items, remove, say, scanLabel, update } from '../store.js';
import { Dialog, FileButton, Icon, label, Pic, urlOf } from './bits.jsx';

export function Editor({ id, onClose }) {
  const [reading, setReading] = useState(false);
  const i = items.value.find((x) => x.id === id);
  if (!i) return null;
  const set = (patch, sure) => update(id, patch, sure);
  const guess = (k) => !i.sure[k] && <em>AI 추정</em>;
  const scan = async ([f]) => {
    setReading(true);
    try {
      const r = await scanLabel(id, f);
      say(r ? `라벨에서 ${[r.size && '사이즈', r.composition.length && '성분'].filter(Boolean).join('와 ')}${r.composition.length ? '을' : '를'} 채웠어요.` : '라벨 글자를 읽지 못했어요. 라벨만 크게, 밝은 곳에서 찍어 주세요.');
    } catch { say('라벨을 읽지 못했어요. 직접 입력해 주세요.'); }
    setReading(false);
  };
  return (
    <Dialog title={label(i)} onClose={onClose}>
      <div class="edit-top">
        <div class="edit-pic"><Pic item={i} /></div>
        {i.labelPhoto && <a class="edit-label" href={urlOf(i.labelPhoto)} target="_blank" rel="noreferrer"><img src={urlOf(i.labelPhoto)} alt="라벨 사진" /></a>}
      </div>
      <div class="edit-tools">
        <FileButton class="btn soft" onFiles={scan} camera disabled={reading}><Icon name="tag" size={20} />{reading ? '라벨 읽는 중' : '라벨 찍어 채우기'}</FileButton>
        {i.isCut && <button class="btn soft" onClick={() => set({ useCut: !i.useCut })}>{i.useCut ? '원본 사진 보기' : '배경 지우기'}</button>}
      </div>
      <div class="fields">
        <label>종류{guess('type')}
          <select value={i.type} onChange={(e) => set({ type: e.currentTarget.value }, { type: true })}>
            {SLOTS.map((s) => <optgroup label={s.name} key={s.id}>{TYPES.filter((t) => t.slot === s.id).map((t) => <option value={t.id} key={t.id}>{t.name}</option>)}</optgroup>)}
          </select>
        </label>
        <label>사이즈
          <input list="sizes" value={i.size} placeholder="예: 80, 6-12M" maxLength={12} onChange={(e) => set({ size: e.currentTarget.value.trim() }, { size: true })} />
          <datalist id="sizes">{(slotOf(i) === 'shoes' ? SHOE_SIZES : CLOTHES_SIZES).map((s) => <option value={s} key={s} />)}</datalist>
        </label>
        <label>옷감{guess('material')}
          <select value={i.material} onChange={(e) => set({ material: e.currentTarget.value }, { material: true })}>{MATERIALS.map((m) => <option value={m.id} key={m.id}>{m.name}</option>)}</select>
        </label>
        <label>무늬{guess('pattern')}
          <select value={i.pattern} onChange={(e) => set({ pattern: e.currentTarget.value }, { pattern: true })}>{PATTERNS.map((m) => <option value={m.id} key={m.id}>{m.name}</option>)}</select>
        </label>
        <label>대표 색{guess('color')}
          <span class="color-row"><i style={{ background: i.colors[0]?.hex }} />
            <select value={i.colors[0]?.name} onChange={(e) => { const c = COLORS.find((x) => x.name === e.currentTarget.value); set({ colors: [{ hex: c.hex, name: c.name, w: 1 }, ...i.colors.slice(1).filter((x) => x.name !== c.name)] }, { color: true }); }}>
              {COLORS.map((c) => <option key={c.name}>{c.name}</option>)}
            </select></span>
        </label>
        <label>분위기{guess('mood')}
          <select value={i.mood} onChange={(e) => set({ mood: e.currentTarget.value }, { mood: true })}>{MOODS.map((m) => <option value={m.id} key={m.id}>{m.name}</option>)}</select>
        </label>
        <label class="full">성분<input value={i.composition} placeholder="예: 면 95%, 폴리우레탄 5%" maxLength={120} onChange={(e) => set({ composition: e.currentTarget.value.trim() })} /></label>
        <label class="full">메모<input value={i.memo} placeholder="선물 받은 곳, 세탁 방법 등" maxLength={200} onChange={(e) => set({ memo: e.currentTarget.value })} /></label>
      </div>
      <button class="btn danger" onClick={() => { onClose(); remove(id); }}><Icon name="trash" size={20} />옷 지우기</button>
    </Dialog>
  );
}
