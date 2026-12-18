import { useLocation, useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { useAuthSessionStore } from "../../stores/authSession.store";

export function AuthPromptModal() {
  const navigate = useNavigate();
  const location = useLocation();
  const open = useAuthSessionStore((s) => s.authModalOpen);
  const closeAuthModal = useAuthSessionStore((s) => s.closeAuthModal);

  return (
    <Modal open={open} onClose={closeAuthModal} title="Sign in required" maxWidth="max-w-sm">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--bg-surface-hover)] text-[var(--text-primary)]">
            <Lock className="h-4 w-4" />
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Sign in to save favourites, create playlists, follow artists, and personalize your mixes.
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={closeAuthModal}>
            Keep listening
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              closeAuthModal();
              navigate("/register", { state: { from: location.pathname } });
            }}
          >
            Create account
          </Button>
          <Button
            size="sm"
            onClick={() => {
              closeAuthModal();
              navigate("/login", { state: { from: location.pathname } });
            }}
          >
            Sign in
          </Button>
        </div>
      </div>
    </Modal>
  );
}
