/**
 * Otolaryngology (ENT) Clinical Service
 * Verified against WHO Grades of Hearing Impairment (2021) / ISO 8253-1,
 * and Kattah et al. 2009 (HINTS protocol in Acute Vestibular Syndrome - Stroke).
 */

import {
  AudiometryEarInput,
  AudiometryExamInput,
  EarAudiometryResult,
  AudiometryEvaluationResult,
  HearingImpairmentGrade,
  HintsExamInput,
  HintsEvaluationResult,
  TonsilGrade,
  TonsilEvaluationResult,
} from "./types";

/**
 * Evaluates pure tone audiometry for a single ear based on WHO (2021) thresholds.
 * Uses the 4-frequency pure-tone average (PTA4: 500 Hz, 1 kHz, 2 kHz, 4 kHz).
 */
export function calculateEarPTA(input: AudiometryEarInput): EarAudiometryResult {
  const frequencies = [input.hz500, input.hz1000, input.hz2000, input.hz4000];

  for (const db of frequencies) {
    if (typeof db !== "number" || isNaN(db) || db < -10 || db > 125) {
      throw new Error(`Invalid hearing threshold: ${db} dB HL. Valid range is -10 to 125 dB HL.`);
    }
  }

  const rawAverage = frequencies.reduce((acc, curr) => acc + curr, 0) / 4;
  const pta4Average = Math.round(rawAverage * 10) / 10;

  let grade: HearingImpairmentGrade = "normal";
  let gradeAr = "سمع طبيعي (أقل من 20 ديسيبل)";
  let gradeEn = "Normal hearing (<= 20 dB HL)";
  let recAr = "القدرة السمعية طبيعية ومثالية، لا توجد عوائق في المحادثات العادية أو في البيئات الصاخبة.";
  let recEn = "No impairment in quiet or noisy environments. Regular preventive checkups advised.";

  if (pta4Average > 95) {
    grade = "complete";
    gradeAr = "صمم تام / فقدان سمع كامل (> 95 ديسيبل)";
    gradeEn = "Complete hearing loss / Deafness (> 95 dB HL)";
    recAr = "فقدان سمع كامل، يتطلب تقييماً فورياً لزراعة القوقعة (Cochlear Implant) مع التأهيل التواصلي ولغة الإشارة.";
    recEn = "Candidate for cochlear implantation and multidisciplinary auditory rehabilitation.";
  } else if (pta4Average > 80) {
    grade = "profound";
    gradeAr = "ضعف سمع عميق (81 - 95 ديسيبل)";
    gradeEn = "Profound hearing loss (81 - 95 dB HL)";
    recAr = "صعوبة بالغة في سماع معظم الأصوات؛ تقييم مرشحية زراعة القوقعة أو المعينات السمعية فائقة القوة.";
    recEn = "Candidate for cochlear implantation or high-power hearing aids with auditory training.";
  } else if (pta4Average > 65) {
    grade = "severe";
    gradeAr = "ضعف سمع شديد (66 - 80 ديسيبل)";
    gradeEn = "Severe hearing loss (66 - 80 dB HL)";
    recAr = "لا يستطيع سماع المحادثات بدون معينات سمعية؛ يلزم تركيب سماعات طبية رقمية ثنائية الجانب.";
    recEn = "Cannot hear conversational speech without amplification. High-power bilateral hearing aids indicated.";
  } else if (pta4Average > 50) {
    grade = "moderately_severe";
    gradeAr = "ضعف سمع متوسط الشدة (51 - 65 ديسيبل)";
    gradeEn = "Moderately severe hearing loss (51 - 65 dB HL)";
    recAr = "صعوبة في تمييز الكلمات بدون رفع الصوت؛ يوصى بتركيب معينات سمعية طبية مع فحص تمييز الكلام.";
    recEn = "Significant difficulty with speech. Digital hearing aids strongly recommended.";
  } else if (pta4Average > 35) {
    grade = "moderate";
    gradeAr = "ضعف سمع متوسط (36 - 50 ديسيبل)";
    gradeEn = "Moderate hearing loss (36 - 50 dB HL)";
    recAr = "صعوبة في متابعة المحادثات في الأماكن الهادئة والمزدحمة؛ يوصى باستخدام معينات سمعية.";
    recEn = "Difficulty hearing conversational speech in quiet and noise. Hearing aid evaluation recommended.";
  } else if (pta4Average > 20) {
    grade = "mild";
    gradeAr = "ضعف سمع خفيف (21 - 35 ديسيبل)";
    gradeEn = "Mild hearing loss (21 - 35 dB HL)";
    recAr = "صعوبة طفيفة في سماع الأصوات الخافتة والمحادثات في البيئات الصاخبة؛ متابعة دورية كل 6-12 شهراً.";
    recEn = "Difficulty hearing faint speech in noise. Periodic audiologic monitoring advised.";
  }

  return {
    pta4Average,
    grade,
    gradeLabel: { ar: gradeAr, en: gradeEn },
    recommendation: { ar: recAr, en: recEn },
  };
}

/**
 * Comprehensive bilateral audiometry evaluation with asymmetry detection.
 */
export function evaluateAudiometry(input: AudiometryExamInput): AudiometryEvaluationResult {
  const right = calculateEarPTA(input.rightEar);
  const left = calculateEarPTA(input.leftEar);

  const asymmetryDifferenceDb = Math.round(Math.abs(right.pta4Average - left.pta4Average) * 10) / 10;
  const isAsymmetric = asymmetryDifferenceDb >= 15;
  const betterEarPta = Math.min(right.pta4Average, left.pta4Average);

  let noteAr = "الاستجابة السمعية متماثلة بين الأذنين ضمن النطاق الطبيعي للتناظر.";
  let noteEn = "Bilateral symmetric audiometric profile.";

  if (isAsymmetric) {
    noteAr = `تنبيه سريري: يوجد عدم تماثل واضح بين الأذنين بفارق ${asymmetryDifferenceDb} ديسيبل (>= 15 dB). يتطلب إجراء أشعة رنين مغناطيسي MRI للزاوية الجسرية المخيخية (CP angle) لنفي ورم العصب السمعي (Acoustic Neuroma / Vestibular Schwannoma).`;
    noteEn = `Significant audiometric asymmetry of ${asymmetryDifferenceDb} dB HL (>= 15 dB). Gadolinium-enhanced MRI of internal auditory canals indicated to rule out vestibular schwannoma.`;
  }

  return {
    right,
    left,
    isAsymmetric,
    asymmetryDifferenceDb,
    betterEarPta,
    clinicalNote: { ar: noteAr, en: noteEn },
  };
}

/**
 * HINTS Protocol for Acute Vestibular Syndrome (Head Impulse, Nystagmus, Test of Skew).
 * Verified against Kattah et al. 2009 (Stroke).
 * "INFARCT" mnemonic:
 *  - Impulse Normal (in an acute continuous vertigo patient, a NORMAL head impulse indicates central etiology)
 *  - Fast-phase Alternating (direction-changing nystagmus on eccentric gaze)
 *  - Refixation on Cover Test (skew deviation)
 * Any ONE of these signs indicates a CENTRAL STROKE risk!
 */
export function evaluateHintsProtocol(input: HintsExamInput): HintsEvaluationResult {
  const centralFeatures: string[] = [];

  // 1. Head Impulse Test (HIT)
  if (input.headImpulse === "normal") {
    centralFeatures.push("اختبار الدفعة الرأسية طبيعي (Normal Head Impulse in acute vertigo suggests central stroke)");
  }

  // 2. Nystagmus
  if (input.nystagmus !== "unidirectional_horizontal") {
    centralFeatures.push(
      input.nystagmus === "direction_changing_gaze_evoked"
        ? "رأرأة متغيرة الاتجاه مع تبديل النظر (Direction-changing gaze-evoked nystagmus)"
        : "رأرأة رأسية أو دورانية خالصة (Vertical or pure torsional nystagmus)"
    );
  }

  // 3. Test of Skew
  if (input.testOfSkew === "skew_deviation_present") {
    centralFeatures.push("انحراف رأسي للعين عند اختبار التغطية (Skew deviation / refixation on cover-uncover test)");
  }

  const isStrokeAlert = centralFeatures.length > 0;

  if (isStrokeAlert) {
    return {
      interpretation: "central_stroke_suspected",
      isStrokeAlert: true,
      centralFeaturesIdentified: centralFeatures,
      summary: {
        ar: "اشتباه مرتفع جداً في سكتة دماغية مخيخية أو جذعية (Central Stroke / AVS)!",
        en: "High suspicion for central cerebellar/brainstem stroke (Acute Vestibular Syndrome)!",
      },
      urgentAction: {
        ar: "تحويل طارئ وفوري لوحدة السكتة الدماغية وإجراء رنين مغناطيسي للمخ MRI مع انتشار Diffusion (DWI). بروتوكول HINTS أكثر حساسية من الرنين في أول 24 ساعة.",
        en: "Immediate emergency transfer to Stroke Unit and brain MRI with DWI. HINTS is more sensitive than early MRI in the first 24-48 hours.",
      },
    };
  }

  return {
    interpretation: "peripheral_vestibular_pattern",
    isStrokeAlert: false,
    centralFeaturesIdentified: [],
    summary: {
      ar: "نمط متوافق مع اعتلال دهليزي محيطي حاد (مثل: التهاب العصب الدهليزي الحاد - Vestibular Neuritis).",
      en: "Pattern consistent with acute peripheral vestibulopathy (e.g., Acute Vestibular Neuritis).",
    },
    urgentAction: {
      ar: "علاج تحفظي داعم بمثبطات الدهليز قصيرة المدى، تقييم الحاجة لجرعة كورتيكوستيرويد قصيرة، وبدء تمارين التأهيل الدهليزي.",
      en: "Supportive symptomatic therapy, short-term vestibular suppressants, evaluate oral corticosteroids, and vestibular rehabilitation.",
    },
  };
}

/**
 * Friedman Tonsil Grading Scale (0 to 4).
 */
export function evaluateTonsilGrade(grade: TonsilGrade): TonsilEvaluationResult {
  switch (grade) {
    case 0:
      return {
        grade: 0,
        description: {
          ar: "استئصال جراحي سابق للوزتين (Tonsillectomy status) أو ضمور تام",
          en: "Tonsils absent or surgically removed",
        },
        airwayRisk: "low",
      };
    case 1:
      return {
        grade: 1,
        description: {
          ar: "الدرجة 1: اللوزتان داخل الحفرة اللوزية ولا تتجاوزان الأقواس الحنكية",
          en: "Grade 1: Tonsils hidden within tonsillar pillars",
        },
        airwayRisk: "low",
      };
    case 2:
      return {
        grade: 2,
        description: {
          ar: "الدرجة 2: اللوزتان تمتدان إلى ما دون 50% من المسافة بين القوسين واللهاة",
          en: "Grade 2: Tonsils extend to < 50% between pillars and uvula",
        },
        airwayRisk: "low",
      };
    case 3:
      return {
        grade: 3,
        description: {
          ar: "الدرجة 3: تضخم لوزي بارز يشغل 50-75% من مجرى البلعوم الفموي",
          en: "Grade 3: Tonsils extend to > 50% occupying oropharynx",
        },
        airwayRisk: "moderate",
      };
    case 4:
      return {
        grade: 4,
        description: {
          ar: "الدرجة 4: اللوزتان متلامستان في خط المنتصف ('Kissing Tonsils') وانسداد شديد لمجرى الهواء",
          en: "Grade 4: Kissing tonsils touching midline, severe airway compromise",
        },
        airwayRisk: "high",
      };
    default:
      throw new Error(`Invalid tonsil grade: ${grade}. Grade must be 0, 1, 2, 3, or 4.`);
  }
}
