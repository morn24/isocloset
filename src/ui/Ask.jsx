import { useState } from 'preact/hooks';
import { MATERIALS, TYPES, nameIn, slotOf } from '../core/taxonomy.js';
import { CLOTHES_SIZES, SHOE_SIZES } from '../core/size.js';
import { questions, ready, say, scanLabel, settings, update, updateSizeForBatch } from '../store.js';
import { FileButton, Icon, label, Pic } from './bits.jsx';

const TITLE = { type: '이 옷은 무엇인가요?', size: '사이즈가 몇인가요?', material: '옷감은 무엇에 가까운가요?' };

// AI가 자신 없는 것만 한 번에 하나씩 물어본다.
export function Ask({ onEdit }) {
  const [together, setTogether] = useState(true);
  const [reading, setReading] = useState(false);
  const q = questions.value[0];
  if (!q) return null;
  const { item, field } = q;
  const shoes = slotOf(item) === 'shoes';
  const peers = field === 'size' && !shoes ? questions.value.filter((x) => x.field === 'size' && x.item.batch === item.batch && slotOf(x.item) !== 'shoes').length : 0;

  const sizes = () => {
    if (shoes) return SHOE_SIZES;
    const used = ready.value.map((i) => i.size).filter((s) => CLOTHES_SIZES.includes(s));
    const mid = CLOTHES_SIZES.indexOf(settings.value.babySize || used[0] || '80');
    const from = Math.max(0, Math.min(mid - 2, CLOTHES_SIZES.length - 6));
    return CLOTHES_SIZES.slice(from, from + 6);
  };
  const setSize = async (s) => {
    if (peers > 1 && together) say(`${await updateSizeForBatch(item.id, s)}벌에 ${s} 사이즈를 넣었어요.`);
    else update(item.id, { size: s }, { size: true });
  };
  const scan = async ([f]) => {
    setReading(true);
    try { if (!(await scanLabel(item.id, f))) say('라벨 글자를 읽지 못했어요. 라벨만 크게, 밝은 곳에서 찍어 주세요.'); } catch { say('라벨을 읽지 못했어요. 직접 골라 주세요.'); }
    setReading(false);
  };

  return (
    <section class="ask" aria-live="polite">
      <button class="ask-pic" aria-label="옷 정보 열기" onClick={() => onEdit(item.id)}><Pic item={item} /></button>
      <div class="ask-body">
        <h2>{TITLE[field]}<small>{questions.value.length}개 남음</small></h2>
        {field !== 'type' && <p>{label(item)}</p>}
        <div class="chips row">
          {field === 'type' && item.ai.typeAlts.map((t) => <button class="chip" key={t} onClick={() => update(item.id, { type: t }, { type: true })}>{nameIn(TYPES, t)}</button>)}
          {field === 'type' && <button class="chip quiet" onClick={() => onEdit(item.id)}>다른 종류</button>}
          {field === 'size' && sizes().map((s) => <button class="chip" key={s} onClick={() => setSize(s)}>{s}</button>)}
          {field === 'size' && <button class="chip quiet" onClick={() => onEdit(item.id)}>직접 입력</button>}
          {field === 'material' && item.ai.materialAlts.map((m) => <button class="chip" key={m} onClick={() => update(item.id, { material: m }, { material: true })}>{nameIn(MATERIALS, m)}</button>)}
        </div>
        {peers > 1 && <label class="check"><input type="checkbox" checked={together} onChange={(e) => setTogether(e.currentTarget.checked)} />함께 올린 {peers}벌 모두 같은 사이즈</label>}
        <div class="ask-foot">
          {field !== 'type' && <FileButton class="link" onFiles={scan} camera disabled={reading}><Icon name="tag" size={18} />{reading ? '라벨 읽는 중' : '라벨 찍기'}</FileButton>}
          <button class="link" onClick={() => update(item.id, {}, { [field]: true })}>{field === 'type' ? `${nameIn(TYPES, item.type)} 맞아요` : '건너뛰기'}</button>
        </div>
      </div>
    </section>
  );
}
