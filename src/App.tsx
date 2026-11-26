import { useCallback, useState } from 'react';
import { CustomCursor } from './components/CustomCursor';
import { HeroSection } from './components/HeroSection';
import { PlannerWorkspace } from './components/PlannerWorkspace';
import { SystemExplainSection } from './components/SystemExplainSection';
import { ToastStack } from './components/ToastStack';
import type { ToastItem } from './types/festival';

export function App() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="app-root">
      <div className="grain-overlay" aria-hidden="true" />
      <CustomCursor />

      <main>
        <HeroSection
          onEnterPlanner={() => scrollTo('planner')}
          onExploreSystem={() => scrollTo('system')}
        />
        <SystemExplainSection onGoToPlanner={() => scrollTo('planner')} />
        <PlannerWorkspace onNotify={pushToast} />
      </main>

      <footer className="site-footer">
        <div className="section-shell site-footer__inner">
          <span className="font-display site-footer__brand">FESTIVAL OS.</span>
          <span className="font-mono-code site-footer__meta">
            MIDNIGHT CARNIVAL EDITION · GROUPED TOPOLOGICAL SCHEDULER · BUILT WITH KAHN&apos;S
            ALGORITHM
          </span>
        </div>
      </footer>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
