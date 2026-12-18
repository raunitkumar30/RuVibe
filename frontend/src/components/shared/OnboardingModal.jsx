import { useState } from "react";
import { useMe } from "../../hooks/useAuth";
import { PreferencesQuestionnaireModal } from "./PreferencesQuestionnaireModal";

export function OnboardingModal() {
  const { data: user } = useMe();
  const [dismissed, setDismissed] = useState(false);

  if (!user || dismissed) return null;

  const storageKey = `ruvibe-onboarding-dismissed-${user._id}`;
  try {
    if (localStorage.getItem(storageKey) === "1") return null;
  } catch {
    return null;
  }

  const prefs = user.preferences || {};
  const hasAnyPrefs =
    (prefs.languages?.length || 0) > 0 ||
    (prefs.genres?.length || 0) > 0 ||
    (prefs.moods?.length || 0) > 0;

  if (hasAnyPrefs) return null;

  const handleClose = () => {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // Ignore storage error
    }
    setDismissed(true);
  };

  return (
    <PreferencesQuestionnaireModal
      open
      isOnboarding
      onClose={handleClose}
      initialPreferences={prefs}
    />
  );
}
