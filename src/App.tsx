import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { InGameView } from './components/InGameView';
import { MatchmakingView } from './components/MatchmakingView';
import { Navbar, type AppRoute } from './components/Navbar';
import { ProfileView } from './components/ProfileView';
import { auth, fetchUserProfile, type UserProfile } from './lib/firebase';
import { generateMatchedOpponent, type MatchedOpponent } from './lib/opponents';

function ChessArenaApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [route, setRoute] = useState<AppRoute>('home');
  const [activeOpponent, setActiveOpponent] = useState<MatchedOpponent | null>(null);
  const [matchKey, setMatchKey] = useState(1);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setNeedsOnboarding(false);
        setRoute('home');
        setAuthReady(true);
        return;
      }

      try {
        const existingProfile = await fetchUserProfile(user.uid);
        if (existingProfile) {
          setProfile(existingProfile);
          setNeedsOnboarding(false);
        } else {
          setProfile(null);
          setNeedsOnboarding(true);
        }
      } catch (err) {
        console.error('Failed loading user profile:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const startMatchmaking = () => {
    if (!profile) return;
    const opp = generateMatchedOpponent(profile.rankIndex);
    setActiveOpponent(opp);
    setMatchKey((k) => k + 1);
    setRoute('matchmaking');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0F1419] flex flex-col items-center justify-center gap-3 text-slate-300">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
        <p className="text-sm font-medium">Menyiapkan Arena Catur Nusantara...</p>
      </div>
    );
  }

  if (!firebaseUser || needsOnboarding || !profile) {
    return (
      <AuthGate
        key={firebaseUser?.uid || 'anon'}
        firebaseUser={firebaseUser}
        needsOnboarding={Boolean(firebaseUser && needsOnboarding)}
        onProfileCreated={(created) => {
          setProfile(created);
          setNeedsOnboarding(false);
          setRoute('home');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0F1419] text-[#F3F4F6] flex flex-col">
      <Navbar
        currentRoute={route}
        onNavigate={(next) => setRoute(next)}
        onQuickPlay={startMatchmaking}
        isInGame={route === 'ingame' || route === 'matchmaking'}
      />

      <div className="flex-1">
        {route === 'home' && (
          <HomeView
            profile={profile}
            onStartMatchmaking={startMatchmaking}
            onOpenProfile={() => setRoute('profile')}
          />
        )}

        {route === 'matchmaking' && activeOpponent && (
          <MatchmakingView
            key={`mm_${matchKey}`}
            profile={profile}
            opponent={activeOpponent}
            onCancel={() => setRoute('home')}
            onMatchReady={() => setRoute('ingame')}
          />
        )}

        {route === 'ingame' && activeOpponent && (
          <InGameView
            key={`game_${matchKey}`}
            profile={profile}
            opponent={activeOpponent}
            onProfileUpdated={(updated) => setProfile(updated)}
            onPlayAgain={startMatchmaking}
            onExitHome={() => setRoute('home')}
          />
        )}

        {route === 'profile' && (
          <ProfileView
            profile={profile}
            onProfileUpdated={(updated) => setProfile(updated)}
            onStartMatchmaking={startMatchmaking}
          />
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ChessArenaApp />
    </ErrorBoundary>
  );
}
