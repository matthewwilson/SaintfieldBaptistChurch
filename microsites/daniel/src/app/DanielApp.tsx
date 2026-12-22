import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { mountDaniel } from '../experience/mountDaniel.js';
import './styles.css';

function LoadingScreen({ loading, failed }: { loading: boolean; failed: boolean }) {
  return (
    <div id="site-boot" className={loading ? '' : 'boot-ready'} data-state={failed ? 'error' : undefined}>
      <div className="boot-inner">
        <p className="boot-church">Saintfield Baptist Church</p>
        <span className="boot-title">DANIEL</span>
        <span className="boot-divider" aria-hidden="true" />
        <p className="boot-subtitle">Living Today in Light of Tomorrow</p>
        <div className="boot-loading">
          <div className="boot-track" aria-hidden="true" />
          <p id="boot-status" role="status" aria-live="polite">
            {failed ? 'The studies could not be loaded.' : 'Loading studies…'}
          </p>
        </div>
        <div id="boot-recovery" hidden={!failed}>
          <button type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
          <a href="/daniel/assets/Daniel_Studies_1-8.pdf">Original notes (PDF)</a>
          <a href="https://www.saintfieldbaptist.org.uk/sermons/series/Daniel%20-%20Living%20Today/">Sermon archive</a>
        </div>
      </div>
    </div>
  );
}

function DanielExperience() {
  const main = useRef<HTMLElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!main.current) return;
    let startupFailed = false;
    const dispose = mountDaniel(main.current, () => {
      startupFailed = true;
      setFailed(true);
    });
    const scene = main.current.querySelector<HTMLElement>(
      '.portal.world-ready, .journey-stage.world-ready, .statue-stage.world-ready',
    );
    let timeout = 0;
    let recovery = 0;
    const finish = () => {
      window.clearTimeout(timeout);
      window.clearTimeout(recovery);
      if (!startupFailed) setLoading(false);
    };
    if (
      scene &&
      scene.getBoundingClientRect().bottom > 0 &&
      scene.getBoundingClientRect().top < window.innerHeight &&
      !document.hidden &&
      scene.dataset.firstFrame !== 'ready' &&
      scene.dataset.rendering === 'webgl'
    ) {
      timeout = window.setTimeout(finish, 1800);
      scene.addEventListener('daniel-world-frame', finish, { once: true });
    } else {
      timeout = window.setTimeout(finish, 180);
    }
    recovery = window.setTimeout(() => setFailed(true), 12000);
    return () => {
      window.clearTimeout(timeout);
      window.clearTimeout(recovery);
      scene?.removeEventListener('daniel-world-frame', finish);
      dispose();
    };
  }, []);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="reading-progress" id="reading-progress" aria-hidden="true" />
      <LoadingScreen loading={loading} failed={failed} />
      <main id="main" ref={main} tabIndex={-1} />
      <footer id="footer">
        <div className="container footer-inner">
          <div>
            <a className="footer-brand" href="#home">
              DANIEL
            </a>
            <p>Living Today in Light of Tomorrow</p>
          </div>
          <div>
            <a href="https://www.saintfieldbaptist.org.uk/" target="_blank" rel="noopener">
              Saintfield Baptist Church
            </a>
            <a
              href="https://www.saintfieldbaptist.org.uk/sermons/series/Daniel%20-%20Living%20Today/"
              target="_blank"
              rel="noopener"
            >
              Sermon archive
            </a>
            <a href="/daniel/assets/Daniel_Studies_1-8.pdf" target="_blank" rel="noreferrer">
              Original notes (PDF)
            </a>
          </div>
        </div>
      </footer>
      <dialog id="scripture-dialog" className="drawer" aria-labelledby="scripture-title">
        <div className="drawer-head">
          <span className="small-label">KING JAMES VERSION</span>
          <button className="close" type="button" aria-label="Close Scripture">
            ×
          </button>
        </div>
        <h2 id="scripture-title">Read Scripture</h2>
        <div id="scripture-text" className="verses" aria-live="polite" />
      </dialog>
    </>
  );
}

export default function DanielApp() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/daniel/*" element={<DanielExperience />} />
        <Route path="*" element={<DanielExperience />} />
      </Routes>
    </BrowserRouter>
  );
}
