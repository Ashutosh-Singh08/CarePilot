import casesData from "@/mocks/synthetic_cases/cases.json";
import type { AdaptiveQuestion, LanguageCode, StructuredFacts } from "@/types";

export function createEmptyFacts(): StructuredFacts {
  return {
    symptoms: [],
    onset: "",
    duration: "",
    severity: "",
    frequency: "",
    modifiers: [],
    associated_symptoms: [],
    explicit_negatives: [],
    medications: [],
    medical_history: [],
    unknowns: [],
  };
}

/**
 * Deterministic + pattern-based structured symptom extractor (EN / HI / Hinglish).
 * Never treats missing information as a negative finding.
 */
export function extractFactsFromText(
  text: string,
  existing?: Partial<StructuredFacts>,
  questionId?: string
): StructuredFacts {
  const base = createEmptyFacts();
  const facts: StructuredFacts = {
    ...base,
    ...existing,
    symptoms: [...(existing?.symptoms ?? [])],
    modifiers: [...(existing?.modifiers ?? [])],
    associated_symptoms: [...(existing?.associated_symptoms ?? [])],
    explicit_negatives: [...(existing?.explicit_negatives ?? [])],
    medications: [...(existing?.medications ?? [])],
    medical_history: [...(existing?.medical_history ?? [])],
    unknowns: [...(existing?.unknowns ?? [])],
  };

  const lower = (text || "").toLowerCase().trim();

  const symptomMap: Array<[string, string[]]> = [
    [
      "Fatigue / extreme tiredness",
      ["tired", "fatigue", "exhausted", "weakness", "thakan", "thakaan", "कमजोरी", "थकान"],
    ],
    [
      "Dizziness on standing",
      ["dizzy", "dizziness", "lightheaded", "chakkar", "चक्कर"],
    ],
    [
      "Chest pain / tightness",
      ["chest pain", "pain in my chest", "chest tightness", "seene mein dard", "seene me dard", "सीने में दर्द"],
    ],
    ["Sweating", ["sweating", "cold sweat", "pasina", "पसीना"]],
    [
      "Upper abdominal burning / bloating",
      ["stomach", "abdominal", "acidity", "bloating", "pet", "पेट"],
    ],
    [
      "Headache / head pain",
      ["headache", "head pain", "migraine", "sar dard", "sir dard", "सर दर्द", "सिर दर्द"],
    ],
    [
      "Fever / raised temperature",
      ["fever", "bukhar", "bukhaar", "temperature", "chills", "बुखार"],
    ],
    [
      "Cough / cold / sore throat",
      ["cough", "cold", "sore throat", "throat pain", "flu", "khansi", "zukam", "gala dard", "खांसी", "जुकाम"],
    ],
    [
      "Body / back / joint pain",
      ["back pain", "body ache", "body pain", "joint pain", "kamar dard", "badan dard", "muscle pain"],
    ],
    [
      "Nausea / vomiting / diarrhoea",
      ["nausea", "vomiting", "vomit", "loose motion", "diarrhea", "diarrhoea", "ulti", "उल्टी", "दस्त"],
    ],
    [
      "Skin rash / itching",
      ["rash", "itching", "allergy", "hives", "khujli", "खुजली"],
    ],
  ];

  for (const [label, keywords] of symptomMap) {
    if (keywords.some((k) => lower.includes(k)) && !facts.symptoms.includes(label)) {
      facts.symptoms.push(label);
    }
  }

  // Fallback: if this is the initial free-text turn and no keyword matched, record the user's description
  if (!questionId && facts.symptoms.length === 0 && lower.length >= 3) {
    const cleaned = text.trim().slice(0, 80);
    facts.symptoms.push(cleaned);
  }

  // Duration detection
  const durationMatch = lower.match(
    /(\d+|one|two|three|four|teen|do)\s+(day|days|week|weeks|hafte|din|month|months|minute|minutes)/
  );
  if (durationMatch && !facts.duration) {
    facts.duration = durationMatch[0];
  } else if (
    (lower.includes("three weeks") || lower.includes("3 weeks") || lower.includes("3 hafte")) &&
    !facts.duration
  ) {
    facts.duration = "3 weeks";
  } else if (lower.includes("yesterday") && !facts.duration) {
    facts.duration = "Since yesterday";
  }

  // Onset & frequency
  if (lower.includes("stand up") || lower.includes("standing") || lower.includes("khade hone")) {
    if (!facts.modifiers.includes("Triggered when standing up")) {
      facts.modifiers.push("Triggered when standing up");
    }
    if (!facts.onset) {
      facts.onset = "Gradual (noticed over recent weeks)";
    }
  }

  if (lower.includes("occasionally") || lower.includes("sometimes") || lower.includes("kabhi kabhi")) {
    facts.frequency = "Intermittent / occasional";
  } else if (lower.includes("constant") || lower.includes("extremely") || lower.includes("bahut")) {
    facts.frequency = facts.frequency || "Persistent daily";
  }

  if (lower.includes("extremely") || lower.includes("severe") || lower.includes("bahut")) {
    facts.severity = facts.severity || "Moderate to high impact on daily energy";
  } else if (lower.includes("mild")) {
    facts.severity = facts.severity || "Mild";
  }

  // Question-specific updates
  if (questionId === "q_red_flags") {
    if (lower.includes("no") || lower.includes("none") || lower.includes("nahi")) {
      for (const neg of ["Chest pain", "Shortness of breath", "Fainting", "Black/tarry stools"]) {
        if (!facts.explicit_negatives.includes(neg)) {
          facts.explicit_negatives.push(neg);
        }
      }
    } else if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Red-flag symptoms (patient unsure)")) {
        facts.unknowns.push("Red-flag symptoms (patient unsure)");
      }
    }
  } else if (questionId === "q_abdo_red") {
    if (lower.includes("no") || lower.includes("none")) {
      for (const neg of ["Severe sharp pain", "High fever", "Persistent vomiting", "GI bleeding"]) {
        if (!facts.explicit_negatives.includes(neg)) {
          facts.explicit_negatives.push(neg);
        }
      }
    } else if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Abdominal red flags (patient unsure)")) {
        facts.unknowns.push("Abdominal red flags (patient unsure)");
      }
    }
  } else if (questionId === "q_hydration_meals") {
    if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Trigger pattern (meals/hydration)")) {
        facts.unknowns.push("Trigger pattern (meals/hydration)");
      }
    } else if (!facts.modifiers.includes(text)) {
      facts.modifiers.push(text);
    }
  } else if (questionId === "q_sleep_stress") {
    if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Associated sleep/skin changes")) {
        facts.unknowns.push("Associated sleep/skin changes");
      }
    } else if (lower.includes("none")) {
      if (!facts.explicit_negatives.includes("Weight loss / heavy bleeding")) {
        facts.explicit_negatives.push("Weight loss / heavy bleeding");
      }
    } else if (!facts.associated_symptoms.includes(text)) {
      facts.associated_symptoms.push(text);
    }
  } else if (questionId === "q_meds") {
    if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Current medications")) {
        facts.unknowns.push("Current medications");
      }
    } else if (lower.includes("no regular")) {
      facts.medications = ["None reported"];
    } else if (!facts.medications.includes(text)) {
      facts.medications.push(text);
    }
  } else if (questionId === "q_abdo_trigger") {
    if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Symptom relief pattern")) {
        facts.unknowns.push("Symptom relief pattern");
      }
    } else if (!facts.modifiers.includes(text)) {
      facts.modifiers.push(text);
    }
  } else if (questionId === "q_chest_associated") {
    if (lower.includes("no") || lower.includes("none") || lower.includes("nahi")) {
      for (const neg of ["Cold sweat", "Shortness of breath", "Dizziness", "Radiating arm/jaw pain"]) {
        if (!facts.explicit_negatives.includes(neg)) {
          facts.explicit_negatives.push(neg);
        }
      }
    } else if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Associated chest red flags (patient unsure)")) {
        facts.unknowns.push("Associated chest red flags (patient unsure)");
      }
    } else if (!facts.associated_symptoms.includes(text)) {
      facts.associated_symptoms.push(text);
    }
  } else if (questionId === "q_chest_character") {
    if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Chest pain character")) {
        facts.unknowns.push("Chest pain character");
      }
    } else if (!facts.modifiers.includes(text)) {
      facts.modifiers.push(text);
    }
  } else if (questionId === "q_chest_duration") {
    if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Duration & rest pattern")) {
        facts.unknowns.push("Duration & rest pattern");
      }
    } else if (!facts.duration) {
      facts.duration = text;
    }
  } else if (questionId === "q_headache_red_flags" || questionId === "q_gen_red_flags") {
    if (lower.includes("no") || lower.includes("none") || lower.includes("nahi")) {
      const negs =
        questionId === "q_headache_red_flags"
          ? ["Sudden worst-ever pain", "Stiff neck / high fever", "Vision loss / confusion"]
          : ["High persistent fever", "Severe worsening pain", "Breathing trouble / fainting"];
      for (const neg of negs) {
        if (!facts.explicit_negatives.includes(neg)) {
          facts.explicit_negatives.push(neg);
        }
      }
    } else if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Warning signs (patient unsure)")) {
        facts.unknowns.push("Warning signs (patient unsure)");
      }
    } else if (!facts.associated_symptoms.includes(text)) {
      facts.associated_symptoms.push(text);
    }
  } else if (questionId === "q_headache_duration" || questionId === "q_gen_duration") {
    if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Symptom duration")) {
        facts.unknowns.push("Symptom duration");
      }
    } else {
      facts.duration = text;
    }
  } else if (questionId === "q_headache_triggers" || questionId === "q_gen_triggers") {
    if (lower.includes("not sure")) {
      if (!facts.unknowns.includes("Triggers / severity details")) {
        facts.unknowns.push("Triggers / severity details");
      }
    } else if (!facts.modifiers.includes(text)) {
      facts.modifiers.push(text);
    }
  }

  return facts;
}

const CHEST_CLARIFICATION_QUESTIONS: Array<{
  id: string;
  field: string;
  question_en: string;
  question_hi: string;
  quick_replies: string[];
}> = [
  {
    id: "q_chest_associated",
    field: "associated_symptoms",
    question_en:
      "To check if this needs urgent care: are you also having cold sweat, shortness of breath, dizziness, or pain spreading to your arm, jaw, or back?",
    question_hi:
      "यह जांचने के लिए कि क्या तुरंत इमरजेंसी की जरूरत है: क्या आपको ठंडा पसीना, सांस लेने में तकलीफ, चक्कर, या बांह/जबड़े/पीठ में दर्द भी हो रहा है?",
    quick_replies: [
      "No, none of these",
      "Yes, sweating or breathlessness",
      "Yes, spreading to arm/jaw",
      "Not sure",
    ],
  },
  {
    id: "q_chest_character",
    field: "modifiers",
    question_en:
      "What does the chest discomfort feel like, and does pressing on the area or moving your arms change it?",
    question_hi:
      "सीने में दर्द कैसा महसूस हो रहा है, और क्या उस जगह को दबाने या हाथ हिलाने से दर्द बदलता है?",
    quick_replies: [
      "Sore or tender after exercise / movement",
      "Burning feeling after meals / acidity",
      "Tight, heavy, or squeezing pressure",
      "Not sure",
    ],
  },
  {
    id: "q_chest_duration",
    field: "duration",
    question_en:
      "When did it start, and does resting make the discomfort feel better?",
    question_hi:
      "यह कब शुरू हुआ, और क्या आराम करने से दर्द में राहत मिलती है?",
    quick_replies: [
      "Started after workout, better with rest",
      "Comes and goes for a few days",
      "Getting worse even at rest",
      "Not sure",
    ],
  },
];

const HEADACHE_QUESTIONS: Array<{
  id: string;
  field: string;
  question_en: string;
  question_hi: string;
  quick_replies: string[];
}> = [
  {
    id: "q_headache_red_flags",
    field: "associated_symptoms",
    question_en:
      "First, a quick safety check: did the headache start suddenly like a thunderclap (worst pain ever), or do you have a stiff neck, high fever, blurred vision, or confusion?",
    question_hi:
      "पहले एक सुरक्षा जांच: क्या सिरदर्द अचानक बहुत तेज शुरू हुआ, या इसके साथ गर्दन में अकड़न, तेज बुखार, धुंधला दिखना या चक्कर/भ्रम है?",
    quick_replies: [
      "No, none of these",
      "Mild nausea or light sensitivity",
      "Yes, sudden severe or stiff neck",
      "Not sure",
    ],
  },
  {
    id: "q_headache_duration",
    field: "duration",
    question_en:
      "How long have you had this headache, and how severe is it right now?",
    question_hi:
      "यह सिरदर्द कब से है, और अभी कितना तेज है?",
    quick_replies: [
      "Started today · Mild to moderate",
      "1–3 days · Comes and goes",
      "More than a week / daily",
      "Not sure",
    ],
  },
  {
    id: "q_headache_triggers",
    field: "modifiers",
    question_en:
      "Could any of these have triggered it (poor sleep, dehydration, long screen time, skipped meals, or stress)?",
    question_hi:
      "क्या इनमें से कोई कारण हो सकता है (नींद की कमी, पानी कम पीना, ज्यादा स्क्रीन टाइम, खाना छूट जाना या तनाव)?",
    quick_replies: [
      "Poor sleep / long screen time",
      "Dehydration / skipped meals",
      "No obvious trigger",
      "Not sure",
    ],
  },
];

const GENERAL_SYMPTOM_QUESTIONS: Array<{
  id: string;
  field: string;
  question_en: string;
  question_hi: string;
  quick_replies: string[];
}> = [
  {
    id: "q_gen_red_flags",
    field: "associated_symptoms",
    question_en:
      "Before we suggest next steps: are you experiencing any warning signs like high persistent fever, severe worsening pain, difficulty breathing, or fainting?",
    question_hi:
      "आगे बढ़ने से पहले: क्या आपको लगातार तेज बुखार, बहुत ज्यादा बढ़ता दर्द, सांस लेने में तकलीफ या बेहोशी जैसे कोई गंभीर लक्षण हैं?",
    quick_replies: [
      "No, none of these",
      "Mild fever or fatigue only",
      "Yes, symptoms feel severe",
      "Not sure",
    ],
  },
  {
    id: "q_gen_duration",
    field: "duration",
    question_en:
      "How long have you noticed these symptoms, and are they staying the same, improving, or getting worse?",
    question_hi:
      "ये लक्षण कब से हैं, और क्या ये एक जैसे हैं, बेहतर हो रहे हैं या बढ़ रहे हैं?",
    quick_replies: [
      "Started today (mild)",
      "2–4 days, staying similar",
      "5+ days or getting worse",
      "Not sure",
    ],
  },
  {
    id: "q_gen_triggers",
    field: "modifiers",
    question_en:
      "Anything that makes it better or worse, or any regular medicines/health conditions a doctor should know about?",
    question_hi:
      "क्या किसी चीज से आराम मिलता है या दर्द बढ़ता है, या कोई नियमित दवाइयां/स्वास्थ्य स्थिति है?",
    quick_replies: [
      "Better with rest / hydration",
      "No regular medicines",
      "Not sure",
    ],
  },
];

export function detectScenarioKey(text: string, currentKey?: string | null): string {
  if (currentKey) return currentKey;
  const lower = (text || "").toLowerCase();
  if (["chest", "sweat", "seene", "sine", "chhati", "सीने", "छाती"].some((k) => lower.includes(k))) {
    return "chest_pain_clarification";
  }
  if (
    ["headache", "head pain", "migraine", "sar dard", "sir dard", "सर दर्द", "सिर दर्द"].some((k) =>
      lower.includes(k)
    )
  ) {
    return "headache";
  }
  if (
    ["tired", "fatigue", "dizzy", "thakan", "thakaan", "chakkar", "थकान", "चक्कर"].some((k) =>
      lower.includes(k)
    )
  ) {
    return "fatigue_dizziness";
  }
  if (["stomach", "abdominal", "acidity", "bloating", "pet", "पेट"].some((k) => lower.includes(k))) {
    return "abdominal_discomfort";
  }
  if (lower.trim().length >= 3) {
    return "general_symptom";
  }
  return "unsupported_ambiguous";
}

export function getNextAdaptiveQuestion(
  scenarioKey: string,
  askedCount: number,
  language: LanguageCode = "en"
): AdaptiveQuestion | null {
  const customBanks: Record<string, typeof CHEST_CLARIFICATION_QUESTIONS> = {
    chest_pain_clarification: CHEST_CLARIFICATION_QUESTIONS,
    headache: HEADACHE_QUESTIONS,
    general_symptom: GENERAL_SYMPTOM_QUESTIONS,
  };

  const bank = customBanks[scenarioKey];
  if (bank) {
    if (askedCount < bank.length) {
      const q = bank[askedCount];
      return {
        id: q.id,
        field: q.field,
        text: language === "hi" ? q.question_hi : q.question_en,
        quick_replies: q.quick_replies,
      };
    }
    return null;
  }

  if (scenarioKey === "chest_pain_emergency" || scenarioKey === "unsupported_ambiguous") {
    return null;
  }

  const scenario = casesData.scenarios.find((s) => s.key === scenarioKey);
  if (!scenario || !("questions" in scenario) || !scenario.questions) {
    return null;
  }

  const questions = scenario.questions;
  if (askedCount < questions.length && askedCount < 7) {
    const q = questions[askedCount];
    return {
      id: q.id,
      field: q.field,
      text: language === "hi" ? q.question_hi : q.question_en,
      quick_replies: q.quick_replies ?? ["Not sure"],
    };
  }

  return null;
}
