import { Component, render } from 'preact';
import { App } from './App';
import { initialLang, makeI18n } from './i18n';
import { saveSession } from './store';
import './style.css';

/** A crash must leave a way out, not a blank page. */
class Boundary extends Component<{}, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch = (e: unknown) => console.error(e);
  render() {
    if (!this.state.failed) return <App />;
    const { t } = makeI18n(initialLang());
    return (
      <main class="screen empty">
        <h1>{t('oops')}</h1>
        <button class="btn btn-main" onClick={() => {
          saveSession(null);
          location.replace('/');
        }}>{t('reload')}</button>
      </main>
    );
  }
}

const root = document.getElementById('app')!;
root.textContent = ''; // drop the opening screen
render(<Boundary />, root);
