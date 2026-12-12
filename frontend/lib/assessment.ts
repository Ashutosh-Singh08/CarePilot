import medicalSources from "@/mocks/references/medical_sources.json";
import type { ActionPlan, AssessmentResult, LanguageCode, MedicalReference, StructuredFacts } from "@/types";

export function retrieveCitations(tags: string[], limit = 3): MedicalReference[] {
  const tagSet = new Set(tags.map((t) => t.toLowerCase()));
  const scored: Array<{ overlap: number; src: MedicalReference }> = [];

  for (const src of medicalSources as MedicalReference[]) {
    const srcTags = (src.topic_tags ?? []).map((t) => t.toLowerCase());
    const overlap = srcTags.filter((t) => tagSet.has(t)).length;
    if (overlap > 0) {
      scored.push({ overlap, src });
    }
  }

  scored.sort((a, b) => b.overlap - a.overlap);
  return scored.slice(0, limit).map((s) => s.src);
}

export function buildAssessmentAndPlan(
  scenarioKey: string,
  _facts: StructuredFacts,
  language: LanguageCode = "en"
): { assessment: AssessmentResult; actionPlan: ActionPlan } {
  if (scenarioKey === "fatigue_dizziness") {
    const citations = retrieveCitations(["fatigue", "dizziness", "gp", "anaemia"], 3);
    const isHi = language === "hi";
    const assessment: AssessmentResult = {
      urgency_tier: "AMBER",
      recommended_timeframe: isHi ? "72 घंटे के भीतर" : "Within 72 hours",
      recommended_specialty: isHi ? "जनरल फिजिशियन (General Physician)" : "General Physician",
      summary: isHi
        ? "लगभग 3 सप्ताह से लगातार थकान और खड़े होने पर चक्कर आने की स्थिति में 72 घंटे के भीतर जनरल फिजिशियन से परामर्श लेना उचित है। यह कोई मेडिकल डायग्नोसिस नहीं है।"
        : "Persistent fatigue lasting ~3 weeks paired with dizziness on standing warrants a routine-to-prompt in-person or teleconsultation review with a General Physician within 72 hours. This is not a diagnosis.",
      reasoning: isHi
        ? "आपके लक्षण 2 सप्ताह से अधिक समय से हैं और खड़े होने पर हल्का चक्कर शामिल है, जबकि सीने में दर्द, बेहोशी या सांस की तकलीफ जैसे गंभीर लक्षण नहीं बताए गए हैं। डॉक्टर बेसिक जांच और जरूरत पड़ने पर खून की जांच (CBC/थायरॉयड) तय कर सकते हैं।"
        : "Your symptoms have persisted beyond 2 weeks and include postural lightheadedness, while severe red-flag symptoms (chest pain, fainting, breathlessness) were denied. A doctor can check basic vitals and decide if simple blood tests (such as haemoglobin/CBC or thyroid screening) are needed.",
      possible_explanations: isHi
        ? [
            "पोषण या आयरन की कमी से एनीमिया (लैब जांच से पुष्टि आवश्यक)",
            "हल्का डिहाइड्रेशन या खड़े होने पर ब्लड प्रेशर में अस्थायी गिरावट",
            "नींद की कमी, पोषण में कमी या थायरॉयड असंतुलन",
          ]
        : [
            "Nutritional or iron-deficiency anaemia (requires lab confirmation)",
            "Mild dehydration or postural blood pressure dip (orthostatic lightheadedness)",
            "Sleep disruption, nutritional gaps, or thyroid imbalance",
          ],
      escalation_guidance: isHi
        ? "सीने में दर्द, बेहोशी, तेज सांस फूलना या अचानक कमजोरी होने पर तुरंत 112 पर कॉल करें।"
        : "Seek immediate emergency care (call 112) if you develop chest pain, fainting, severe breathlessness, or sudden weakness.",
      citations,
    };

    const actionPlan: ActionPlan = {
      id: "plan-fatigue-1",
      reassess_date: "2026-12-16",
      tasks: [
        {
          id: "t-1",
          category: isHi ? "आगे क्या करें" : "What to do next",
          title: isHi
            ? "72 घंटे के भीतर जनरल फिजिशियन का अपॉइंटमेंट बुक करें"
            : "Book a General Physician consultation within 72 hours",
          completed: false,
        },
        {
          id: "t-2",
          category: isHi ? "आगे क्या करें" : "What to do next",
          title: isHi
            ? "बैठने या लेटने से धीरे उठें और पर्याप्त पानी पिएं"
            : "Stand up slowly from sitting or lying positions and stay hydrated",
          completed: false,
        },
        {
          id: "t-3",
          category: isHi ? "डॉक्टर से क्या बात करें" : "What to discuss with a doctor",
          title: isHi
            ? "3 सप्ताह की थकान और खड़े होने पर चक्कर आने की जानकारी साझा करें"
            : "Mention 3-week fatigue duration and standing dizziness",
          completed: false,
        },
        {
          id: "t-4",
          category: isHi ? "क्या मॉनिटर करें" : "What to monitor",
          title: isHi
            ? "ऊर्जा स्तर, पानी का सेवन और चक्कर के नए एपिसोड नोट करें"
            : "Track energy levels, water intake, and any new dizziness episodes",
          completed: false,
        },
        {
          id: "t-5",
          category: isHi ? "तुरंत मदद कब लें" : "When to seek additional help",
          title: isHi
            ? "सीने में दर्द, बेहोशी या सांस की तकलीफ होने पर तुरंत 112 पर कॉल करें"
            : "Call 112 immediately if chest pain, fainting, or breathlessness occurs",
          completed: false,
        },
      ],
    };

    return { assessment, actionPlan };
  }

  if (scenarioKey === "abdominal_discomfort") {
    const citations = retrieveCitations(["abdominal", "stomach", "self_care"], 2);
    const isHi = language === "hi";
    const assessment: AssessmentResult = {
      urgency_tier: "GREEN",
      recommended_timeframe: isHi
        ? "घरेलू देखभाल और 72 घंटे में दोबारा जांच"
        : "Self-care & monitor; reassess in 72 hours",
      recommended_specialty: isHi
        ? "जनरल फिजिशियन (यदि लक्षण बने रहें)"
        : "General Physician (if symptoms persist)",
      summary: isHi
        ? "बिना किसी गंभीर चेतावनी संकेत के हल्की पेट की जलन में हल्का भोजन और पर्याप्त पानी मदद कर सकता है। 3 दिन से ज्यादा रहने या बढ़ने पर डॉक्टर से मिलें।"
        : "Mild upper stomach discomfort without red-flag signs can usually be monitored with light meals and hydration. Consult a General Physician if it persists beyond 3 days or worsens.",
      reasoning: isHi
        ? "तेज दर्द, तेज बुखार, लगातार उल्टी या खून आने की सूचना नहीं मिली है।"
        : "No severe sharp pain, high fever, persistent vomiting, or bleeding was reported.",
      possible_explanations: isHi
        ? ["खानपान से जुड़ी एसिडिटी या हल्का अपच", "मसालेदार भोजन के बाद अस्थायी पेट की जलन"]
        : ["Dietary acidity or mild indigestion", "Temporary gastric irritation after spicy or heavy meals"],
      escalation_guidance: isHi
        ? "तेज दर्द, तेज बुखार, लगातार उल्टी या खून दिखे तो तुरंत चिकित्सा सहायता लें।"
        : "Seek urgent care if you develop severe pain, high fever, persistent vomiting, or blood.",
      citations,
    };

    const actionPlan: ActionPlan = {
      id: "plan-abdo-1",
      reassess_date: "2026-12-15",
      tasks: [
        {
          id: "t-abdo-1",
          category: isHi ? "आगे क्या करें" : "What to do next",
          title: isHi
            ? "48 घंटे तक हल्का, कम मसालेदार भोजन लें और पानी पिएं"
            : "Eat small, bland meals and avoid spicy/fried foods for 48 hours",
          completed: false,
        },
        {
          id: "t-abdo-2",
          category: isHi ? "क्या मॉनिटर करें" : "What to monitor",
          title: isHi
            ? "ध्यान दें कि क्या जलन बढ़ रही है या नींद प्रभावित हो रही है"
            : "Note if discomfort worsens or disturbs sleep",
          completed: false,
        },
        {
          id: "t-abdo-3",
          category: isHi ? "कब दोबारा जांच करें" : "When to reassess",
          title: isHi
            ? "15 Dec 2026 को स्थिति जांचें या आराम न मिलने पर GP से मिलें"
            : "Reassess on 15 Dec 2026 or book a GP if unresolved",
          completed: false,
        },
      ],
    };

    return { assessment, actionPlan };
  }

  // Scenario D: UNCERTAIN fallback
  const isHi = language === "hi";
  const assessment: AssessmentResult = {
    urgency_tier: "UNCERTAIN",
    recommended_timeframe: isHi
      ? "मानव स्वास्थ्य विशेषज्ञ से बात करें"
      : "Connect with a human healthcare professional",
    recommended_specialty: isHi
      ? "जनरल फिजिशियन / नर्स हेल्पलाइन"
      : "General Physician / Nurse Helpline",
    summary: isHi
      ? "CarePilot इस विवरण का विश्वसनीय आकलन नहीं कर सकता। अंदाजा लगाने के बजाय, हम योग्य डॉक्टर या टेली-हेल्पलाइन से सीधे बात करने की सलाह देते हैं।"
      : "CarePilot cannot reliably assess this description. To avoid guessing, we recommend speaking directly with a qualified healthcare professional or tele-helpline.",
    reasoning: isHi
      ? "दी गई जानकारी स्पष्ट नहीं है या समीक्षा किए गए प्रोटोटाइप परिदृश्यों से बाहर है।"
      : "The reported information is outside CarePilot's reviewed prototype scenarios or too ambiguous.",
    possible_explanations: [],
    escalation_guidance: isHi
      ? "यदि आप बहुत अस्वस्थ या असुरक्षित महसूस करें, तो तुरंत 112 पर कॉल करें।"
      : "If you feel acutely unwell or unsafe, call 112 immediately.",
    citations: [],
  };

  const actionPlan: ActionPlan = {
    id: "plan-uncertain-1",
    reassess_date: "2026-12-14",
    tasks: [
      {
        id: "t-unc-1",
        category: isHi ? "आगे क्या करें" : "What to do next",
        title: isHi
          ? "जनरल फिजिशियन या सत्यापित टेली-हेल्पलाइन से बात करें"
          : "Speak with a General Physician or verified tele-helpline",
        completed: false,
      },
      {
        id: "t-unc-2",
        category: isHi ? "डॉक्टर से क्या बात करें" : "What to discuss with a doctor",
        title: isHi
          ? "बताएं कि लक्षण कब शुरू हुए और दैनिक जीवन को कैसे प्रभावित करते हैं"
          : "Share when symptoms started and how they affect daily routine",
        completed: false,
      },
    ],
  };

  return { assessment, actionPlan };
}
