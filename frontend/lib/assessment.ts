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

  if (scenarioKey === "chest_pain_clarification") {
    const citations = retrieveCitations(["chest", "gp", "red_flags"], 3);
    const isHi = language === "hi";
    const assessment: AssessmentResult = {
      urgency_tier: "AMBER",
      recommended_timeframe: isHi ? "24–48 घंटे के भीतर" : "Within 24–48 hours",
      recommended_specialty: isHi ? "जनरल फिजिशियन (General Physician)" : "General Physician",
      summary: isHi
        ? "आपके जवाबों के आधार पर (ठंडा पसीना, सांस की तकलीफ या फैलता हुआ दर्द नहीं है), यह व्यायाम से मांसपेशियों में खिंचाव या एसिडिटी जैसा कारण हो सकता है। फिर भी, 24–48 घंटे में जनरल फिजिशियन से जांच कराना सुरक्षित रहेगा।"
        : "Based on your answers (no cold sweat, breathlessness, or radiating pain), this may be musculoskeletal soreness after exercise or mild acidity. A General Physician review within 24–48 hours is still recommended to confirm safely.",
      reasoning: isHi
        ? "आपातकालीन लक्षण (पसीना, सांस फूलना, बेहोशी, बांह/जबड़े में दर्द) नहीं बताए गए हैं। हालांकि सीने से जुड़े किसी भी लक्षण की जांच डॉक्टर द्वारा करना उचित होता है।"
        : "No immediate cardiac red flags (cold sweat, shortness of breath, radiating pain, or fainting) were reported during clarification. A doctor can examine the chest wall and rule out non-muscular causes.",
      possible_explanations: isHi
        ? [
            "व्यायाम या भारी काम के बाद मांसपेशियों में खिंचाव (Musculoskeletal strain)",
            "हल्की एसिडिटी या गैस्ट्रोइसोफेगल रिफ्लक्स",
            "अन्य कारण जिन्हें डॉक्टर की शारीरिक जांच से स्पष्ट किया जा सकता है",
          ]
        : [
            "Exercise-related chest wall / pectoral muscle strain",
            "Mild acid reflux or upper GI irritation",
            "Other non-emergent causes best confirmed by a brief clinical exam",
          ],
      escalation_guidance: isHi
        ? "यदि आराम करने पर भी दर्द बढ़े, ठंडा पसीना आए, सांस फूले, या दर्द बांह/जबड़े में फैले, तो तुरंत 112 पर कॉल करें।"
        : "Call 112 immediately if the pain worsens at rest, becomes tight/crushing, or if you develop sweating, shortness of breath, dizziness, or arm/jaw pain.",
      citations,
    };

    const actionPlan: ActionPlan = {
      id: "plan-chest-clarified-1",
      reassess_date: "2026-12-15",
      tasks: [
        {
          id: "t-cc-1",
          category: isHi ? "आगे क्या करें" : "What to do next",
          title: isHi
            ? "भारी व्यायाम रोकें और 24–48 घंटे में जनरल फिजिशियन से मिलें"
            : "Pause heavy exercise and consult a General Physician within 24–48 hours",
          completed: false,
        },
        {
          id: "t-cc-2",
          category: isHi ? "लक्षण निगरानी" : "Symptom monitoring",
          title: isHi
            ? "आराम के बाद दर्द में बदलाव नोट करें; बढ़ने पर तुरंत 112 पर कॉल करें"
            : "Monitor if rest eases soreness; seek urgent 112 care if any red flags appear",
          completed: false,
        },
      ],
    };

    return { assessment, actionPlan };
  }

  if (scenarioKey === "headache") {
    const citations = retrieveCitations(["headache", "gp", "red_flags"], 3);
    const isHi = language === "hi";
    const durLower = (_facts.duration || "").toLowerCase();
    const isLonger = durLower.includes("week") || durLower.includes("daily") || durLower.includes("more than");
    const assessment: AssessmentResult = {
      urgency_tier: isLonger ? "AMBER" : "GREEN",
      recommended_timeframe: isLonger
        ? isHi
          ? "72 घंटे के भीतर"
          : "Within 72 hours"
        : isHi
          ? "आराम व निगरानी · बढ़ने पर डॉक्टर से मिलें"
          : "Self-care & monitor · GP if persisting >48h",
      recommended_specialty: isHi ? "जनरल फिजिशियन (General Physician)" : "General Physician",
      summary: isHi
        ? isLonger
          ? "सिरदर्द लगातार या एक सप्ताह से अधिक समय से होने पर 72 घंटे के भीतर जनरल फिजिशियन से जांच कराना उचित है। यह कोई मेडिकल डायग्नोसिस नहीं है।"
          : "गंभीर लक्षण (अचानक बहुत तेज दर्द, गर्दन में अकड़न, धुंधला दिखना) न होने पर यह तनाव, नींद की कमी या पानी की कमी से सामान्य सिरदर्द हो सकता है। आराम और पानी का सेवन करें; 48 घंटे में ठीक न हो तो डॉक्टर से मिलें।"
        : isLonger
          ? "Because your headache has been persistent or recurring, scheduling a routine General Physician consultation within 72 hours is recommended. This is not a diagnosis."
          : "With no severe warning signs reported, this may be a common tension, dehydration, or screen-fatigue headache. Rest and hydrate; consult a General Physician if it lasts beyond 48 hours or keeps returning.",
      reasoning: isHi
        ? "गंभीर आपातकालीन लक्षण (अचानक अत्यधिक दर्द, गर्दन अकड़न, तेज बुखार, भ्रम) नहीं बताए गए हैं। अवधि और ट्रिगर पैटर्न के आधार पर यह सलाह दी गई है।"
        : "No acute neurological red flags (thunderclap onset, stiff neck, high fever, vision loss, or confusion) were reported. Guidance is based on duration and common trigger patterns.",
      possible_explanations: isHi
        ? [
            "तनाव, नींद की कमी या लंबे स्क्रीन टाइम से सिरदर्द (Tension headache)",
            "पानी की कमी या समय पर भोजन न करने से सिरदर्द",
            "माइग्रेन या आंखों पर जोर (लगातार होने पर डॉक्टर से जांच)",
          ]
        : [
            "Tension-type headache (often linked to stress, poor sleep, or screen fatigue)",
            "Dehydration or skipped meals",
            "Migraine or eye strain (worth checking with a doctor if recurring)",
          ],
      escalation_guidance: isHi
        ? "यदि अचानक अब तक का सबसे तेज सिरदर्द हो, गर्दन अकड़े, तेज बुखार आए, धुंधला दिखे या बोलने/चलने में दिक्कत हो, तो तुरंत 112 पर कॉल करें।"
        : "Call 112 immediately for a sudden worst-ever headache, stiff neck with fever, vision changes, confusion, weakness, or trouble speaking.",
      citations,
    };

    const actionPlan: ActionPlan = {
      id: "plan-headache-1",
      reassess_date: "2026-12-15",
      tasks: [
        {
          id: "t-ha-1",
          category: isHi ? "आगे क्या करें" : "What to do next",
          title: isHi
            ? "पर्याप्त पानी पिएं, स्क्रीन से ब्रेक लें और शांत कमरे में आराम करें"
            : "Hydrate well, take a break from screens, and rest in a quiet room",
          completed: false,
        },
        {
          id: "t-ha-2",
          category: isHi ? "डॉक्टर से कब मिलें" : "When to see a doctor",
          title: isHi
            ? "यदि दर्द 48 घंटे में कम न हो या बार-बार हो, तो जनरल फिजिशियन से परामर्श लें"
            : "Consult a General Physician if pain persists beyond 48 hours or keeps returning",
          completed: false,
        },
      ],
    };

    return { assessment, actionPlan };
  }

  if (scenarioKey === "general_symptom") {
    const citations = retrieveCitations(["gp", "fatigue", "red_flags"], 3);
    const isHi = language === "hi";
    const symptomSummary = _facts.symptoms.length > 0 ? _facts.symptoms.join(", ") : isHi ? "आपके लक्षण" : "your reported symptoms";
    const durLower = (_facts.duration || "").toLowerCase();
    const needsPromptReview = durLower.includes("5+") || durLower.includes("worse") || (_facts.associated_symptoms || []).some((s) => s.toLowerCase().includes("severe"));

    const assessment: AssessmentResult = {
      urgency_tier: needsPromptReview ? "AMBER" : "GREEN",
      recommended_timeframe: needsPromptReview
        ? isHi
          ? "24–72 घंटे के भीतर"
          : "Within 24–72 hours"
        : isHi
          ? "आराम व निगरानी · 48 घंटे में न सुधरे तो डॉक्टर से मिलें"
          : "Monitor & rest · See a GP if not improving in 48h",
      recommended_specialty: isHi ? "जनरल फिजिशियन (General Physician)" : "General Physician",
      summary: isHi
        ? `आपके द्वारा बताए गए लक्षण (${symptomSummary}) के आधार पर, गंभीर खतरे के संकेत नहीं मिले हैं। आराम करें और यदि लक्षण बने रहें या बढ़ें तो जनरल फिजिशियन से परामर्श लें। यह कोई मेडिकल डायग्नोसिस नहीं है।`
        : `Based on your answers for ${symptomSummary}, no immediate emergency red flags were flagged. Monitor your symptoms with rest/hydration and consult a General Physician if they persist or worsen. This is not a diagnosis.`,
      reasoning: isHi
        ? "गंभीर आपातकालीन लक्षण नहीं बताए गए हैं। अपनी स्थिति के अनुसार नजदीकी क्लिनिक या सरकारी PHC में जांच कराई जा सकती है।"
        : "Your intake answers did not indicate acute emergency warning signs. A General Physician can evaluate these symptoms safely in person or via teleconsultation.",
      possible_explanations: isHi
        ? [
            "सामान्य वायरल, थकान या अस्थायी शारीरिक असुविधा",
            "यदि लक्षण कई दिनों तक बने रहें, तो डॉक्टर की जांच से सही कारण पता चलेगा",
          ]
        : [
            "Common viral/self-limiting issue, fatigue, or mild strain",
            "Persistent or worsening symptoms are best evaluated by a General Physician",
          ],
      escalation_guidance: isHi
        ? "यदि तेज बुखार, सांस लेने में तकलीफ, सीने में दर्द, बेहोशी या बहुत तेज दर्द हो, तो तुरंत 112 पर कॉल करें।"
        : "Call 112 immediately if you develop high persistent fever, breathing difficulty, chest pain, fainting, or sudden severe pain.",
      citations,
    };

    const actionPlan: ActionPlan = {
      id: "plan-general-1",
      reassess_date: "2026-12-15",
      tasks: [
        {
          id: "t-gen-1",
          category: isHi ? "आगे क्या करें" : "What to do next",
          title: isHi
            ? "लक्षणों का समय और बदलाव नोट करें; पर्याप्त आराम व पानी लें"
            : "Rest, stay hydrated, and track any change in symptoms",
          completed: false,
        },
        {
          id: "t-gen-2",
          category: isHi ? "डॉक्टर से कब मिलें" : "When to see a doctor",
          title: isHi
            ? "यदि लक्षण 48 घंटे में बेहतर न हों तो नजदीकी जनरल फिजिशियन से मिलें"
            : "Visit a nearby General Physician if symptoms do not improve within 48 hours",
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
