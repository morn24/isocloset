import { useEffect, useState } from 'preact/hooks';
import { SLOTS, slotOf, typeOf } from '../core/taxonomy.js';
import { isOutgrown } from '../core/recommend.js';
import { CLOTHES_SIZES } from '../core/size.js';
import {
  addPhotos, exportFile, importFile, items, loaded, modelProgress, outfits, pending, picked, pickedIds, ready,
  remove, removeOutfit, retry, say, settings, togglePick,
} from '../store.js';
import { Dialog, FileButton, Icon, label, Pic, Toast } from './bits.jsx';
import { Ask } from './Ask.jsx';
import { Editor } from './Editor.jsx';
import { Board, Sheet } from './Sheet.jsx';

export function App() {
  const [tab, setTab] = useState('all');
  const [edit, setEdit] = useState(null);
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState(false); // 추천 창이 보이는지
  const [open, setOpen] = useState(true); // 펼쳤는지
  const has = picked.value.length > 0;
  useEffect(() => { if (has) { setSheet(true); setOpen(true); } else setSheet(false); }, [has]);
  // 추천 창이 화면 아래를 가리므로 방금 고른 옷을 위쪽으로 올려 보여 준다.
  const showing = sheet && open;
  useEffect(() => { if (showing) document.querySelector('.card.on')?.scrollIntoView({ block: 'start' }); }, [showing]);

  if (!loaded.value) return null;
  const list = items.value;
  const count = (s) => ready.value.filter((i) => slotOf(i) === s).length;
  const shown = tab === 'all' ? list : list.filter((i) => i.status === 'ready' && slotOf(i) === tab);

  return (
    <div class={`app ${sheet ? (open ? 'with-sheet' : 'with-bar') : ''}`}>
      <header class="top">
        <h1>아기 옷장</h1>
        <button class="round" aria-label="설정" onClick={() => setMenu(true)}><Icon name="gear" /></button>
      </header>

      {!list.length ? <Empty /> : (
        <>
          <Progress />
          {!showing && <Ask onEdit={setEdit} />}
          <nav class="chips" aria-label="옷 종류">
            <button class="chip" aria-pressed={tab === 'all'} onClick={() => setTab('all')}>전체 <i>{list.length}</i></button>
            {SLOTS.filter((s) => count(s.id)).map((s) => <button class="chip" key={s.id} aria-pressed={tab === s.id} onClick={() => setTab(s.id)}>{s.name} <i>{count(s.id)}</i></button>)}
            {outfits.value.length > 0 && <button class="chip" aria-pressed={tab === 'saved'} onClick={() => setTab('saved')}><Icon name="heart" size={15} />저장한 코디 <i>{outfits.value.length}</i></button>}
          </nav>
          {tab === 'saved' ? <Saved /> : <ul class="grid">{shown.map((i) => <Card key={i.id} item={i} onEdit={() => setEdit(i.id)} />)}</ul>}
        </>
      )}

      {list.length > 0 && (
        <footer class="bottom">
          {sheet && <Sheet open={open} setOpen={(v) => { setOpen(v); if (!v && !has) setSheet(false); }} />}
          {!(sheet && open) && (
            <div class="actions">
              <FileButton class="btn icon-only" camera onFiles={addPhotos}><Icon name="camera" /><span class="sr">옷 사진 찍기</span></FileButton>
              <FileButton class="btn" multiple onFiles={addPhotos}><Icon name="photos" />사진 넣기</FileButton>
              {!sheet && <button class="btn main" disabled={!ready.value.length} onClick={() => { setSheet(true); setOpen(true); }}>코디 추천</button>}
            </div>
          )}
        </footer>
      )}

      {edit && <Editor id={edit} onClose={() => setEdit(null)} />}
      {menu && <Menu onClose={() => setMenu(false)} />}
      {!edit && !menu && <Toast />}
    </div>
  );
}

function Empty() {
  return (
    <main class="empty">
      <div class="empty-art" aria-hidden="true"><img src="./icons/icon.svg" alt="" /></div>
      <h2>옷 사진을 넣어 주세요</h2>
      <p>한 장에 한 벌씩, 바닥에 펼쳐 놓고 찍으면 종류·색·옷감을 알아서 정리해요. 이어서 라벨을 찍으면 사이즈와 성분도 채워요.</p>
      <FileButton class="btn main" multiple onFiles={addPhotos}><Icon name="photos" />갤러리에서 여러 장 넣기</FileButton>
      <FileButton class="btn" camera onFiles={addPhotos}><Icon name="camera" />지금 찍기</FileButton>
      <small>사진은 이 폰에만 저장돼요. 처음 한 번 AI 파일을 약 80MB 받으니 와이파이에서 시작하세요.</small>
    </main>
  );
}

function Progress() {
  const left = pending.value.length;
  if (!left) return null;
  const p = modelProgress.value;
  const getting = p !== 1;
  return (
    <div class="progress" role="status">
      <span>{getting ? `처음 한 번 AI를 준비하고 있어요${p ? ` ${Math.round(p * 100)}%` : ''}` : `사진 ${left}장을 정리하고 있어요`}</span>
      <progress max="1" value={getting ? p ?? undefined : undefined} />
    </div>
  );
}

function Card({ item: i, onEdit }) {
  if (i.status !== 'ready') return (
    <li class={`card ${i.status}`}>
      <div class="card-main"><span class="card-pic"><Pic item={i} /></span><span class="card-text">{{ error: i.error, label: '라벨 읽는 중' }[i.status] ?? '정리하는 중'}</span></div>
      {i.status === 'error' && <div class="card-retry"><button class="link" onClick={() => retry(i.id)}>다시 시도</button><button class="link" onClick={() => remove(i.id)}>지우기</button></div>}
    </li>
  );
  const on = pickedIds.value.includes(i.id), small = isOutgrown(i, settings.value.babySize);
  return (
    <li class={`card ${on ? 'on' : ''}`}>
      <button class="card-main" aria-pressed={on} onClick={() => togglePick(i)}>
        <span class="card-pic"><Pic item={i} loading="lazy" />{on && <span class="pin"><Icon name="check" size={16} /></span>}</span>
        <span class="card-text">{typeOf(i.type).name}<small class={small ? 'small' : ''}>{small ? `${i.size} 작아졌어요` : i.size || i.colors[0]?.name}</small></span>
      </button>
      <button class="card-more" aria-label={`${label(i)} 정보`} onClick={onEdit}><Icon name="more" size={20} /></button>
    </li>
  );
}

function Saved() {
  return (
    <ul class="saved">
      {outfits.value.map((o) => {
        const list = o.itemIds.map((id) => ready.value.find((i) => i.id === id)).filter(Boolean);
        return (
          <li key={o.id}>
            {list.length ? <Board list={list} /> : <p class="note">옷장에서 지운 옷이에요.</p>}
            <div class="saved-foot"><button class="link" disabled={!list.length} onClick={() => { pickedIds.value = list.map((i) => i.id); }}>이 옷들 고르기</button>
              <button class="round" aria-label="저장한 코디 지우기" onClick={() => removeOutfit(o)}><Icon name="trash" size={18} /></button></div>
          </li>
        );
      })}
    </ul>
  );
}

function Menu({ onClose }) {
  const [busy, setBusy] = useState(false);
  const backup = async () => {
    setBusy(true);
    try {
      const file = await exportFile();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      say('백업 파일을 내려받았어요.');
    } catch { say('백업 파일을 만들지 못했어요.'); }
    setBusy(false);
  };
  return (
    <Dialog title="설정" onClose={onClose}>
      <div class="fields">
        <label class="full">지금 아기 사이즈
          <select value={settings.value.babySize} onChange={(e) => { settings.value = { ...settings.value, babySize: e.currentTarget.value }; }}>
            <option value="">정하지 않음</option>{CLOTHES_SIZES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <small>이보다 작은 옷은 추천에서 빼고 '작아졌어요'로 표시해요.</small>
        </label>
      </div>
      <h3>백업</h3>
      <p>옷 사진과 정보는 이 폰에만 있어요. 폰을 바꾸거나 가족과 나눌 때 백업 파일을 쓰세요.</p>
      <div class="edit-tools">
        <button class="btn soft" disabled={busy || !items.value.length} onClick={backup}>{busy ? '만드는 중' : '백업 파일 만들기'}</button>
        <FileButton class="btn soft" accept="application/json,.json" onFiles={([f]) => importFile(f)}>백업 불러오기</FileButton>
      </div>
    </Dialog>
  );
}
