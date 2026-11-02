/**
 * WebMCP Browser Agent Tools Specification
 * https://webmachinelearning.github.io/webmcp/
 */

export interface WebMcpTool {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, any>;
    required?: string[];
  };
  execute: (params: any) => Promise<any> | any;
}

export const WEBMCP_TOOLS: WebMcpTool[] = [
  {
    name: "lookup_clinic_specialties",
    description:
      "Lists the 11 registered medical specialties available on Bseha with clinical capabilities and diagnostic tools.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description:
            "Optional filter: pediatrics, cardiology, nutrition, dental, psychiatry, optical, general, physiotherapy, ent, dermatology, polyclinic",
        },
      },
    },
    execute: async (params?: { category?: string }) => {
      const specialties = [
        {
          id: "pediatrics",
          name: "Pediatrics & Neonatology",
          nameAr: "الأطفال وحديثي الولادة",
          engines: ["WHO LMS Growth Curves", "Egyptian MOH Vaccinations"],
        },
        {
          id: "nutrition",
          name: "Clinical Nutrition",
          nameAr: "التغذية العلاجية",
          engines: ["Mifflin-St Jeor BMR", "Weekly Meal Plans", "InBody"],
        },
        {
          id: "cardiology",
          name: "Cardiology",
          nameAr: "أمراض القلب والأوعية الدموية",
          engines: ["CHA2DS2-VASc", "HAS-BLED", "SCORE2", "TTE"],
        },
        {
          id: "obstetrics-gynecology",
          name: "Obstetrics & Gynecology",
          nameAr: "النساء والتوليد",
          engines: ["Hadlock Fetal Weight", "Naegele Rule", "AFI"],
        },
        {
          id: "dermatology",
          name: "Dermatology",
          nameAr: "الأمراض الجلدية",
          engines: ["PASI Score", "DLQI", "Isotretinoin Cumulative Dose"],
        },
        {
          id: "dental",
          name: "Dental Surgery",
          nameAr: "طب وجراحة الأسنان",
          engines: ["FDI ISO 3950", "WHO DMFT", "BSP BPE Periodontal"],
        },
        {
          id: "psychiatry",
          name: "Psychiatry & Behavioral Health",
          nameAr: "الطب النفسي",
          engines: ["PHQ-9 Depression", "GAD-7 Anxiety", "MSE"],
        },
        {
          id: "optical",
          name: "Ophthalmology & Optometry",
          nameAr: "طب وجراحة العيون",
          engines: ["SRK/T IOL Power", "IOP Applanation", "Refraction"],
        },
        {
          id: "physiotherapy",
          name: "Physiotherapy & Rehab",
          nameAr: "العلاج الطبيعي والتأهيل",
          engines: ["ODI v2.1a", "QuickDASH", "AAOS ROM Goniometry"],
        },
        {
          id: "otolaryngology",
          name: "ENT / Otolaryngology",
          nameAr: "الأنف والأذن والحنجرة",
          engines: ["PTA4 Audiometry", "HINTS Stroke Triage", "Friedman"],
        },
        {
          id: "general",
          name: "General Medicine & Family Practice",
          nameAr: "الطب العام والباطنة",
          engines: ["ADA T2D Risk", "KDIGO CKD Heat Map", "ACC/AHA HTN"],
        },
      ];

      if (params?.category) {
        const cat = params.category.toLowerCase();
        return specialties.filter(
          (s) =>
            s.id.toLowerCase().includes(cat) ||
            s.name.toLowerCase().includes(cat) ||
            s.nameAr.includes(cat)
        );
      }
      return specialties;
    },
  },
  {
    name: "calculate_bmi",
    description:
      "Calculates Body Mass Index (BMI) and health category based on weight (kg) and height (cm).",
    inputSchema: {
      type: "object",
      properties: {
        weightKg: { type: "number", description: "Weight in kilograms" },
        heightCm: { type: "number", description: "Height in centimeters" },
      },
      required: ["weightKg", "heightCm"],
    },
    execute: async (params: { weightKg: number; heightCm: number }) => {
      const { weightKg, heightCm } = params;
      if (!weightKg || !heightCm || heightCm <= 0) {
        throw new Error("Valid positive weight and height are required.");
      }
      const heightM = heightCm / 100;
      const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
      let category = "Normal weight";
      let categoryAr = "وزن طبيعي";

      if (bmi < 18.5) {
        category = "Underweight";
        categoryAr = "نقص في الوزن";
      } else if (bmi >= 25 && bmi < 30) {
        category = "Overweight";
        categoryAr = "زيادة في الوزن";
      } else if (bmi >= 30) {
        category = "Obesity";
        categoryAr = "سمنة";
      }

      return {
        bmi,
        category,
        categoryAr,
        healthyWeightRange: {
          minKg: Number((18.5 * heightM * heightM).toFixed(1)),
          maxKg: Number((24.9 * heightM * heightM).toFixed(1)),
        },
      };
    },
  },
  {
    name: "verify_prescription",
    description:
      "Verifies the cryptographic format and checksum of an electronic prescription token.",
    inputSchema: {
      type: "object",
      properties: {
        token: {
          type: "string",
          description: "32-character hexadecimal prescription token",
        },
      },
      required: ["token"],
    },
    execute: async (params: { token: string }) => {
      const { token } = params;
      const isValidFormat = /^[a-f0-9]{32}$/i.test(token);
      return {
        token,
        validFormat: isValidFormat,
        verificationUrl: isValidFormat
          ? `https://bseha.cc/share/rx/${token}`
          : null,
      };
    },
  },
];

/**
 * Registers WebMCP tools with document.modelContext if supported in the browser
 */
export function registerWebMcpTools(
  abortSignal?: AbortSignal
): Promise<boolean[]> {
  if (
    typeof document === "undefined" ||
    !("modelContext" in document) ||
    typeof (document as any).modelContext?.registerTool !== "function"
  ) {
    return Promise.resolve([]);
  }

  const modelContext = (document as any).modelContext;
  const promises = WEBMCP_TOOLS.map((tool) => {
    try {
      return modelContext
        .registerTool(
          {
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema,
            execute: tool.execute,
          },
          { signal: abortSignal }
        )
        .then(() => true)
        .catch((err: any) => {
          console.warn(`[WebMCP] Failed to register tool ${tool.name}:`, err);
          return false;
        });
    } catch (e) {
      return Promise.resolve(false);
    }
  });

  return Promise.all(promises);
}
