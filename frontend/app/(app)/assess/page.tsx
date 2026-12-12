"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Send, Mic, MicOff, RotateCcw, Sparkles } from "lucide-react";
import { AssessmentResultPanel } from "@/components/assessment/AssessmentResultPanel";
import { FactsDrawer } from "@/components/chat/FactsDrawer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useDictionary } from "@/hooks/useDictionary";
import { useVoiceRecognition } from "@/hooks/useVoiceRecognition";
import { useCarePilotStore } from "@/store/useCarePilotStore";

export default function AssessPage() {
  const router = useRouter();
  const { language, t } = useDictionary();

  const session = useCarePilotStore((s) => s.session);
  const startNewSession = useCarePilotStore((s) => s.startNewSession);
  const submitUserMessage = useCarePilotStore((s) => s.submitUserMessage);
  const updateFacts = useCarePilotStore((s) => s.updateFacts);
  const toggleActionTask = useCarePilotStore((s) => s.toggleActionTask);

  const [inputText, setInputText] = React.useState("");
  const [voiceNotice, setVoiceNotice] = React.useState<string | null>(null);
  const chatEndRef = React.useRef<HTMLDivElement | null>(null);

  const voice = useVoiceRecognition(language);

  React.useEffect(() => {
    if (!session) {
      startNewSession();
    }
  }, [session, startNewSession]);

  React.useEffect(() => {
    if (session?.status === "emergency_blocked") {
      router.replace("/emergency");
    }
  }, [session?.status, router]);

  React.useEffect(() => {
    if (voice.transcript) {
      setInputText(voice.transcript);
      setVoiceNotice(t.assess.transcriptConfirm);
    }
  }, [voice.transcript, t.assess.transcriptConfirm]);

  React.useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session?.turns.length]);

  const handleSend = (textToSend?: string) => {
    const finalMsg = (textToSend ?? inputText).trim();
    if (!finalMsg) return;

    const result = submitUserMessage(finalMsg);
    setInputText("");
    setVoiceNotice(null);
    voice.clearTranscript();

    if (result.isEmergency) {
      router.push("/emergency");
    }
  };

  const handleMicToggle = () => {
    if (!voice.supported) {
      setVoiceNotice(t.assess.micUnsupported);
      return;
    }
    if (voice.listening) {
      voice.stopListening();
    } else {
      setVoiceNotice(null);
      voice.startListening();
    }
  };

  const maxQuestions = 6;
  const askedCount = session?.asked_question_ids.length ?? 0;
  const currentCount = session?.current_question ? askedCount + 1 : askedCount;
  const progressPct = session?.assessment
    ? 100
    : Math.min(90, Math.round((currentCount / maxQuestions) * 100));

  const quickReplies = session?.current_question?.quick_replies ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text">{t.assess.title}</h1>
          <p className="mt-1 text-sm text-text-secondary">{t.assess.subtitle}</p>
        </div>
        <Button variant="outline" size="sm" onClick={startNewSession}>
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{t.dashboard.newSession}</span>
        </Button>
      </div>

      {/* Progress bar */}
      <div className="rounded-xl border border-border bg-surface p-3.5">
        <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
          <span>{t.assess.progressLabel}</span>
          <span>
            {session?.assessment
              ? "100%"
              : t.assess.questionCount
                  .replace("{current}", String(Math.max(1, currentCount)))
                  .replace("{max}", String(maxQuestions))}
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-bg">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Conversation & Result Column */}
        <div className="space-y-5 lg:col-span-8">
          <Card className="p-4 sm:p-5">
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {(session?.turns ?? []).map((turn) => (
                <div
                  key={turn.id}
                  className={`flex ${
                    turn.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      turn.role === "user"
                        ? "bg-primary text-white"
                        : "border border-border bg-bg text-text"
                    }`}
                  >
                    {turn.content}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Quick replies + Not sure */}
            {!session?.assessment && session?.status !== "emergency_blocked" && (
              <div className="mt-4 border-t border-border pt-4">
                {quickReplies.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    {quickReplies.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleSend(chip)}
                        className="min-h-[40px] rounded-full border border-border bg-teal-light/50 px-3.5 py-1.5 text-xs font-semibold text-primary-dark transition-colors hover:bg-teal-light"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                {session?.turns.length === 1 && (
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      Try typing or click sample:
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleSend(
                          "I have been feeling extremely tired for the last three weeks and occasionally feel dizzy when I stand up."
                        )
                      }
                      className="min-h-[36px] rounded-lg border border-border bg-bg px-2.5 text-xs font-medium text-text hover:bg-teal-light/50"
                    >
                      Fatigue & dizziness (3 wks)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleSend(
                          "Mujhe pichle 3 hafte se bahut thakan lag rahi hai aur kabhi kabhi khade hone par chakkar aata hai."
                        )
                      }
                      className="min-h-[36px] rounded-lg border border-border bg-bg px-2.5 text-xs font-medium text-text hover:bg-teal-light/50"
                    >
                      Hinglish sample
                    </button>
                  </div>
                )}

                {(voiceNotice || voice.error) && (
                  <div className="mb-2.5 rounded-lg border border-border bg-amber-soft px-3 py-2 text-xs text-amber">
                    {voice.error || voiceNotice}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={handleMicToggle}
                    aria-label={voice.listening ? t.assess.micStop : t.assess.micStart}
                    title={voice.listening ? t.assess.micStop : t.assess.micStart}
                    className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      voice.listening
                        ? "border-red bg-red-soft text-red"
                        : "border-border bg-bg text-text hover:bg-teal-light"
                    }`}
                  >
                    {voice.listening ? (
                      <MicOff className="h-5 w-5" />
                    ) : (
                      <Mic className="h-5 w-5" />
                    )}
                  </button>

                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={t.assess.inputPlaceholder}
                    className="min-h-[44px] flex-1 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-text placeholder:text-text-secondary"
                  />

                  <Button type="submit" disabled={!inputText.trim()}>
                    <Send className="h-4 w-4" />
                    <span className="hidden sm:inline">{t.assess.send}</span>
                  </Button>
                </form>

                {session?.current_question && (
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSend("Not sure")}
                      className="text-xs font-semibold text-text-secondary underline hover:text-text"
                    >
                      {t.common.notSure}
                    </button>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Assessment Output */}
          {session?.assessment && (
            <AssessmentResultPanel
              assessment={session.assessment}
              actionPlan={session.action_plan}
              onToggleTask={toggleActionTask}
            />
          )}
        </div>

        {/* Editable Extracted Facts Column */}
        <div className="lg:col-span-4">
          {session?.facts ? (
            <FactsDrawer facts={session.facts} onSave={updateFacts} />
          ) : (
            <Card>
              <Badge variant="neutral">Loading facts...</Badge>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
