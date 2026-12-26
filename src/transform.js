const HEADERS = {
  en: { hourly: "Rule of the hour", daily: "Rule of the day", weekly: "Rule of the week", monthly: "Rule of the month" },
  fr: { hourly: "Règle de l'heure", daily: "Règle du jour", weekly: "Règle de la semaine", monthly: "Règle du mois" },
  nl: { hourly: "Regel van het uur", daily: "Regel van de dag", weekly: "Regel van de week", monthly: "Regel van de maand" },
};

// Counts periods since 2026-01-01 in local time, so the order never jumps at New Year.
function periodIndex(now, timeZone, rotation) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric",
  }).formatToParts(now);
  const { year, month, day, hour } = Object.fromEntries(parts.map((p) => [p.type, Number(p.value)]));
  const days = (Date.UTC(year, month - 1, day) - Date.UTC(2026, 0, 1)) / 86400000;
  if (rotation === "hourly") return days * 24 + hour;
  if (rotation === "weekly") return Math.floor((days + 3) / 7); // 2026-01-01 was a Thursday; weeks start on Monday
  if (rotation === "monthly") return (year - 2026) * 12 + month - 1;
  return days;
}

// Returns only the current rule: TRMNL redraws the screen when this output changes.
function run(input) {
  const rules = input.data; // TRMNL puts a root-level JSON array under "data"
  if (!Array.isArray(rules) || rules.length === 0) throw new Error("No rules received from the polling URL");

  const options = input.trmnl?.plugin_settings?.custom_fields_values ?? {};
  const rotation = options.rotation || "daily";
  const language = options.language || "nl";
  const second = options.second_language || "none";

  const index = periodIndex(new Date(), input.trmnl?.user?.time_zone_iana || "UTC", rotation);
  const rule = rules[((index % rules.length) + rules.length) % rules.length];
  return {
    header: HEADERS[language][rotation],
    counter: `${rule.id}/${rules.length}`,
    glyph: String(options.illustration) === "false" ? null : rule.glyph,
    main: rule[language],
    second: second === language ? null : rule[second] ?? null,
  };
}
