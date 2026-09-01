const UNIVERSITY_ALIASES = [
  [/^ned university of engineering (and|&) technology$/i, "NEDUET"],
  [/^(fast )?national university of computer (and|&) emerging sciences$/i, "FAST-NUCES"],
  [/^national university of sciences (and|&) technology$/i, "NUST"],
  [/^institute of business administration(,? karachi)?$/i, "IBA"],
  [/^(university of karachi|karachi university)$/i, "UOK"],
  [/^dawood university of engineering (and|&) technology$/i, "DUET"],
  [/^sir syed university of engineering (and|&) technology$/i, "SSUET"],
  [/^mehran university of engineering (and|&) technology$/i, "MUET"],
  [/^dha suffa university$/i, "DSU"],
  [/^bahria university$/i, "BU"],
  [/^iqra university$/i, "IU"],
  [/^habib university$/i, "HU"],
  [/^jinnah university for women$/i, "JUW"],
  [/^mohammad ali jinnah university$/i, "MAJU"],
  [/^shaheed zulfikar ali bhutto institute of science (and|&) technology$/i, "SZABIST"],
  [/^federal urdu university of arts,? sciences (and|&) technology$/i, "FUUAST"],
  [/^greenwich university$/i, "GU"],
];

const CONNECTORS = new Set(["of", "and", "the", "for", "in", "at", "&"]);

export function getUniversityCode(universityName) {
  const name = String(universityName || "").trim();
  if (!name) return "-";

  for (const [pattern, code] of UNIVERSITY_ALIASES) {
    if (pattern.test(name)) return code;
  }

  // Keep an already-entered compact code as-is, but standardize its case.
  if (!name.includes(" ") && name.length <= 18) {
    return name.toUpperCase();
  }

  const words = name
    .replace(/[(),.]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((word) => !CONNECTORS.has(word.toLowerCase()));

  const acronym = words.map((word) => word[0]).join("").toUpperCase();
  return acronym || name;
}
