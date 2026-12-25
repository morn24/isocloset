import { useEffect, useRef } from 'preact/hooks';
import { nameIn, TYPES } from '../core/taxonomy.js';
import { toast } from '../store.js';

const urls = new WeakMap();
export const urlOf = (blob) => { if (!blob) return ''; if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob)); return urls.get(blob); };
export const label = (i) => [i.colors?.[0]?.name, nameIn(TYPES, i.type)].filter(Boolean).join(' ');

export function Pic({ item, ...p }) {
  const cut = item.useCut && item.cut;
  return <img src={urlOf(cut ? item.cut : item.photo)} class={cut ? 'pic cut' : 'pic raw'} alt="" draggable={false} {...p} />;
}

const PATHS = {
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z',
  photos: 'M3 7h14v13H3zM7 7V4h14v13h-4M3 17l4-4 3 3 3-4 4 5',
  check: 'M5 12.500l4.500 4.500L19 7.500', close: 'M6 6l12 12M18 6L6 18', more: 'M5 12h.01M12 12h.01M19 12h.01',
  heart: 'M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z', down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.500v5M8 14.500v5', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', tag: 'M4 4h8l8 8-8 8-8-8zM8 8h.01',
};
export const Icon = ({ name, size = 22 }) => (
  <svg class={`icon i-${name}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
);

// 파일 고르기 버튼. camera면 바로 카메라가 열린다.
export function FileButton({ onFiles, camera, multiple, accept = 'image/*', class: cls = 'btn', children, disabled }) {
  return (
    <label class={`${cls}${disabled ? ' off' : ''}`}>
      <input type="file" accept={accept} multiple={multiple} disabled={disabled} {...(camera ? { capture: 'environment' } : {})}
        onChange={(e) => { const f = [...e.currentTarget.files]; e.currentTarget.value = ''; if (f.length) onFiles(f); }} />
      {children}
    </label>
  );
}

export function Toast() {
  const t = toast.value;
  return t && <div class="toast" role="status">{t.text}{t.action && <button onClick={() => { t.action.run(); toast.value = null; }}>{t.action.label}</button>}</div>;
}

export function Dialog({ onClose, title, children }) {
  const ref = useRef();
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} class="dialog" aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div class="dialog-in">
        <header><h2>{title}</h2><button class="round" aria-label="닫기" onClick={() => ref.current.close()}><Icon name="close" /></button></header>
        {children}
      </div>
      <Toast />
    </dialog>
  );
}
