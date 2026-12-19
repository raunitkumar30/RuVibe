const axios = require("axios");
const CryptoJS = require("crypto-js");
const { NON_MUSIC_CELEB_NAMES } = require("../constants/nonMusicCelebs");
const { cleanHtml } = require("../utils/sanitization");
const { formatImageSet } = require("../utils/trackNormalizer");
const { CatalogUnavailableError, fetchWithBudget } = require("../utils/retry");

/**
 * NOTE ON AUTHORIZATION / LICENSING:
 * JioSaavn is an unofficial, region-restricted integration (India).
 * For commercial or global production deployments, replace or supplement
 * this adapter with an officially licensed playback provider behind the
 * same provider interface.
 */

function getJioSaavnUrl() {
  return process.env.JIOSAAVN_API_URL;
}

function getJioSaavnDesKey() {
  return process.env.JIOSAAVN_DES_KEY;
}

let cachedTopArtists = null;
let lastArtistCacheTime = 0;
let cachedLiveCharts = null;
let lastChartCacheTime = 0;

function decryptJioSaavnUrl(encryptedUrl) {
  const desKey = getJioSaavnDesKey();
  if (!encryptedUrl || !desKey) return null;
  try {
    const key = CryptoJS.enc.Utf8.parse(desKey);
    const decrypted = CryptoJS.DES.decrypt(
      { ciphertext: CryptoJS.enc.Base64.parse(encryptedUrl) },
      key,
      { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 }
    );
    const raw = decrypted.toString(CryptoJS.enc.Utf8);
    if (!raw) return null;
    return raw.replace("_96.mp4", "_160.mp4");
  } catch (err) {
    console.error("JioSaavn decryption error:", err.message);
    return null;
  }
}

function extractArtistId(item) {
  const raw =
    item?.primary_artists_id ||
    item?.more_info?.artistMap?.primary_artists?.[0]?.id ||
    item?.artistMap?.primary_artists?.[0]?.id ||
    "";
  const first = String(raw).split(",")[0].trim();
  return first || undefined;
}

function extractAlbumId(item) {
  const raw = item?.albumid || item?.more_info?.album_id || "";
  return raw ? `album_${raw}` : undefined;
}

function matchesArtistName(trackArtist, targetArtist) {
  const haystack = cleanHtml(trackArtist || "").toLowerCase();
  const needle = String(targetArtist || "").toLowerCase().trim();
  if (!haystack || !needle) return false;
  if (haystack.includes(needle)) return true;

  const words = needle.split(/\s+/).filter((w) => w.length >= 2);
  return words.length > 0 && words.every((w) => haystack.includes(w));
}

function isMusicArtistRole(role, name = "", requireExplicitMusicRole = false) {
  const cleanName = cleanHtml(name || "").toLowerCase().trim();
  if (cleanName && NON_MUSIC_CELEB_NAMES.has(cleanName)) {
    return false;
  }

  const normalized = cleanHtml(role || "").toLowerCase().trim();
  if (!normalized) return !requireExplicitMusicRole;

  const hasMusicRole = /(singer|music|composer|artist|rapper|dj|band|performer|musician)/.test(
    normalized
  );
  if (hasMusicRole) return true;

  const isNonMusicRole = /(actor|actress|starring|director|producer|cast|writer|choreographer)/.test(
    normalized
  );
  return !isNonMusicRole;
}

function mapSearchedArtist(item, fallbackGenre = "Verified Artist") {
  const { thumbnail, coverArt } = formatImageSet(
    item.image,
    "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80"
  );
  return {
    id: item.id || `artist_${item.name}`,
    name: cleanHtml(item.name),
    genre: cleanHtml(item.role || fallbackGenre),
    plays: "Verified Artist",
    monthlyListeners: item.follower_count ? item.follower_count.toLocaleString() : null,
    thumbnail,
    avatar: coverArt,
  };
}

async function getTrackMetadata(trackTitle) {
  const apiUrl = getJioSaavnUrl();
  if (!trackTitle || trackTitle.trim() === "" || !apiUrl) return null;

  try {
    const res = await axios.get(apiUrl, {
      params: {
        __call: "search.getResults",
        _format: "json",
        _marker: "0",
        cc: "in",
        includeMetaTags: "1",
        q: trackTitle,
        p: 1,
        n: 1,
      },
      timeout: 5000,
    });

    const song = res.data?.results?.[0];
    if (song) {
      const coverArt = song.image ? song.image.replace("150x150", "500x500") : null;
      return {
        coverArt,
        duration: Number(song.duration) || 210,
        genre: song.language ? song.language.toUpperCase() : "Music",
        albumTitle: cleanHtml(song.album),
        artistName: cleanHtml(song.primary_artists || song.singers || ""),
        previewUrl: decryptJioSaavnUrl(song.encrypted_media_url),
      };
    }
  } catch (error) {
    console.warn("JioSaavn metadata fallback:", error.message);
  }

  return null;
}

async function searchTracks(query, limit = 15, page = 1, budget) {
  const apiUrl = getJioSaavnUrl();
  if (!apiUrl) return { attempted: false, tracks: [] };

  const response = await fetchWithBudget(
    apiUrl,
    {
      __call: "search.getResults",
      _format: "json",
      _marker: "0",
      cc: "in",
      includeMetaTags: "1",
      q: query,
      p: page,
      n: limit,
    },
    6000,
    budget,
    "jiosaavn"
  );

  const results = response.data?.results || [];
  const tracks = results
    .map((item) => {
      const fullAudioUrl = decryptJioSaavnUrl(item.encrypted_media_url);
      if (!fullAudioUrl) return null;

      const { thumbnail, coverArt } = formatImageSet(item.image);

      return {
        _id: `global_${item.id}`,
        source: "jiosaavn",
        providerTrackId: item.id,
        metadataSource: "jiosaavn",
        title: cleanHtml(item.song),
        artist: cleanHtml(item.primary_artists || item.singers || "Artist"),
        artistId: extractArtistId(item),
        album: cleanHtml(item.album || "Single"),
        albumId: extractAlbumId(item),
        thumbnail,
        coverArt,
        uri: fullAudioUrl,
        duration: Number(item.duration) || 210,
        genre: (item.language || "Music").toUpperCase(),
        playbackType: "full",
        isPlayable: true,
        isExternal: true,
        isPreview: false,
      };
    })
    .filter(Boolean);

  return { attempted: true, tracks };
}

async function searchArtistTracks(cleanArtist, limit = 30, page = 1) {
  const apiUrl = getJioSaavnUrl();
  if (!apiUrl) return [];

  let matched = [];

  try {
    const artistRes = await axios.get(apiUrl, {
      params: {
        __call: "search.getArtistResults",
        _format: "json",
        _marker: "0",
        cc: "in",
        q: cleanArtist,
        n: 3,
      },
      timeout: 6000,
    });

    const candidates = artistRes.data?.results || [];
    const exactArtist =
      candidates.find((a) => matchesArtistName(a.name, cleanArtist)) || candidates[0];

    if (exactArtist?.id) {
      const pageRes = await axios.get(apiUrl, {
        params: {
          __call: "artist.getArtistPageDetails",
          _format: "json",
          _marker: "0",
          cc: "in",
          artistId: exactArtist.id,
          n_song: limit,
          page: Math.max(0, page - 1),
        },
        timeout: 6000,
      });

      const rawSongs =
        pageRes.data?.topSongs?.songs ||
        (Array.isArray(pageRes.data?.topSongs) ? pageRes.data.topSongs : []);

      matched = rawSongs
        .map((item) => {
          const fullAudioUrl = decryptJioSaavnUrl(item.encrypted_media_url);
          if (!fullAudioUrl) return null;

          const artistStr = cleanHtml(
            item.primary_artists || item.singers || exactArtist.name || cleanArtist
          );
          const { thumbnail, coverArt } = formatImageSet(item.image);

          return {
            _id: `global_${item.id}`,
            title: cleanHtml(item.song || item.title),
            artist: artistStr,
            album: cleanHtml(item.album || "Single"),
            thumbnail,
            coverArt,
            uri: fullAudioUrl,
            duration: Number(item.duration) || 210,
            genre: (item.language || "Music").toUpperCase(),
            isExternal: true,
          };
        })
        .filter(Boolean);
    }
  } catch (error) {
    console.error("JioSaavn artist page tracks error:", error.message);
  }

  if (matched.length < 5) {
    try {
      const response = await axios.get(apiUrl, {
        params: {
          __call: "search.getResults",
          _format: "json",
          _marker: "0",
          cc: "in",
          includeMetaTags: "1",
          q: cleanArtist,
          p: page,
          n: Math.min(50, limit * 2),
        },
        timeout: 6000,
      });

      const results = response.data?.results || [];
      const searched = results
        .map((item) => {
          const fullAudioUrl = decryptJioSaavnUrl(item.encrypted_media_url);
          const artistStr = cleanHtml(item.primary_artists || item.singers || "");
          if (!fullAudioUrl || !matchesArtistName(artistStr, cleanArtist)) return null;

          const { thumbnail, coverArt } = formatImageSet(item.image);

          return {
            _id: `global_${item.id}`,
            title: cleanHtml(item.song),
            artist: artistStr,
            album: cleanHtml(item.album || "Single"),
            thumbnail,
            coverArt,
            uri: fullAudioUrl,
            duration: Number(item.duration) || 210,
            genre: (item.language || "Music").toUpperCase(),
            isExternal: true,
          };
        })
        .filter(Boolean);

      matched = [...matched, ...searched];
    } catch (error) {
      console.error("JioSaavn artist search fallback error:", error.message);
    }
  }

  return matched;
}

async function fetchLiveTopCharts(limit = 15, page = 1) {
  const apiUrl = getJioSaavnUrl();
  const skip = (page - 1) * limit;

  if (apiUrl && skip < 50) {
    const now = Date.now();
    try {
      if (!cachedLiveCharts || now - lastChartCacheTime > 30 * 60 * 1000) {
        const chartListId = process.env.JIOSAAVN_CHARTS_PLAYLIST_ID || "1134548194";
        const detailsRes = await axios.get(apiUrl, {
          params: {
            __call: "playlist.getDetails",
            _format: "json",
            _marker: "0",
            listid: chartListId,
          },
          timeout: 8000,
        });

        const songs = detailsRes.data?.songs || [];

        if (Array.isArray(songs) && songs.length > 0) {
          cachedLiveCharts = songs
            .map((s, idx) => {
              const fullAudioUrl = decryptJioSaavnUrl(s.encrypted_media_url);
              if (!fullAudioUrl) return null;

              const { thumbnail, coverArt } = formatImageSet(s.image);

              return {
                _id: `chart_${s.id || idx}`,
                title: cleanHtml(s.song || s.title || "Top Hit"),
                artist: cleanHtml(s.primary_artists || s.singers || s.artist || "Artist"),
                album: cleanHtml(s.album || "Top Charts"),
                thumbnail,
                coverArt,
                uri: fullAudioUrl,
                duration: Number(s.duration) || 215,
                genre: (s.language || "Trending").toUpperCase(),
                rank: String(idx + 1).padStart(2, "0"),
                ...(s.play_count ? { plays: `${s.play_count} Plays` } : {}),
                isExternal: true,
                isPreview: false,
              };
            })
            .filter(Boolean);
          lastChartCacheTime = now;
        }
      }

      if (cachedLiveCharts && cachedLiveCharts.length > 0) {
        const sliced = cachedLiveCharts.slice(skip, skip + limit);
        if (sliced.length > 0) return sliced;
      }
    } catch (err) {
      console.warn("Live chart cache slice error:", err.message);
    }
  }

  return null;
}

async function fetchTopArtists(page = 1, limit = 12, query = "") {
  const apiUrl = getJioSaavnUrl();
  if (!apiUrl) return { artists: [], total: 0, hasMore: false };

  if (query && query.trim() !== "") {
    try {
      const searchRes = await axios.get(apiUrl, {
        params: {
          __call: "search.getArtistResults",
          _format: "json",
          _marker: "0",
          cc: "in",
          q: query.trim(),
          p: page,
          n: limit * 2,
        },
        timeout: 6000,
      });

      const results = searchRes.data?.results || [];
      const searchedArtists = results
        .filter((item) => isMusicArtistRole(item.role, item.name))
        .slice(0, limit)
        .map((item) => mapSearchedArtist(item, "Verified Artist"));

      return {
        artists: searchedArtists,
        total: 1000,
        hasMore: results.length >= limit,
      };
    } catch (err) {
      console.error("Artist query search error:", err.message);
      return { artists: [], total: 0, hasMore: false };
    }
  }

  const offset = (page - 1) * limit;

  if (offset < 30) {
    const now = Date.now();
    try {
      if (!cachedTopArtists || now - lastArtistCacheTime > 60 * 60 * 1000) {
        const res = await axios.get(apiUrl, {
          params: {
            __call: "social.getTopArtists",
            _format: "json",
            _marker: "0",
          },
          timeout: 6000,
        });

        const artists = res.data?.top_artists || [];
        if (Array.isArray(artists) && artists.length > 0) {
          cachedTopArtists = artists
            .filter((item) => isMusicArtistRole(item.role, item.name))
            .map((item) => {
              const { thumbnail, coverArt } = formatImageSet(
                item.image,
                "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80"
              );
              return {
                id: item.artistid || `artist_${item.name}`,
                name: cleanHtml(item.name),
                genre: "Top Verified Artist",
                plays: item.follower_count
                  ? `${(item.follower_count / 1000000).toFixed(1)}M Followers`
                  : "Top Artist",
                monthlyListeners: item.follower_count
                  ? item.follower_count.toLocaleString()
                  : null,
                thumbnail,
                avatar: coverArt,
              };
            });
          lastArtistCacheTime = now;
        }
      }

      if (cachedTopArtists && cachedTopArtists.length > 0) {
        const chunk = cachedTopArtists.slice(offset, offset + limit);
        if (chunk.length > 0) {
          return {
            artists: chunk,
            total: 1000,
            hasMore: true,
          };
        }
      }
    } catch (err) {
      console.warn("Cached artist fetch warning:", err.message);
    }
  }

  const alphabet = "abcdefghijklmnopqrstuvwxyz".split("");
  const letter = alphabet[(page - 1) % alphabet.length];
  try {
    const searchRes = await axios.get(apiUrl, {
      params: {
        __call: "search.getArtistResults",
        _format: "json",
        _marker: "0",
        cc: "in",
        q: letter,
        p: Math.floor(page / alphabet.length) + 1,
        n: limit * 2,
      },
      timeout: 6000,
    });

    const results = searchRes.data?.results || [];
    const formatted = results
      .filter((item) => isMusicArtistRole(item.role, item.name, true))
      .slice(0, limit)
      .map((item) => mapSearchedArtist(item, "Global Artist"));

    return {
      artists: formatted,
      total: 1000,
      hasMore: results.length >= limit,
    };
  } catch (err) {
    console.warn("Dynamic artist page search error:", err.message);
    throw new CatalogUnavailableError("Artists provider is temporarily unavailable");
  }
}

async function fetchTopAlbums(page = 1, limit = 18, query = "") {
  const apiUrl = getJioSaavnUrl();
  if (!apiUrl) return { albums: [], total: 0, hasMore: false };

  const albumSeeds = [
    "Trending",
    "Superhits",
    "Bollywood",
    "Acoustic",
    "Romantic",
    "Pop Hits",
    "Rock Anthems",
    "Chillout",
    "Soundtrack",
    "Love Songs",
    "Best of",
    "Club Hits",
  ];

  const q =
    query && query.trim() !== ""
      ? query.trim()
      : albumSeeds[(page - 1) % albumSeeds.length];

  try {
    const searchRes = await axios.get(apiUrl, {
      params: {
        __call: "search.getAlbumResults",
        _format: "json",
        _marker: "0",
        cc: "in",
        q,
        p: page,
        n: limit,
      },
      timeout: 7000,
    });

    const results = searchRes.data?.results || [];
    const formatted = results
      .map((item) => {
        const { thumbnail, coverArt } = formatImageSet(item.image);

        return {
          _id: `album_${item.albumid || item.id}`,
          albumid: item.albumid || item.id,
          title: cleanHtml(item.title || item.name || "Studio Album"),
          artist: {
            username: cleanHtml(item.primary_artists || item.music || "Top Artists"),
          },
          thumbnail,
          coverArt,
          year: item.year || "2026",
          language: (item.language || "Music").toUpperCase(),
          isExternal: true,
        };
      })
      .filter(Boolean);

    return {
      albums: formatted,
      total: 1000,
      hasMore: formatted.length >= limit,
    };
  } catch (err) {
    console.error("Fetch top albums error:", err.message);
    throw new CatalogUnavailableError("Albums provider is temporarily unavailable");
  }
}

async function fetchAlbumDetails(albumId) {
  const apiUrl = getJioSaavnUrl();
  if (!albumId || !apiUrl) return null;
  const cleanId = String(albumId).replace("album_", "");

  try {
    const detailsRes = await axios.get(apiUrl, {
      params: {
        __call: "content.getAlbumDetails",
        _format: "json",
        _marker: "0",
        albumid: cleanId,
      },
      timeout: 8000,
    });

    const data = detailsRes.data;
    if (!data || !data.title) return null;

    const songs = (data.songs || [])
      .map((s) => {
        if (!s?.id) return null;
        const fullAudioUrl = decryptJioSaavnUrl(s.encrypted_media_url);
        if (!fullAudioUrl) return null;

        const coverArt = s.image
          ? s.image.replace("150x150", "500x500").replace("50x50", "500x500")
          : data.image
            ? data.image.replace("150x150", "500x500")
            : null;

        return {
          _id: `album_song_${s.id}`,
          source: "jiosaavn",
          providerTrackId: String(s.id),
          albumId: `album_${data.albumid || cleanId}`,
          playbackType: "full",
          isPlayable: true,
          title: cleanHtml(s.song || s.title || "Track"),
          artist: cleanHtml(s.primary_artists || s.singers || data.primary_artists || "Artist"),
          album: cleanHtml(data.title || s.album || "Album"),
          coverArt,
          uri: fullAudioUrl,
          duration: Number(s.duration) || 210,
          genre: (s.language || "Music").toUpperCase(),
          isExternal: true,
        };
      })
      .filter(Boolean);

    return {
      _id: `album_${data.albumid || cleanId}`,
      albumid: data.albumid || cleanId,
      title: cleanHtml(data.title || data.name),
      artist: {
        username: cleanHtml(data.primary_artists || data.music || "Various Artists"),
      },
      coverArt: data.image
        ? data.image.replace("150x150", "500x500").replace("50x50", "500x500")
        : "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80",
      year: data.year || "2026",
      language: (data.language || "Music").toUpperCase(),
      musics: songs,
      isExternal: true,
    };
  } catch (err) {
    console.error("Fetch album details error:", err.message);
    return null;
  }
}

async function getTrackById(trackId) {
  const apiUrl = getJioSaavnUrl();
  if (!trackId || !apiUrl) return null;
  const res = await axios.get(apiUrl, {
    params: { __call: "song.getDetails", _format: "json", _marker: "0", cc: "in", pids: trackId },
    timeout: 5000,
  });
  const song = res.data?.songs?.[0] || res.data?.[trackId];
  const uri = decryptJioSaavnUrl(song?.encrypted_media_url);
  if (!song || !uri) return null;
  const { thumbnail, coverArt } = formatImageSet(song.image);
  return {
    _id: `jiosaavn_${song.id}`,
    source: "jiosaavn",
    providerTrackId: song.id,
    metadataSource: "jiosaavn",
    title: cleanHtml(song.song || song.title),
    artist: cleanHtml(song.primary_artists || song.singers || "Artist"),
    artistId: extractArtistId(song),
    album: cleanHtml(song.album || "Single"),
    albumId: extractAlbumId(song),
    thumbnail,
    coverArt,
    uri,
    duration: Number(song.duration) || 0,
    genre: (song.language || "Music").toUpperCase(),
    playbackType: "full",
    isPlayable: true,
    isExternal: true,
    isPreview: false,
  };
}

module.exports = {
  decryptJioSaavnUrl,
  extractArtistId,
  extractAlbumId,
  matchesArtistName,
  isMusicArtistRole,
  mapSearchedArtist,
  getTrackMetadata,
  searchTracks,
  searchArtistTracks,
  fetchLiveTopCharts,
  fetchTopArtists,
  fetchTopAlbums,
  fetchAlbumDetails,
  getTrackById,
};
