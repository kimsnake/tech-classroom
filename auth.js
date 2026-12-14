/* TECH CLASSROOM UI sign-in. A client-side gate, not server security. */
(() => {
  'use strict';
  const USERNAME = 'tech';
  const PASSWORD_SHA256 = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';
  // BQP and SPP require separate sign-ins, even on the same browser tab.
  const COURSE = /\/spp(?:\/|$)/.test(location.pathname) ? 'spp' : 'bqp';
  const SESSION_KEY = 'tech-classroom-login-v2-' + COURSE;
  let signedIn = false;
  try { signedIn = sessionStorage.getItem(SESSION_KEY) === 'yes'; } catch (_) {}

  const style = document.createElement('style');
  style.textContent = [
    'html:not(.tc-authenticated) .course-switch{display:none}',
    '.tc-auth-login{max-width:420px;margin:clamp(2rem,8vh,5rem) auto;padding:2rem;background:#fff;border:1px solid #cbd7dd;border-radius:18px;box-shadow:0 10px 34px #132f3910}',
    '.tc-auth-login h1{margin:0 0 .35rem;font-size:1.7rem;color:#132f39}',
    '.tc-auth-login p{color:#54707d;font-size:.93rem;margin:0 0 1.6rem}',
    '.tc-auth-login form{display:grid;gap:.95rem}',
    '.tc-auth-login label{display:block;font-weight:700;font-size:.92rem;margin-bottom:.3rem}',
    '.tc-auth-login input{width:100%;height:46px;border:1px solid #b7c8d0;border-radius:10px;padding:0 .85rem;background:white;color:#172836}',
    '.tc-auth-login input:focus-visible{outline:3px solid #4dbaa0;outline-offset:1px}',
    '.tc-auth-submit{border:0;border-radius:10px;padding:.8rem 1rem;background:#176052;color:white;font-weight:700;cursor:pointer;margin-top:.4rem}',
    '.tc-auth-submit:disabled{opacity:.6;cursor:wait}',
    '.tc-auth-error{min-height:1.5em;font-size:.86rem;color:#ad323b;margin:0}',
    '.tc-auth-logout{font:inherit;font-size:.82rem;border:1px solid #ffffff7a;border-radius:9px;color:white;background:transparent;padding:.4rem .65rem;cursor:pointer;white-space:nowrap}',
    '.tc-auth-logout:hover{background:#ffffff21}',
    'html:not(.tc-authenticated) .tc-auth-logout{display:none}',
    '@media(max-width:480px){.tc-auth-login{margin:1.5rem auto;padding:1.3rem}}'
  ].join('\n');
  document.head.append(style);

  function applyAuth() {
    document.documentElement.classList.toggle('tc-authenticated', signedIn);
    const courseTitle = COURSE === 'spp' ? 'SPP 수업 영상 | TECH CLASSROOM' : 'BQP 수업 영상 | TECH CLASSROOM';
    document.title = signedIn ? courseTitle : 'TECH CLASSROOM';
    const brand = document.querySelector('.header-home');
    if (brand) brand.textContent = signedIn ? 'TECH CLASSROOM · 수업 영상' : 'TECH CLASSROOM';
  }
  applyAuth();

  async function sha256(value) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('이 브라우저에서는 보안 인증 기능을 사용할 수 없습니다. HTTPS로 접속해 주세요.');
    }
    const bytes = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function signIn() {
    signedIn = true;
    try { sessionStorage.setItem(SESSION_KEY, 'yes'); } catch (_) {}
    applyAuth();
  }
  function signOut() {
    signedIn = false;
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
    applyAuth();
  }

  function renderLogin(root, onSuccess) {
    root.replaceChildren();
    const container = document.createElement('section');
    container.className = 'tc-auth-login';
    container.setAttribute('aria-label', 'TECH CLASSROOM 로그인');
    const title = document.createElement('h1');
    title.textContent = 'TECH CLASSROOM';
    const intro = document.createElement('p');
    intro.textContent = '아이디와 비밀번호를 입력해 주세요.';
    const form = document.createElement('form');

    function addField(labelText, id, type, autocomplete) {
      const wrapper = document.createElement('div');
      const label = document.createElement('label');
      label.htmlFor = id;
      label.textContent = labelText;
      const field = document.createElement('input');
      field.id = id;
      field.type = type;
      field.required = true;
      field.autocomplete = autocomplete;
      wrapper.append(label, field);
      form.append(wrapper);
      return field;
    }
    const username = addField('아이디', 'tc-login-id', 'text', 'username');
    const password = addField('비밀번호', 'tc-login-password', 'password', 'current-password');
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'tc-auth-submit';
    submit.textContent = '로그인';
    const error = document.createElement('p');
    error.className = 'tc-auth-error';
    error.setAttribute('role', 'alert');
    form.append(submit, error);
    container.append(title, intro, form);
    root.append(container);
    username.focus();

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const typedPassword = password.value;
      password.value = '';
      submit.disabled = true;
      error.textContent = '';
      try {
        const digest = await sha256(typedPassword);
        if (username.value.trim() === USERNAME && digest === PASSWORD_SHA256) {
          signIn();
          onSuccess();
        } else {
          error.textContent = '아이디 또는 비밀번호가 올바르지 않습니다.';
          password.focus();
        }
      } catch (e) {
        error.textContent = e.message || '로그인 처리에 실패했습니다.';
      } finally {
        submit.disabled = false;
      }
    });
  }

  function mount(onChange) {
    const header = document.querySelector('.header-bar');
    if (!header || header.querySelector('.tc-auth-logout')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tc-auth-logout';
    button.textContent = '로그아웃';
    button.addEventListener('click', () => { signOut(); onChange(); });
    header.append(button);
  }

  window.TechClassroomAuth = {
    isSignedIn: () => signedIn,
    renderLogin,
    mount
  };
})();
