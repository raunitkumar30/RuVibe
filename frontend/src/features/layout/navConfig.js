import {
  Compass,
  Music,
  Disc3,
  Users,
  Mic,
  Radio,
  History,
  Heart,
  ListMusic,
  Sparkles,
  Settings,
  Upload,
} from "lucide-react";

export const PRIMARY_NAV_ITEMS = [
  { label: "Explore", to: "/", icon: Compass },
  { label: "Music", to: "/music", icon: Music },
  { label: "Albums", to: "/albums", icon: Disc3 },
  { label: "Artists", to: "/artists", icon: Users },
  { label: "Podcasts", to: "/podcasts", icon: Mic },
  { label: "Radio", to: "/radio", icon: Radio },
];

export const LIBRARY_NAV_ITEMS = [
  { label: "Recent", to: "/recent", icon: History },
  { label: "Favourites", to: "/favourites", icon: Heart },
  { label: "Playlists", to: "/playlists", icon: ListMusic },
  { label: "AI Curator", to: "/curator", icon: Sparkles },
  { label: "Settings", to: "/settings", icon: Settings },
];

export const ARTIST_NAV_ITEM = {
  label: "Artist Studio",
  to: "/studio",
  icon: Upload,
};
