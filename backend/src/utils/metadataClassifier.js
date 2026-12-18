function classifyTrackMetadata(track, defaults = {}) {
  const rawGenre = String(track?.genre || "").trim();
  const genres = new Set(defaults.genres || []);
  if (rawGenre && rawGenre.toLowerCase() !== "unknown") {
    genres.add(rawGenre.charAt(0).toUpperCase() + rawGenre.slice(1).toLowerCase());
  }

  let language = defaults.language || "Unknown";
  if (language === "Unknown") {
    if (/hindi/i.test(rawGenre)) language = "Hindi";
    else if (/punjabi/i.test(rawGenre)) language = "Punjabi";
    else if (/english/i.test(rawGenre)) language = "English";
  }

  const moods = new Set(defaults.moods || []);
  if (/romantic|love/i.test(`${track?.title} ${rawGenre}`)) moods.add("Romantic");
  if (/chill|acoustic|lofi|lo-fi|sad/i.test(`${track?.title} ${rawGenre}`)) moods.add("Chill");
  if (/party|dance|club|workout/i.test(`${track?.title} ${rawGenre}`)) moods.add("Energetic");

  return {
    language,
    genres: [...genres],
    moods: moods.size > 0 ? [...moods] : ["General"],
    energy: typeof defaults.energy === "number" ? defaults.energy : 0.6,
  };
}

module.exports = {
  classifyTrackMetadata,
};
