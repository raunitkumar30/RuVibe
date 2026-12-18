import { useState } from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { useUpdatePreferences } from "../../hooks/useAuth";

const STEPS = [
  {
    key: "languages",
    title: "Choose your languages",
    subtitle: "Step 1 of 3 — Select the music languages you enjoy most",
    options: ["Hindi", "Punjabi", "English", "Tamil", "Telugu", "Indie"],
  },
  {
    key: "genres",
    title: "Pick your favourite genres",
    subtitle: "Step 2 of 3 — Tailor your mixes and discovery shelves",
    options: ["Bollywood", "Pop", "Hip-Hop", "Lo-Fi", "Acoustic", "Electronic", "Rock"],
  },
  {
    key: "moods",
    title: "Select your listening moods",
    subtitle: "Step 3 of 3 — Match tracks to how you listen",
    options: ["Chill", "Romantic", "Energetic", "Workout", "Focus", "Party"],
  },
];

export function PreferencesQuestionnaireModal({
  open,
  onClose,
  initialPreferences = {},
  isOnboarding = false,
}) {
  const updatePrefsMutation = useUpdatePreferences();
  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState({
    languages: initialPreferences.languages || [],
    genres: initialPreferences.genres || [],
    moods: initialPreferences.moods || [],
  });

  if (!open) return null;

  const step = STEPS[stepIndex];
  const selectedList = values[step.key] || [];

  const toggleOption = (option) => {
    setValues((prev) => {
      const current = prev[step.key] || [];
      return {
        ...prev,
        [step.key]: current.includes(option)
          ? current.filter((x) => x !== option)
          : [...current, option],
      };
    });
  };

  const handleFinish = async () => {
    await updatePrefsMutation.mutateAsync(values);
    onClose?.(true);
  };

  return (
    <Modal
      open={open}
      onClose={() => onClose?.(false)}
      title={isOnboarding ? "Personalize your RuVibe" : "Music preferences questionnaire"}
      maxWidth="max-w-md"
    >
      <div className="space-y-5">
        <div>
          <div className="mb-2 flex gap-1.5">
            {STEPS.map((s, idx) => (
              <div
                key={s.key}
                className={`h-1 flex-1 rounded-full ${
                  idx <= stepIndex ? "bg-[var(--accent-primary)]" : "bg-[#dddddd]"
                }`}
              />
            ))}
          </div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">{step.title}</h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{step.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {step.options.map((opt) => {
            const active = selectedList.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onClick={() => toggleOption(opt)}
                className={`h-9 rounded-[16px] border px-4 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (stepIndex > 0) setStepIndex((i) => i - 1);
              else onClose?.(false);
            }}
          >
            {stepIndex > 0 ? "Back" : "Skip"}
          </Button>

          {stepIndex < STEPS.length - 1 ? (
            <Button size="sm" onClick={() => setStepIndex((i) => i + 1)}>
              Next
            </Button>
          ) : (
            <Button
              size="sm"
              loading={updatePrefsMutation.isPending}
              onClick={handleFinish}
            >
              Save preferences
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
