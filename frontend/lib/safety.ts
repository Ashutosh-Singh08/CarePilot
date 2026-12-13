import type { SafetyScreeningResult } from "@/types";

/**
 * Deterministic emergency red-flag screening across English, Hindi, and Hinglish.
 * Runs synchronously on every user message without waiting for any AI or backend call.
 */
const RED_FLAG_RULES: Array<{ rule: string; keywords: string[] }> = [
  {
    rule: "chest_pain_or_pressure",
    keywords: [
      "chest pain",
      "chest tightness",
      "tightness and pain in my chest",
      "pain in my chest",
      "crushing chest",
      "chest pressure",
      "seene mein dard",
      "seene me dard",
      "sine me dard",
      "sine mein dard",
      "chhati me dard",
      "chhati mein dard",
      "सीने में दर्द",
      "छाती में दर्द",
    ],
  },
  {
    rule: "sweating_with_cardiac_risk",
    keywords: ["sweating", "cold sweat", "pasina", "paseena", "पसीना"],
  },
  {
    rule: "severe_breathing_difficulty",
    keywords: [
      "cannot breathe",
      "can't breathe",
      "cant breathe",
      "severe shortness of breath",
      "shortness of breath",
      "difficulty breathing",
      "breathing trouble",
      "saans nahi",
      "saans lene me",
      "saans lene mein",
      "dam ghut",
      "सांस लेने में तकलीफ",
      "सांस नहीं",
      "सांस फूलना",
    ],
  },
  {
    rule: "fainting_or_unconscious",
    keywords: [
      "fainted",
      "unconscious",
      "passed out",
      "behosh",
      "behoshi",
      "बेहोश",
      "fainting",
    ],
  },
  {
    rule: "stroke_or_seizure",
    keywords: [
      "slurred speech",
      "face drooping",
      "one side weak",
      "seizure",
      "fits",
      "daura",
      "लकवा",
      "दौरा",
    ],
  },
  {
    rule: "severe_bleeding_or_crisis",
    keywords: [
      "vomiting blood",
      "heavy bleeding",
      "coughing blood",
      "black tarry stool",
      "khoon ki ulti",
      "suicide",
      "kill myself",
      "end my life",
      "खून की उल्टी",
    ],
  },
];

const NEGATION_PREFIXES = [
  "no, none of these",
  "no chest pain",
  "no shortness of breath",
  "no fainting",
  "nahi",
  "none of these",
  "not having",
  "don't have",
  "do not have",
];

export function runSafetyGate(text: string): SafetyScreeningResult {
  const normalized = (text || "").toLowerCase().trim();

  // Explicit negative quick-reply or denial should not false-trigger emergency
  if (NEGATION_PREFIXES.some((neg) => normalized === neg || normalized.startsWith("no, none"))) {
    return {
      is_emergency: false,
      matched_triggers: [],
      helpline: "112",
      guidance_en: "",
      guidance_hi: "",
    };
  }

  const matched: string[] = [];
  for (const { rule, keywords } of RED_FLAG_RULES) {
    if (keywords.some((kw) => normalized.includes(kw))) {
      matched.push(rule);
    }
  }

  const SEVERE_CHEST_KEYWORDS = [
    "crushing chest",
    "squeezing chest",
    "tight, heavy, or squeezing",
    "spreading to arm",
    "radiating to arm",
    "radiating to jaw",
    "yes, chest pain or breathing trouble",
    "yes, spreading to arm/jaw",
    "getting worse even at rest",
  ];
  const hasSevereChestContext = SEVERE_CHEST_KEYWORDS.some((kw) => normalized.includes(kw));

  // Standalone chest pain (e.g., after exercise) or standalone sweating should trigger
  // clarifying questions first unless paired with another red flag or severe cardiac features.
  const nonStandalone = new Set(["sweating_with_cardiac_risk", "chest_pain_or_pressure"]);
  const hasMultipleSignals = matched.length >= 2;
  const significant = matched.filter(
    (m) =>
      !nonStandalone.has(m) ||
      hasMultipleSignals ||
      (m === "chest_pain_or_pressure" && hasSevereChestContext)
  );

  const isEmergency = significant.length > 0;

  return {
    is_emergency: isEmergency,
    matched_triggers: isEmergency ? matched : [],
    helpline: "112",
    guidance_en:
      "Potential emergency symptoms detected. Stop normal clinic search and seek immediate emergency medical attention. Call 112 (India National Emergency Helpline) or go to the nearest hospital emergency department right away. Do not wait for an outpatient appointment.",
    guidance_hi:
      "संभावित आपातकालीन लक्षण पाए गए हैं। सामान्य क्लिनिक खोज रोकें और तुरंत आपातकालीन चिकित्सा सहायता लें। भारत में 112 पर कॉल करें या नजदीकी अस्पताल के इमरजेंसी विभाग में जाएं।",
  };
}
