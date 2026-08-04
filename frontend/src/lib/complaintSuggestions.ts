import type { Medicine } from "@/lib/medicines"

export interface ComplaintSuggestion {
  assessment: string
  remarks: string
  medicineKeywords: string[]
  quantity: number
}

interface ComplaintRule {
  keywords: string[]
  suggestion: ComplaintSuggestion
}

const COMPLAINT_RULES: ComplaintRule[] = [
  {
    keywords: ["headache", "migraine", "fever", "body ache", "body pain", "chills"],
    suggestion: {
      assessment: "Reports headache/fever. Vital signs stable, no acute distress noted.",
      remarks: "Advised rest and hydration.",
      medicineKeywords: ["paracetamol"],
      quantity: 1,
    },
  },
  {
    keywords: ["allerg", "itch", "rash", "hives", "sneezing", "runny nose"],
    suggestion: {
      assessment: "Signs consistent with mild allergic reaction.",
      remarks: "Advised to monitor for worsening symptoms and return if breathing is affected.",
      medicineKeywords: ["cetirizine"],
      quantity: 1,
    },
  },
  {
    keywords: [
      "diarrhea",
      "diarrhoea",
      "loose bowel",
      "lbm",
      "stomach ache",
      "stomach pain",
      "upset stomach",
    ],
    suggestion: {
      assessment: "Reports diarrhea/stomach upset. Advised on hydration.",
      remarks: "Advised oral rehydration and bland diet; return if symptoms persist beyond 2 days.",
      medicineKeywords: ["loperamide", "oral rehydration"],
      quantity: 1,
    },
  },
  {
    keywords: ["wound", "cut", "scrape", "laceration", "bleeding", "injury"],
    suggestion: {
      assessment: "Minor wound noted; cleaned and dressed.",
      remarks: "Wound cleaned with antiseptic and dressed. Advised to keep the area dry.",
      medicineKeywords: ["povidone", "band-aid", "band aid"],
      quantity: 1,
    },
  },
  {
    keywords: ["sprain", "muscle pain", "back pain", "joint pain", "strain"],
    suggestion: {
      assessment: "Reports musculoskeletal pain/strain.",
      remarks: "Advised rest, cold compress, and to return if pain worsens or persists.",
      medicineKeywords: ["ibuprofen"],
      quantity: 1,
    },
  },
]

export function getComplaintSuggestion(complaint: string): ComplaintSuggestion | null {
  const normalized = complaint.trim().toLowerCase()
  if (!normalized) return null

  const rule = COMPLAINT_RULES.find((rule) =>
    rule.keywords.some((keyword) => normalized.includes(keyword))
  )
  return rule?.suggestion ?? null
}

export function findSuggestedMedicine(
  medicines: Medicine[],
  keywords: string[]
): Medicine | null {
  for (const keyword of keywords) {
    const match = medicines.find(
      (medicine) =>
        medicine.stock > 0 && !medicine.isExpired && medicine.name.toLowerCase().includes(keyword)
    )
    if (match) return match
  }
  return null
}
