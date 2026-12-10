(() => {
  const mount = () => {
    if (document.querySelector('.ns-bottom-nav')) return;

    const style = document.createElement('style');
    style.textContent = `
      .ns-bottom-nav { margin: 64px 0 0; padding: 26px 20px calc(26px + env(safe-area-inset-bottom)); border-top: 1px solid rgba(255,255,255,.16); background: rgba(0,0,0,.82); color: #f3f0e8; text-align: center; font: 10px/1.3 "Courier New", monospace; letter-spacing: .16em; text-transform: uppercase; }
      .ns-bottom-nav__label { display: block; margin-bottom: 14px; color: rgba(255,255,255,.48); font-size: 8px; }
      .ns-bottom-nav__links { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 20px; }
      .ns-bottom-nav a { color: inherit; text-decoration: none; opacity: .82; transition: opacity .2s ease, color .2s ease; }
      .ns-bottom-nav a:hover, .ns-bottom-nav a:focus-visible { color: #fff; opacity: 1; }
      .ns-wayfinder-toggle { position: fixed; left: 18px; bottom: 18px; z-index: 10050; min-width: 74px; min-height: 42px; padding: 0 13px; border: 1px solid rgba(255,255,255,.28); background: rgba(3,3,3,.88); color: #f3f0e8; box-shadow: 0 10px 30px rgba(0,0,0,.34); backdrop-filter: blur(12px); cursor: pointer; font: 9px/1 "Courier New", monospace; letter-spacing: .15em; text-transform: uppercase; }
      .ns-wayfinder-toggle:hover, .ns-wayfinder-toggle:focus-visible { border-color: rgba(255,255,255,.65); background: #101010; }
      .ns-wayfinder { position: fixed; left: 18px; bottom: 70px; z-index: 10049; width: min(300px, calc(100vw - 36px)); padding: 18px; border: 1px solid rgba(255,255,255,.2); background: rgba(5,5,5,.96); box-shadow: 0 22px 58px rgba(0,0,0,.52); backdrop-filter: blur(18px); opacity: 0; pointer-events: none; transform: translateY(10px); transition: opacity .22s ease, transform .22s ease; }
      .ns-wayfinder.is-open { opacity: 1; pointer-events: auto; transform: translateY(0); }
      .ns-wayfinder__title { display: block; margin-bottom: 14px; color: rgba(255,255,255,.5); font: 8px/1 "Courier New", monospace; letter-spacing: .18em; text-transform: uppercase; }
      .ns-wayfinder__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .ns-wayfinder a, .ns-wayfinder button { display: grid; min-height: 40px; place-items: center; padding: 8px; border: 1px solid rgba(255,255,255,.13); background: rgba(255,255,255,.035); color: #f3f0e8; text-decoration: none; cursor: pointer; font: 9px/1.2 "Courier New", monospace; letter-spacing: .1em; text-align: center; text-transform: uppercase; }
      .ns-wayfinder a:hover, .ns-wayfinder a:focus-visible, .ns-wayfinder button:hover, .ns-wayfinder button:focus-visible { border-color: rgba(255,255,255,.55); background: rgba(255,255,255,.11); }
      @media (max-width: 640px) { .ns-wayfinder-toggle { left: 12px; bottom: 12px; } .ns-wayfinder { left: 12px; bottom: 64px; width: min(320px, calc(100vw - 24px)); } }
    `;

    const nav = document.createElement('nav');
    nav.className = 'ns-bottom-nav';
    nav.setAttribute('aria-label', 'Nate Savard destinations');
    nav.innerHTML = `
      <span class="ns-bottom-nav__label">Nate Savard / explore</span>
      <div class="ns-bottom-nav__links">
        <a href="/revelations.html">Revelations</a>
        <a href="/vault.html">Vault</a>
        <a href="/insomnia-world.html">Insomnia World</a>
      </div>`;

    document.head.appendChild(style);
    document.body.appendChild(nav);

    const toggle = document.createElement('button');
    toggle.className = 'ns-wayfinder-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'ns-wayfinder');
    toggle.textContent = 'Navigate';

    const wayfinder = document.createElement('nav');
    wayfinder.className = 'ns-wayfinder';
    wayfinder.id = 'ns-wayfinder';
    wayfinder.setAttribute('aria-label', 'Site wayfinder');
    wayfinder.innerHTML = `
      <span class="ns-wayfinder__title">Nate Savard / Wayfinder</span>
      <div class="ns-wayfinder__grid">
        <a href="/">Home</a>
        <button type="button" data-ns-back>Back</button>
        <a href="/revelations.html">Revelations</a>
        <a href="/vault.html">Vault</a>
        <a href="/insomnia-world.html">Insomnia World</a>
        <a href="/envynomadix.html">Envynomadix</a>
        <a href="/originals.html">Originals</a>
        <a href="/timeline.html">Timeline</a>
        <a href="/transmissions.html">Transmissions</a>
        <a href="/envynomadix-signature-collection.html">Signature Collection</a>
      </div>`;
    document.body.appendChild(wayfinder);
    document.body.appendChild(toggle);

    const setWayfinder = (open) => {
      wayfinder.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => setWayfinder(!wayfinder.classList.contains('is-open')));
    wayfinder.querySelector('[data-ns-back]').addEventListener('click', () => {
      if (window.history.length > 1) window.history.back();
      else window.location.href = '/';
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setWayfinder(false);
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
