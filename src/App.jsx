import { AnimatePresence, MotionConfig, motion } from "framer-motion";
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="sx-atmosphere" aria-hidden="true">
        <span className="sx-atmosphere-glow sx-atmosphere-glow--emerald" />
        <span className="sx-atmosphere-glow sx-atmosphere-glow--cyan" />
      </div>

      <AnimatePresence mode="wait">
        {checkingSession ? (
          <motion.main
            key="loading"
            className="app-loading"
            aria-busy="true"
            aria-live="polite"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="surface-card app-loading-card">
              <span className="app-loading-mark" aria-hidden="true">
                <StreakBoltIcon size={22} />
              </span>
              <p className="app-loading-text">LOCKING IN...</p>
            </div>
          </motion.main>
        ) : session?.user ? (
          <motion.div
            key={`dashboard-${session.user.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Dashboard user={session.user} />
          </motion.div>
        ) : (
          <motion.div
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Auth onAuthSuccess={(nextSession) => setSession(nextSession)} />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
