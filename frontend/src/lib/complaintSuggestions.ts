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
  {
    keywords: ["cough", "cold", "flu", "sore throat", "throat pain", "colds"],
    suggestion: {
      assessment: "Mild upper respiratory / pharyngeal symptoms noted, no acute distress.",
      remarks: "Advised warm fluids and rest; antibiotic given for suspected bacterial pharyngitis.",
      medicineKeywords: ["amoxicillin"],
      quantity: 3,
    },
  },
  {
    keywords: ["eye irritation", "eye pain", "red eye", "eye redness", "itchy eye"],
    suggestion: {
      assessment: "Mild conjunctival redness noted, no discharge.",
      remarks: "Advised to avoid rubbing the eyes and to recheck if symptoms persist.",
      medicineKeywords: [],
      quantity: 1,
    },
  },
  {
    keywords: ["burn", "scald"],
    suggestion: {
      assessment: "First-degree burn noted, localized redness, no blistering observed.",
      remarks: "Area cooled with water and dressed; advised to monitor for infection.",
      medicineKeywords: ["povidone", "band-aid", "band aid"],
      quantity: 1,
    },
  },
  {
    keywords: ["toothache", "tooth pain", "dental pain"],
    suggestion: {
      assessment: "Reports dental pain, no visible facial swelling.",
      remarks: "Advised pain relief and to seek dental consultation.",
      medicineKeywords: ["paracetamol", "ibuprofen"],
      quantity: 1,
    },
  },
  {
    keywords: ["dizziness", "dizzy", "fatigue", "weakness", "lightheaded"],
    suggestion: {
      assessment: "Reports dizziness/fatigue. Vital signs stable, no acute distress noted.",
      remarks: "Advised rest, hydration, and to eat before returning to duty; recheck if symptoms persist.",
      medicineKeywords: [],
      quantity: 1,
    },
  },
  {
    keywords: ["insect bite", "bee sting", "bug bite", "mosquito bite"],
    suggestion: {
      assessment: "Localized insect bite/sting reaction noted, no signs of systemic reaction.",
      remarks: "Cleaned area and applied cold compress; monitor for spreading redness or swelling.",
      medicineKeywords: ["cetirizine"],
      quantity: 1,
    },
  },
  {
    keywords: ["nosebleed", "nose bleed", "epistaxis"],
    suggestion: {
      assessment: "Anterior nosebleed, bleeding controlled with direct pressure.",
      remarks: "Advised to avoid nose-blowing for several hours; return if bleeding recurs.",
      medicineKeywords: [],
      quantity: 1,
    },
  },
  {
    keywords: ["menstrual", "cramps", "period pain", "dysmenorrhea"],
    suggestion: {
      assessment: "Reports menstrual cramps, vital signs stable.",
      remarks: "Advised rest and warm compress.",
      medicineKeywords: ["ibuprofen"],
      quantity: 1,
    },
  },
]

/**
 * A multi-word keyword ("sore throat") matches if all of its words appear
 * anywhere in the complaint, in any order — so "throat feels sore" and
 * "sore  throat" (stray whitespace) both still match "sore throat".
 */
function matchesKeyword(normalizedComplaint: string, keyword: string): boolean {
  const words = keyword.split(" ")
  if (words.length === 1) return normalizedComplaint.includes(keyword)
  return words.every((word) => normalizedComplaint.includes(word))
}

export function getComplaintSuggestion(complaint: string): ComplaintSuggestion | null {
  const normalized = complaint.trim().toLowerCase().replace(/\s+/g, " ")
  if (!normalized) return null

  const rule = COMPLAINT_RULES.find((rule) =>
    rule.keywords.some((keyword) => matchesKeyword(normalized, keyword))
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
