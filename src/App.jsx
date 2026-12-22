import React, { useState, useRef, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Pages
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import WorksPage from './pages/WorksPage';
import CaseStudyDetailPage from './pages/CaseStudyDetailPage';
import ArticlesPage from './pages/ArticlesPage';
import ContactPage from './pages/ContactPage';

import {
  COIN_QUESTS,
  PAGE_TO_QUEST_ID,
  INITIAL_COINS,
  createRandomDollPile
} from './utils/clawQuests';

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [queryParams, setQueryParams] = useState({});

  // Persistent Claw Machine state across page navigation
  const [clawPrizes, setClawPrizes] = useState(() => createRandomDollPile());
  const [caughtIds, setCaughtIds] = useState([]);
  const [coins, setCoins] = useState(INITIAL_COINS);
  const [completedQuestIds, setCompletedQuestIds] = useState([]);
  const [coinToast, setCoinToast] = useState(null); // { reward, label, totalCoins, onHome }

  const completedQuestsRef = useRef([]);
  const coinsRef = useRef(INITIAL_COINS);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    completedQuestsRef.current = completedQuestIds;
  }, [completedQuestIds]);

  useEffect(() => {
    coinsRef.current = coins;
  }, [coins]);

  useEffect(() => {
    if (!coinToast) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setCoinToast(null);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [coinToast]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const earnQuest = useCallback((questId, isHomePage = false) => {
    if (!questId || completedQuestsRef.current.includes(questId)) return;
    const quest = COIN_QUESTS.find((q) => q.id === questId);
    if (!quest) return;

    const nextCompleted = [...completedQuestsRef.current, questId];
    completedQuestsRef.current = nextCompleted;
    setCompletedQuestIds(nextCompleted);

    const nextCoins = coinsRef.current + quest.reward;
    coinsRef.current = nextCoins;
    setCoins(nextCoins);

    setCoinToast({
      reward: quest.reward,
      label: quest.label,
      totalCoins: nextCoins,
      onHome: isHomePage
    });

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setCoinToast(null);
    }, 6500);
  }, []);

  const handleSpendCoin = useCallback(() => {
    const nextCoins = Math.max(0, coinsRef.current - 1);
    coinsRef.current = nextCoins;
    setCoins(nextCoins);
    return nextCoins;
  }, []);

  const handleBonusRefill = useCallback(() => {
    const nextCoins = coinsRef.current + INITIAL_COINS;
    coinsRef.current = nextCoins;
    setCoins(nextCoins);
  }, []);

  const handleResetClawPile = useCallback(() => {
    setClawPrizes(createRandomDollPile());
    setCaughtIds([]);
    if (coinsRef.current === 0 && completedQuestsRef.current.length >= COIN_QUESTS.length) {
      coinsRef.current = INITIAL_COINS;
      setCoins(INITIAL_COINS);
    }
  }, []);

  const handleNavigate = (page, params = {}) => {
    setCurrentPage(page);
    setQueryParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const questId = PAGE_TO_QUEST_ID[page];
    if (questId) {
      earnQuest(questId, false);
    }
  };

  const handleToastReturnToClaw = () => {
    setCoinToast(null);
    if (currentPage !== 'home') {
      setCurrentPage('home');
      setQueryParams({});
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#FFFFFF' }}>
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
      />

      <main style={{ flex: 1 }}>
        {currentPage === 'home' && (
          <HomePage
            onNavigate={handleNavigate}
            clawState={{
              prizes: clawPrizes,
              setPrizes: setClawPrizes,
              caughtIds,
              setCaughtIds,
              coins,
              completedQuestIds,
              onSpendCoin: handleSpendCoin,
              onBonusRefill: handleBonusRefill,
              onResetPile: handleResetClawPile
            }}
            onEarnScrollQuest={() => earnQuest('home-scroll', true)}
          />
        )}
        {currentPage === 'about' && (
          <AboutPage
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'works' && (
          <WorksPage
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'case-study' && (
          <CaseStudyDetailPage
            onNavigate={handleNavigate}
            projectId={queryParams.id || 'femmy-fyber'}
          />
        )}
        {currentPage === 'articles' && (
          <ArticlesPage
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'contact' && (
          <ContactPage
            onNavigate={handleNavigate}
            queryParams={queryParams}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      {/* Content-Discovery Coin Earned Toast */}
      {coinToast && (
        <div className="coin-toast" role="status" aria-live="polite">
          <div className="coin-toast-content">
            <span className="coin-toast-badge">
              +{coinToast.reward} {coinToast.reward === 1 ? 'Coin' : 'Coins'}
            </span>
            <div className="coin-toast-text">
              <strong>{coinToast.label}</strong>
              <span>You now have {coinToast.totalCoins} {coinToast.totalCoins === 1 ? 'coin' : 'coins'} for the claw machine.</span>
            </div>
          </div>

          <div className="coin-toast-actions">
            <button
              type="button"
              onClick={handleToastReturnToClaw}
              className="coin-toast-cta claw-focus-ring"
            >
              {coinToast.onHome ? 'Back to Top' : 'Play Claw'}
            </button>
            <button
              type="button"
              onClick={() => setCoinToast(null)}
              className="coin-toast-close claw-focus-ring"
              aria-label="Dismiss coin notification"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
