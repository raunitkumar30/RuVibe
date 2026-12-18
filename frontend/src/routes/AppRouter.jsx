import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { RouteFallback } from "../components/shared/RouteFallback";
import { ErrorBoundary } from "../components/shared/ErrorBoundary";
import { AppShell } from "../features/layout/AppShell";
import { ExplorePage } from "../features/explore/ExplorePage";

const SearchPage = lazy(() =>
  import("../features/search/SearchPage").then((m) => ({ default: m.SearchPage }))
);
const MusicPage = lazy(() =>
  import("../features/music/MusicPage").then((m) => ({ default: m.MusicPage }))
);
const AlbumsPage = lazy(() =>
  import("../features/albums/AlbumsPage").then((m) => ({ default: m.AlbumsPage }))
);
const AlbumDetailPage = lazy(() =>
  import("../features/albums/AlbumDetailPage").then((m) => ({ default: m.AlbumDetailPage }))
);
const ArtistsPage = lazy(() =>
  import("../features/artists/ArtistsPage").then((m) => ({ default: m.ArtistsPage }))
);
const ArtistDetailPage = lazy(() =>
  import("../features/artists/ArtistDetailPage").then((m) => ({
    default: m.ArtistDetailPage,
  }))
);
const PodcastsPage = lazy(() =>
  import("../features/podcasts/PodcastsPage").then((m) => ({ default: m.PodcastsPage }))
);
const RadioPage = lazy(() =>
  import("../features/radio/RadioPage").then((m) => ({ default: m.RadioPage }))
);
const AccountPage = lazy(() =>
  import("../features/account/AccountPage").then((m) => ({ default: m.AccountPage }))
);
const SettingsPage = lazy(() =>
  import("../features/account/SettingsPage").then((m) => ({ default: m.SettingsPage }))
);
const CuratorPage = lazy(() =>
  import("../features/curator/CuratorPage").then((m) => ({ default: m.CuratorPage }))
);
const ArtistStudioPage = lazy(() =>
  import("../features/artistStudio/ArtistStudioPage").then((m) => ({
    default: m.ArtistStudioPage,
  }))
);
const PlaylistsPage = lazy(() =>
  import("../features/playlists/PlaylistsPage").then((m) => ({ default: m.PlaylistsPage }))
);
const PlaylistDetailPage = lazy(() =>
  import("../features/playlists/PlaylistDetailPage").then((m) => ({
    default: m.PlaylistDetailPage,
  }))
);
const FavouritesPage = lazy(() =>
  import("../features/library/FavouritesPage").then((m) => ({ default: m.FavouritesPage }))
);
const RecentPage = lazy(() =>
  import("../features/library/RecentPage").then((m) => ({ default: m.RecentPage }))
);

const LoginPage = lazy(() =>
  import("../features/account/AuthPages").then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import("../features/account/AuthPages").then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import("../features/account/AuthPages").then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import("../features/account/AuthPages").then((m) => ({ default: m.ResetPasswordPage }))
);

export function AppRouter() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route element={<AppShell />}>
            <Route path="/" element={<ExplorePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/music" element={<MusicPage />} />
            <Route path="/albums" element={<AlbumsPage />} />
            <Route path="/albums/:id" element={<AlbumDetailPage />} />
            <Route path="/artists" element={<ArtistsPage />} />
            <Route path="/artists/:id" element={<ArtistDetailPage />} />
            <Route path="/podcasts" element={<PodcastsPage />} />
            <Route path="/radio" element={<RadioPage />} />
            <Route path="/playlists/:id" element={<PlaylistDetailPage />} />

            <Route
              path="/playlists"
              element={
                <ProtectedRoute>
                  <PlaylistsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recent"
              element={
                <ProtectedRoute>
                  <RecentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/favourites"
              element={
                <ProtectedRoute>
                  <FavouritesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/curator"
              element={
                <ProtectedRoute>
                  <CuratorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <AccountPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/studio"
              element={
                <ProtectedRoute requireArtist>
                  <ArtistStudioPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
