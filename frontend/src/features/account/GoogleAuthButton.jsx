import { GoogleLogin } from "@react-oauth/google";
import { getApiErrorMessage } from "../../api/client";

export function GoogleAuthButton({ onCredential, onSuccess, onError }) {
  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) return null;

  return (
    <div className="mt-5 border-t border-[var(--border-subtle)] pt-5">
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={async (cred) => {
            onError("");
            try {
              await onCredential(cred.credential);
              onSuccess();
            } catch (err) {
              onError(getApiErrorMessage(err, "Google sign-in failed"));
            }
          }}
          onError={() => onError("Google sign-in failed")}
        />
      </div>
    </div>
  );
}
