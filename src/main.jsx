import { render } from 'preact';
import { App } from './ui/App.jsx';
import { init } from './store.js';
import './style.css';

render(<App />, document.getElementById('app'));
init();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    // 처음 한 번 새로 고쳐야 멀티스레드가 켜져 분석이 빨라진다. 아직 옷을 넣기 전이라 잃는 것은 없다.
    if (!self.crossOriginIsolated && !sessionStorage.reloaded) { sessionStorage.reloaded = '1'; location.reload(); }
  }).catch((e) => console.warn('오프라인 준비 실패', e));
}
