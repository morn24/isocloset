import { render } from 'preact';
import { App } from './ui/App.jsx';
import { init, items } from './store.js';
import './style.css';

render(<App />, document.getElementById('app'));
init();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    // 처음 한 번 새로 고쳐야 멀티스레드가 켜져 분석이 빨라진다.
    // 화면을 만졌거나 사진이 들어왔으면 잃을 수 있으니 하지 않는다. 다음에 열 때 저절로 켜진다.
    const touched = navigator.userActivation?.hasBeenActive || items.value.length > 0;
    if (!self.crossOriginIsolated && !sessionStorage.reloaded && !touched) { sessionStorage.reloaded = '1'; location.reload(); }
  }).catch((e) => console.warn('오프라인 준비 실패', e));
}
