"use client";

import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { HandoffSummaryData } from "@/types";

const styles = StyleSheet.create({
  page: {
    padding: 28,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#142126",
    backgroundColor: "#FFFFFF",
  },
  header: {
    borderBottomWidth: 1.5,
    borderBottomColor: "#087F73",
    paddingBottom: 10,
    marginBottom: 12,
  },
  brand: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#065F56",
  },
  subtitle: {
    fontSize: 9,
    color: "#53636A",
    marginTop: 2,
  },
  disclaimerBox: {
    backgroundColor: "#E8F5F1",
    borderWidth: 1,
    borderColor: "#DDE6E3",
    padding: 8,
    borderRadius: 4,
    marginBottom: 12,
  },
  disclaimerText: {
    fontSize: 8.5,
    color: "#065F56",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  col: {
    width: "48%",
  },
  section: {
    marginBottom: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: "#DDE6E3",
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#065F56",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  bodyText: {
    fontSize: 9.5,
    lineHeight: 1.4,
    color: "#142126",
  },
  footer: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#DDE6E3",
    paddingTop: 8,
    fontSize: 8,
    color: "#53636A",
  },
});

export function HandoffPdfDocument({ data }: { data: HandoffSummaryData }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>CarePilot — Doctor Handoff Summary (60-Second Brief)</Text>
          <Text style={styles.subtitle}>
            Patient-Reported Pre-Visit Summary · Demo / Sample Data · Generated {data.generated_at}
          </Text>
        </View>

        <View style={styles.disclaimerBox}>
          <Text style={styles.disclaimerText}>
            NON-CLINICAL NOTICE: Prepared solely from patient-reported facts to save consultation time.
            Contains zero AI diagnoses, prescriptions, or treatment decisions.
          </Text>
        </View>

        <View style={styles.row}>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Patient</Text>
            <Text style={styles.bodyText}>
              {data.patient_name} ({data.age_label})
            </Text>
          </View>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Urgency Navigation Tier</Text>
            <Text style={styles.bodyText}>{data.urgency_tier ?? "Not assessed"}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Chief Reason for Visit</Text>
          <Text style={styles.bodyText}>{data.chief_complaint}</Text>
          <Text style={styles.bodyText}>
            Duration: {data.duration} | Onset: {data.onset} | Severity: {data.severity}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reported Symptoms</Text>
          <Text style={styles.bodyText}>
            {data.symptoms.length > 0 ? data.symptoms.join(", ") : "None specified"}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Explicitly Denied (Red-Flag Screening)</Text>
          <Text style={styles.bodyText}>
            {data.explicit_negatives.length > 0
              ? data.explicit_negatives.join(", ")
              : "None explicitly recorded"}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Medications & Unknowns</Text>
          <Text style={styles.bodyText}>
            Medications: {data.medications.length > 0 ? data.medications.join(", ") : "Not specified"}
          </Text>
          <Text style={styles.bodyText}>
            Marked Unsure / Unknown:{" "}
            {data.unknowns.length > 0 ? data.unknowns.join(", ") : "None"}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Questions for the Doctor</Text>
          {data.questions_for_doctor.map((q, idx) => (
            <Text key={idx} style={styles.bodyText}>
              • {q}
            </Text>
          ))}
        </View>

        {data.additional_notes ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Additional Patient Notes</Text>
            <Text style={styles.bodyText}>{data.additional_notes}</Text>
          </View>
        ) : null}

        <View style={styles.footer}>
          <Text>
            CarePilot Healthcare Navigator (Snow Code Prototype) — Synthetic non-clinical handoff document.
          </Text>
        </View>
      </Page>
    </Document>
  );
}
