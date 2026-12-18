import { Navigate, useLocation } from "react-router-dom";
import { useMe } from "../hooks/useAuth";
import { RouteFallback } from "../components/shared/RouteFallback";

export function ProtectedRoute({ children, requireArtist = false }) {
  const { data: user, isLoading } = useMe();
  const location = useLocation();

  if (isLoading) {
    return <RouteFallback />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireArtist && user.role !== "artist") {
    return <Navigate to="/account" replace />;
  }

  return children;
}
