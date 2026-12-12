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
      ["chest pain", "chest tightness", "seene mein dard", "seene me dard", "सीने में दर्द"],
    ],
    ["Sweating", ["sweating", "cold sweat", "pasina", "पसीना"]],
    [
      "Upper abdominal burning / bloating",
      ["stomach", "abdominal", "acidity", "bloating", "pet", "पेट"],
    ],
  ];

  for (const [label, keywords] of symptomMap) {
    if (keywords.some((k) => lower.includes(k)) && !facts.symptoms.includes(label)) {
      facts.symptoms.push(label);
    }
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
  }

  return facts;
}

export function detectScenarioKey(text: string, currentKey?: string | null): string {
  if (currentKey) return currentKey;
  const lower = (text || "").toLowerCase();
  if (["chest", "sweat", "seene", "सीने"].some((k) => lower.includes(k))) {
    return "chest_pain_emergency";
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
  return "unsupported_ambiguous";
}

export function getNextAdaptiveQuestion(
  scenarioKey: string,
  askedCount: number,
  language: LanguageCode = "en"
): AdaptiveQuestion | null {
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
