import { Outlet } from "react-router-dom";
import { TopHeader } from "./TopHeader";
import { Sidebar } from "./Sidebar";
import { AudioEngine } from "../player/AudioEngine";
import { PlayerBar } from "../player/PlayerBar";
import { AuthPromptModal } from "../../components/shared/AuthPromptModal";
import { PlaybackErrorPopup } from "../../components/shared/PlaybackErrorPopup";
import { OnboardingModal } from "../../components/shared/OnboardingModal";

export function AppShell() {
  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[8px] focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--accent-on-primary)]"
      >
        Skip to main content
      </a>
      <AudioEngine />
      <TopHeader />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <main
            id="main-content"
            className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-6 sm:px-6 lg:px-8"
          >
            <div className="mx-auto max-w-7xl 2xl:max-w-[1440px]">
              <Outlet />
            </div>
          </main>

          <PlayerBar />
        </div>
      </div>

      <PlaybackErrorPopup />
      <AuthPromptModal />
      <OnboardingModal />
    </div>
  );
}
