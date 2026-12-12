export type LanguageCode = "en" | "hi";
export type ClinicLanguageCode = "en" | "hi" | "kn" | "ta";
export type UrgencyTier = "RED" | "AMBER" | "GREEN" | "UNCERTAIN";
export type ConsultationMode = "in_person" | "online" | "any";
export type SortByOption = "best" | "lowest_cost" | "nearest" | "earliest";

export type AppointmentStatus =
  | "Planned"
  | "Requested"
  | "Simulated Request"
  | "Attended"
  | "Missed"
  | "Cancelled"
  | "Rescheduled";

export type BarrierReason =
  | "too_expensive"
  | "no_time"
  | "clinic_unavailable"
  | "transportation"
  | "fear_anxiety"
  | "forgot"
  | "other";

export type ScenarioKey =
  | "fatigue_dizziness"
  | "chest_pain_emergency"
  | "abdominal_discomfort"
  | "missed_replan"
  | "unsupported_ambiguous";

export interface StructuredFacts {
  symptoms: string[];
  onset: string;
  duration: string;
  severity: string;
  frequency: string;
  modifiers: string[];
  associated_symptoms: string[];
  explicit_negatives: string[];
  medications: string[];
  medical_history: string[];
  unknowns: string[];
}

export interface ConversationTurn {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  question_id?: string;
  quick_replies?: string[];
  is_emergency_trigger?: boolean;
}

export interface AdaptiveQuestion {
  id: string;
  field: keyof StructuredFacts | string;
  text: string;
  quick_replies: string[];
}

export interface MedicalReference {
  document_id: string;
  title: string;
  publisher: string;
  section: string;
  source_url: string;
  last_reviewed_date: string;
  topic_tags: string[];
  passage_text: string;
}

export interface ActionPlanTask {
  id: string;
  category: string;
  title: string;
  completed: boolean;
}

export interface ActionPlan {
  id: string;
  reassess_date: string;
  tasks: ActionPlanTask[];
}

export interface AssessmentResult {
  urgency_tier: UrgencyTier;
  recommended_timeframe: string;
  recommended_specialty: string;
  summary: string;
  reasoning: string;
  possible_explanations: string[];
  escalation_guidance: string;
  citations: MedicalReference[];
}

export interface SafetyScreeningResult {
  is_emergency: boolean;
  matched_triggers: string[];
  helpline: string;
  guidance_en: string;
  guidance_hi: string;
}

export interface UserPreferences {
  max_budget_paise: number;
  preferred_after_hour: number;
  preferred_date: string;
  max_distance_km: number;
  preferred_language: ClinicLanguageCode;
  consultation_mode: ConsultationMode;
  location_label: string;
  scheme_preference?: string | null;
}

export interface ClinicSlot {
  label: string;
  hour: number;
}

export interface RawClinic {
  slug: string;
  name: string;
  facility_type: "government" | "private_clinic" | "teleconsultation" | "charitable";
  professional_type: string;
  specialties: string[];
  consultation_mode: "in_person" | "online";
  consultation_fee_paise: number;
  registration_fee_paise: number;
  estimated_travel_paise: number | null;
  excluded_expenses: string[];
  distance_km: number;
  area: string;
  address: string;
  open_hour: number;
  close_hour: number;
  hours_label: string;
  slots: ClinicSlot[];
  languages: ClinicLanguageCode[];
  average_rating: number;
  review_count: number;
  schemes_accepted: string[];
  is_synthetic: boolean;
  last_verified_date: string;
}

export interface CostBreakdown {
  consultation_fee_paise: number;
  registration_fee_paise: number;
  estimated_travel_paise: number | null;
  known_total_paise: number;
  known_total_inr: number;
  unknown_or_excluded_expenses: string[];
  last_verified_date: string;
  is_synthetic_estimate: boolean;
}

export interface ScoreBreakdown {
  cost: number;
  availability: number;
  proximity: number;
  quality: number;
  personal_fit: number;
}

export interface RankedClinic extends RawClinic {
  cost_breakdown: CostBreakdown;
  status: "compatible" | "ineligible";
  matching_slots?: ClinicSlot[];
  next_available_slot?: string;
  earliest_slot_hour?: number;
  adjusted_rating?: number;
  score?: number;
  score_breakdown?: ScoreBreakdown;
  recommendation_reason?: string;
  blocking_reasons?: string[];
}

export interface ClinicRankingResponse {
  compatible_options: RankedClinic[];
  alternative_options: RankedClinic[];
  ineligible_options: RankedClinic[];
  blocking_summary: string | null;
  blocking_counts: Record<string, number>;
}

export interface ReminderSettings {
  id: string;
  channel: "in_app" | "calendar" | "whatsapp_demo";
  scheduled_for: string;
  status: "Scheduled (Demo)" | "Sent (Demo)" | "Acknowledged";
}

export interface VisitPlan {
  id: string;
  clinic_slug: string;
  clinic_name: string;
  clinic_address: string;
  consultation_mode: "in_person" | "online";
  scheduled_date: string;
  scheduled_time: string;
  estimated_fee_paise: number;
  status: AppointmentStatus;
  notes?: string;
  reminders: ReminderSettings[];
  is_simulated: boolean;
  created_at: string;
  updated_at: string;
}

export interface FollowUpOutcome {
  id: string;
  visit_plan_id: string;
  outcome_status: "attended" | "missed" | "symptoms_changed" | "reschedule";
  barrier_reason?: BarrierReason | null;
  details?: string;
  next_action: string;
  recommendation_message: string;
  suggested_preference_updates: Partial<UserPreferences>;
  requires_resafety: boolean;
  recorded_at: string;
}

export interface HandoffSummaryData {
  patient_name: string;
  age_label: string;
  chief_complaint: string;
  duration: string;
  onset: string;
  severity: string;
  symptoms: string[];
  explicit_negatives: string[];
  unknowns: string[];
  medications: string[];
  questions_for_doctor: string[];
  additional_notes: string;
  urgency_tier?: UrgencyTier;
  generated_at: string;
}

export interface TimelineEntry {
  id: string;
  type: "symptom" | "assessment" | "plan" | "appointment" | "follow_up" | "emergency";
  title: string;
  description: string;
  timestamp: string;
  badge?: string;
}

export interface NavigationSession {
  id: string;
  scenario_key: string | null;
  language: LanguageCode;
  status: "active" | "emergency_blocked" | "assessed" | "completed";
  turns: ConversationTurn[];
  facts: StructuredFacts;
  asked_question_ids: string[];
  current_question: AdaptiveQuestion | null;
  assessment: AssessmentResult | null;
  action_plan: ActionPlan | null;
  safety_result: SafetyScreeningResult | null;
  created_at: string;
  updated_at: string;
}
