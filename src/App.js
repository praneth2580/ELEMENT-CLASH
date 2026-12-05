import { useLayoutEffect } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ProfileProvider } from "./state/ProfileContext";
import MainMenu from "./pages/MainMenu";
import MatchSetup from "./pages/MatchSetup";
import Journey from "./pages/Journey";
import Rift from "./pages/Rift";
import Story from "./pages/Story";
import Rewards from "./pages/Rewards";
import Battle from "./pages/Battle";
import DeckList from "./pages/DeckList";
import DeckBuilder from "./pages/DeckBuilder";
import Collection from "./pages/Collection";
import Stats from "./pages/Stats";
import HowToPlay from "./pages/HowToPlay";
import Settings from "./pages/Settings";
import GameDev from "./pages/GameDev";
import CardGenerator from "./pages/CardGenerator";
import CardsDemo from "./pages/CardsDemo";
import ComicLab from "./pages/ComicLab";
import WorkshopPage from "./features/card-workshop/WorkshopPage";
import LogViewer from "./pages/LogViewer";
import CardAnalysis from "./pages/CardAnalysis";
import { AudioDirector } from "./audio";
import InstallPrompt from "./components/InstallPrompt";
import UpdateBanner from "./components/UpdateBanner";

/** Each new screen opens at its top, not at the scroll position of the last one.
 * A layout effect, so screens that scroll themselves on mount (the Journey's
 * current level) still win. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    if (typeof window.scrollTo === "function" && !navigator.userAgent.includes("jsdom")) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <AudioDirector />
      <InstallPrompt />
      <UpdateBanner />
      <Routes>
        <Route path="/" element={<MainMenu />} />
        <Route path="/play" element={<MatchSetup />} />
        <Route path="/journey" element={<Journey />} />
        <Route path="/story" element={<Story />} />
        <Route path="/rift" element={<Rift />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/battle" element={<Battle />} />
        <Route path="/decks" element={<DeckList />} />
        <Route path="/decks/:deckId" element={<DeckBuilder />} />
        <Route path="/collection" element={<Collection />} />
        <Route path="/workshop" element={<WorkshopPage />} />
        <Route path="/workshop/:designId" element={<WorkshopPage />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/logs" element={<LogViewer />} />
        <Route path="/analysis" element={<CardAnalysis />} />
        <Route path="/how-to-play" element={<HowToPlay />} />
        <Route path="/settings" element={<Settings />} />
        {/* Developer tools */}
        <Route path="/dev" element={<GameDev />} />
        <Route path="/gen" element={<CardGenerator />} />
        <Route path="/demo" element={<CardsDemo />} />
        <Route path="/comic" element={<ComicLab />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

// HashRouter keeps routes working on GitHub Pages (no server-side rewrites).
function App() {
  return (
    <ProfileProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </ProfileProvider>
  );
}

export default App;
