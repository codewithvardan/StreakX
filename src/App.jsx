import { useEffect, useState } from "react";
import Auth from "./Auth";
import Dashboard from "./components/Dashboard";
import { StreakBoltIcon } from "./components/Icons";
import { supabase } from "./lib/supabase";
import "./App.css";

function App() {
  const [session, setSession] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function initSession() {
      try {
        const { data } = await supabase.auth.getSession();
        if (isMounted) {
          setSession(data?.session ?? null);
        }
      } catch {
        if (isMounted) {
          setSession(null);
        }
      } finally {
        if (isMounted) {
          setCheckingSession(false);
        }
      }
    }

    initSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (isMounted) {
          setSession(nextSession);
        }
      }
    );

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  if (checkingSession) {
    return (
      <main className="app-loading" aria-busy="true" aria-live="polite">
        <div className="glass-panel app-loading-card">
          <span className="app-loading-mark" aria-hidden="true">
            <StreakBoltIcon size={20} />
          </span>
          <p className="app-loading-text">Loading StreakX...</p>
        </div>
      </main>
    );
  }

  return session?.user ? <Dashboard user={session.user} /> : <Auth />;
}

export default App;
