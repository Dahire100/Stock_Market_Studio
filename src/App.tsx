import { AppShell } from './components/layout/AppShell.tsx';
import { AiResearchView } from './components/modules/AiResearchView.tsx';
import { BacktestingStudioView } from './components/modules/BacktestingStudioView.tsx';
import { CheatsheetsView } from './components/modules/CheatsheetsView.tsx';
import { ContestsView } from './components/modules/ContestsView.tsx';
import { DashboardView } from './components/modules/DashboardView.tsx';
import { DesignLabView } from './components/modules/DesignLabView.tsx';
import { FlashcardsView } from './components/modules/FlashcardsView.tsx';
import { IpoCenterView } from './components/modules/IpoCenterView.tsx';
import { LiveMarketView } from './components/modules/LiveMarketView.tsx';
import { OptionsLabView } from './components/modules/OptionsLabView.tsx';
import { PracticeTradingView } from './components/modules/PracticeTradingView.tsx';
import { ProfileProgressView } from './components/modules/ProfileProgressView.tsx';
import { ResearchStudioView } from './components/modules/ResearchStudioView.tsx';
import { SeekhoAcademyView } from './components/modules/SeekhoAcademyView.tsx';
import { StockScreenerView } from './components/modules/StockScreenerView.tsx';
import { TechnicalAnalysisView } from './components/modules/TechnicalAnalysisView.tsx';
import { ToolsCalculatorsView } from './components/modules/ToolsCalculatorsView.tsx';
import { StudioProvider, useStudio } from './context/StudioContext.tsx';

function ActiveStudioView() {
  const { activeSection } = useStudio();

  switch (activeSection) {
    case 'dashboard':
      return <DashboardView />;
    case 'seekho':
      return <SeekhoAcademyView />;
    case 'practice':
      return <PracticeTradingView />;
    case 'research':
      return <ResearchStudioView />;
    case 'ai-research':
      return <AiResearchView />;
    case 'technical':
      return <TechnicalAnalysisView />;
    case 'design-lab':
      return <DesignLabView />;
    case 'options-lab':
      return <OptionsLabView />;
    case 'backtesting':
      return <BacktestingStudioView />;
    case 'live-market':
      return <LiveMarketView />;
    case 'ipo':
      return <IpoCenterView />;
    case 'screener':
      return <StockScreenerView />;
    case 'contests':
      return <ContestsView />;
    case 'cheatsheets':
      return <CheatsheetsView />;
    case 'flashcards':
      return <FlashcardsView />;
    case 'tools':
      return <ToolsCalculatorsView />;
    case 'profile':
      return <ProfileProgressView />;
    default:
      return <DashboardView />;
  }
}

export default function App() {
  return (
    <StudioProvider>
      <AppShell>
        <ActiveStudioView />
      </AppShell>
    </StudioProvider>
  );
}
