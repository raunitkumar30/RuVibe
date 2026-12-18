export const queryKeys = {
  auth: {
    all: ["auth"],
    me: () => ["auth", "me"],
  },
  catalog: {
    all: ["catalog"],
    charts: (params = {}) => ["catalog", "charts", params],
    search: (query, params = {}) => ["catalog", "search", query, params],
    albums: (params = {}) => ["catalog", "albums", params],
    album: (albumId) => ["catalog", "album", albumId],
    artists: (params = {}) => ["catalog", "artists", params],
    artist: (artistId) => ["catalog", "artist", artistId],
    lyrics: (trackId) => ["catalog", "lyrics", trackId],
  },
  discovery: {
    all: ["discovery"],
    curated: () => ["discovery", "curated"],
    curatedDetail: (slugOrId) => ["discovery", "curated", slugOrId],
    mixes: () => ["discovery", "mixes"],
  },
  playlists: {
    all: ["playlists"],
    mine: () => ["playlists", "mine"],
    detail: (id) => ["playlists", "detail", id],
    aiMixes: () => ["playlists", "aiMixes"],
  },
  library: {
    all: ["library"],
    summary: () => ["library", "summary"],
    liked: () => ["library", "liked"],
    history: () => ["library", "history"],
  },
  podcasts: {
    search: (query) => ["podcasts", "search", query],
  },
  radio: {
    stations: (params = {}) => ["radio", "stations", params],
  },
};
