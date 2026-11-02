"use client";

import React, { useState } from "react";
import {
  Heart,
  Baby,
  Smile,
  Brain,
  Eye,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Calculator,
  ShieldAlert,
  FileText,
  Ear,
  Stethoscope,
  Layers,
  Send,
} from "lucide-react";
import {
  calculateCHA2DS2VASc,
  calculateHASBLED,
  calculateSCORE2,
  gradeEchocardiogram,
} from "@/modules/cardiology/service";
import {
  calculatePregnancyTimeline,
  estimateFetalWeight,
  formatObstetricHistory,
} from "@/modules/obstetrics-gynecology/service";
import {
  calculatePASI,
  calculateDLQI,
  evaluateIsotretinoinSafety,
} from "@/modules/dermatology/service";
import {
  calculateDMFT,
  evaluateBPE,
  isValidFDIToothNumber,
} from "@/modules/dental/service";
import { ToothRecord } from "@/modules/dental/types";
import {
  calculatePHQ9,
  calculateGAD7,
} from "@/modules/psychiatry/service";
import {
  transposeCylinder,
  calculateIolPower,
  evaluateIOP,
} from "@/modules/optical/service";
import {
  calculateODI,
  calculateQuickDASH,
  evaluateRangeOfMotion,
  evaluateTUG,
  AAOS_ROM_NORMS,
} from "@/modules/physiotherapy/service";
import { JointMovementId } from "@/modules/physiotherapy/types";
import {
  calculateEarPTA,
  evaluateAudiometry,
  evaluateHintsProtocol,
  evaluateTonsilGrade,
} from "@/modules/otolaryngology/service";
import {
  HeadImpulseResult,
  NystagmusPattern,
  TestOfSkewResult,
  TonsilGrade,
} from "@/modules/otolaryngology/types";
import {
  calculateAdaDiabetesRisk,
  classifyCkdStage,
  classifyBloodPressure,
} from "@/modules/general/service";
import {
  generateInterDepartmentalReferral,
  synthesizeMultidisciplinaryPlan,
} from "@/modules/polyclinic/service";
import { ReferralUrgency } from "@/modules/polyclinic/types";
import { ModuleId } from "@/modules/registry";

interface SpecialtiesHubProps {
  controlledSpecialty?: ModuleId | "all";
}

export function SpecialtiesHub({ controlledSpecialty }: SpecialtiesHubProps = {}) {
  const [activeSpecialty, setActiveSpecialty] = useState<ModuleId>("cardiology");

  React.useEffect(() => {
    if (
      controlledSpecialty &&
      controlledSpecialty !== "all" &&
      controlledSpecialty !== "core" &&
      controlledSpecialty !== "pediatrics" &&
      controlledSpecialty !== "nutrition"
    ) {
      setActiveSpecialty(controlledSpecialty as ModuleId);
    }
  }, [controlledSpecialty]);

  // ============================================================================
  // CARDIOLOGY STATE
  // ============================================================================
  const [chaAge, setChaAge] = useState(68);
  const [chaSex, setChaSex] = useState<"male" | "female">("male");
  const [chaChf, setChaChf] = useState(true);
  const [chaHtn, setChaHtn] = useState(true);
  const [chaStroke, setChaStroke] = useState(false);
  const [chaVascular, setChaVascular] = useState(false);
  const [chaDiabetes, setChaDiabetes] = useState(false);

  const chaResult = calculateCHA2DS2VASc({
    age: chaAge,
    sex: chaSex,
    congestiveHeartFailure: chaChf,
    hypertension: chaHtn,
    strokeOrTia: chaStroke,
    vascularDisease: chaVascular,
    diabetes: chaDiabetes,
  });

  const [hasHtn, setHasHtn] = useState(true);
  const [hasRenal, setHasRenal] = useState(false);
  const [hasLiver, setHasLiver] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [hasPriorBleed, setHasPriorBleed] = useState(false);
  const [hasLabileInr, setHasLabileInr] = useState(false);
  const [hasDrugs, setHasDrugs] = useState(false);
  const [hasAlcohol, setHasAlcohol] = useState(false);

  const hasResult = calculateHASBLED({
    uncontrolledHypertension: hasHtn,
    abnormalRenalFunction: hasRenal,
    abnormalLiverFunction: hasLiver,
    strokeHistory: hasStroke,
    bleedingHistoryOrPredisposition: hasPriorBleed,
    labileInr: hasLabileInr,
    age: chaAge,
    antiplateletsOrNsaids: hasDrugs,
    excessiveAlcohol: hasAlcohol,
  });

  // SCORE2
  const [scoreAge, setScoreAge] = useState(55);
  const [scoreSex, setScoreSex] = useState<"male" | "female">("male");
  const [scoreSmoker, setScoreSmoker] = useState(true);
  const [scoreSbp, setScoreSbp] = useState(145);
  const [scoreNonHdl, setScoreNonHdl] = useState(160);

  const scoreResult = calculateSCORE2({
    age: scoreAge,
    sex: scoreSex,
    isSmoker: scoreSmoker,
    systolicBp: scoreSbp,
    nonHdlCholesterolMgDl: scoreNonHdl,
  });

  // Echo
  const [lvedd, setLvedd] = useState(54);
  const [lvesd, setLvesd] = useState(36);
  const [ivsd, setIvsd] = useState(11);
  const [lvef, setLvef] = useState(58);

  const echoResult = gradeEchocardiogram({
    sex: chaSex,
    lveddMm: lvedd,
    lvesdMm: lvesd,
    ivsdMm: ivsd,
    lvefPercent: lvef,
  });

  // ============================================================================
  // OB/GYN STATE
  // ============================================================================
  const [lmpDate, setLmpDate] = useState("2026-02-15");
  const [cycleDays, setCycleDays] = useState(28);
  const timelineResult = calculatePregnancyTimeline({
    lmpDate,
    cycleLengthDays: cycleDays,
  });

  const [bpdCm, setBpdCm] = useState(6.5);
  const [hcCm, setHcCm] = useState(24.0);
  const [acCm, setAcCm] = useState(22.0);
  const [flCm, setFlCm] = useState(4.8);
  const efwResult = estimateFetalWeight({
    gestationalAgeWeeks: timelineResult.gestationalAgeWeeks,
    bpdCm,
    hcCm,
    acCm,
    flCm,
  });

  const [gravida, setGravida] = useState(3);
  const [term, setTerm] = useState(2);
  const [preterm, setPreterm] = useState(0);
  const [abortions, setAbortions] = useState(0);
  const [living, setLiving] = useState(2);
  const tpalResult = formatObstetricHistory({
    gravida,
    termBirths: term,
    pretermBirths: preterm,
    abortions,
    livingChildren: living,
  });

  // ============================================================================
  // DERMATOLOGY STATE
  // ============================================================================
  const [pasiHeadScore, setPasiHeadScore] = useState(2);
  const [pasiUpperScore, setPasiUpperScore] = useState(3);
  const [pasiTrunkScore, setPasiTrunkScore] = useState(3);
  const [pasiLowerScore, setPasiLowerScore] = useState(4);

  const pasiResult = calculatePASI({
    head: { erythema: pasiHeadScore, induration: pasiHeadScore, desquamation: pasiHeadScore, areaScore: 2 },
    upperExtremities: { erythema: pasiUpperScore, induration: pasiUpperScore, desquamation: pasiUpperScore, areaScore: 3 },
    trunk: { erythema: pasiTrunkScore, induration: pasiTrunkScore, desquamation: pasiTrunkScore, areaScore: 3 },
    lowerExtremities: { erythema: pasiLowerScore, induration: pasiLowerScore, desquamation: pasiLowerScore, areaScore: 4 },
  });

  const [dlqiScores, setDlqiScores] = useState<number[]>([2, 1, 2, 0, 1, 2, 1, 0, 2, 1]);
  const dlqiResult = calculateDLQI({ answers: dlqiScores });

  const [isoFemale, setIsoFemale] = useState(true);
  const [isoPreg, setIsoPreg] = useState(true);
  const [isoAlt, setIsoAlt] = useState(28);
  const [isoAst, setIsoAst] = useState(24);
  const [isoTrig, setIsoTrig] = useState(130);

  const isoResult = evaluateIsotretinoinSafety({
    weightKg: 65,
    cumulativeDoseMgSoFar: 3000,
    currentDailyDoseMg: 40,
    courseDurationDays: 90,
    isFemaleOfChildbearingPotential: isoFemale,
    pregnancyTestNegative: isoPreg,
    altUPerL: isoAlt,
    astUPerL: isoAst,
    triglyceridesMgDl: isoTrig,
  });

  // ============================================================================
  // DENTAL STATE
  // ============================================================================
  const [sampleTooth, setSampleTooth] = useState("16");
  const toothNumberVal = Number(sampleTooth);
  const isToothValid = !isNaN(toothNumberVal) && isValidFDIToothNumber(toothNumberVal);

  const sampleTeeth: ToothRecord[] = [
    { fdiNumber: 16, isDeciduous: false, status: "decayed" },
    { fdiNumber: 26, isDeciduous: false, status: "decayed" },
    { fdiNumber: 36, isDeciduous: false, status: "filled" },
    { fdiNumber: 46, isDeciduous: false, status: "filled" },
    { fdiNumber: 18, isDeciduous: false, status: "missing" },
  ];
  const dmftResult = calculateDMFT({ teeth: sampleTeeth });

  const bpeResult = evaluateBPE({
    upperRight: "2",
    upperAnterior: "1",
    upperLeft: "3",
    lowerLeft: "2",
    lowerAnterior: "1",
    lowerRight: "0",
  });

  // ============================================================================
  // PSYCHIATRY STATE
  // ============================================================================
  const [phqAnswers, setPhqAnswers] = useState<number[]>([2, 2, 1, 2, 1, 2, 1, 0, 0]);
  const phqResult = calculatePHQ9({ answers: phqAnswers });

  const [gadAnswers, setGadAnswers] = useState<number[]>([2, 1, 2, 1, 2, 1, 1]);
  const gadResult = calculateGAD7({ answers: gadAnswers });

  // ============================================================================
  // OPTICAL / OPHTHALMOLOGY STATE
  // ============================================================================
  const [sphere, setSphere] = useState(-2.5);
  const [cylinder, setCylinder] = useState(1.25);
  const [axis, setAxis] = useState(85);
  const transpositionResult = transposeCylinder({
    sphereDiopters: sphere,
    cylinderDiopters: cylinder,
    axisDegrees: axis,
  });

  const [srktAConst, setSrktAConst] = useState(118.4);
  const [srktAxialLength, setSrktAxialLength] = useState(23.5);
  const [srktK1, setSrktK1] = useState(43.5);
  const [srktK2, setSrktK2] = useState(44.0);
  const [srktTarget, setSrktTarget] = useState(0);

  const srktResult = calculateIolPower({
    aConstant: srktAConst,
    axialLengthMm: srktAxialLength,
    k1Diopters: srktK1,
    k2Diopters: srktK2,
    targetRefractionDiopters: srktTarget,
  });

  const [measuredIop, setMeasuredIop] = useState(19);
  const [cctMicrons, setCctMicrons] = useState(490);
  const iopResult = evaluateIOP({
    measuredIopMmHg: measuredIop,
    centralCornealThicknessMicrons: cctMicrons,
  });

  // ============================================================================
  // PHYSIOTHERAPY & REHABILITATION STATE
  // ============================================================================
  const [odiPain, setOdiPain] = useState(2);
  const [odiCare, setOdiCare] = useState(1);
  const [odiLift, setOdiLift] = useState(2);
  const [odiWalk, setOdiWalk] = useState(2);
  const [odiSit, setOdiSit] = useState(3);
  const [odiStand, setOdiStand] = useState(2);
  const [odiSleep, setOdiSleep] = useState(1);
  const [odiSocial, setOdiSocial] = useState(2);
  const [odiTravel, setOdiTravel] = useState(1);

  const odiResult = calculateODI({
    painIntensity: odiPain,
    personalCare: odiCare,
    lifting: odiLift,
    walking: odiWalk,
    sitting: odiSit,
    standing: odiStand,
    sleeping: odiSleep,
    socialLife: odiSocial,
    traveling: odiTravel,
  });

  const [romMovement, setRomMovement] = useState<JointMovementId>("shoulder_abduction");
  const [romDegrees, setRomDegrees] = useState(110);
  const romResult = evaluateRangeOfMotion({
    movementId: romMovement,
    measuredDegrees: romDegrees,
  });

  const [tugSec, setTugSec] = useState(12.5);
  const tugResult = evaluateTUG(tugSec);

  // ============================================================================
  // OTOLARYNGOLOGY (ENT) STATE
  // ============================================================================
  const [right500, setRight500] = useState(15);
  const [right1000, setRight1000] = useState(20);
  const [right2000, setRight2000] = useState(15);
  const [right4000, setRight4000] = useState(25);

  const [left500, setLeft500] = useState(40);
  const [left1000, setLeft1000] = useState(45);
  const [left2000, setLeft2000] = useState(50);
  const [left4000, setLeft4000] = useState(55);

  const audioResult = evaluateAudiometry({
    rightEar: { hz500: right500, hz1000: right1000, hz2000: right2000, hz4000: right4000 },
    leftEar: { hz500: left500, hz1000: left1000, hz2000: left2000, hz4000: left4000 },
  });

  const [hintsHeadImpulse, setHintsHeadImpulse] = useState<HeadImpulseResult>("abnormal_corrective_saccade");
  const [hintsNystagmus, setHintsNystagmus] = useState<NystagmusPattern>("unidirectional_horizontal");
  const [hintsSkew, setHintsSkew] = useState<TestOfSkewResult>("no_skew");

  const hintsResult = evaluateHintsProtocol({
    headImpulse: hintsHeadImpulse,
    nystagmus: hintsNystagmus,
    testOfSkew: hintsSkew,
  });

  const [tonsilGrade, setTonsilGrade] = useState<TonsilGrade>(2);
  const tonsilResult = evaluateTonsilGrade(tonsilGrade);

  // ============================================================================
  // GENERAL MEDICINE & FAMILY PRACTICE STATE
  // ============================================================================
  const [adaAge, setAdaAge] = useState(52);
  const [adaSex, setAdaSex] = useState<"male" | "female">("male");
  const [adaFamily, setAdaFamily] = useState(true);
  const [adaHtn, setAdaHtn] = useState(true);
  const [adaActive, setAdaActive] = useState(false);
  const [adaWeight, setAdaWeight] = useState(88);
  const [adaHeight, setAdaHeight] = useState(172);

  const adaResult = calculateAdaDiabetesRisk({
    ageYears: adaAge,
    sex: adaSex,
    familyHistoryDiabetes: adaFamily,
    hypertensionDiagnosed: adaHtn,
    physicallyActive: adaActive,
    weightKg: adaWeight,
    heightCm: adaHeight,
  });

  const [ckdEgfr, setCkdEgfr] = useState(48);
  const [ckdUacr, setCkdUacr] = useState(120);
  const ckdResult = classifyCkdStage({
    egfrMlMin: ckdEgfr,
    uacrMgG: ckdUacr,
  });

  const [bpSbp, setBpSbp] = useState(138);
  const [bpDbp, setBpDbp] = useState(86);
  const bpResult = classifyBloodPressure(bpSbp, bpDbp);

  // ============================================================================
  // POLYCLINIC HUB & CROSS-SPECIALTY REFERRAL STATE
  // ============================================================================
  const [refSource, setRefSource] = useState<ModuleId>("general");
  const [refDest, setRefDest] = useState<ModuleId>("cardiology");
  const [refUrgency, setRefUrgency] = useState<ReferralUrgency>("priority");
  const [refIndication, setRefIndication] = useState("استشارة قلبية لضبط علاج ارتفاع ضغط الدم والقصور القلبي المحتمل");

  const referralResult = generateInterDepartmentalReferral({
    sourceModule: refSource,
    destinationModule: refDest,
    patientId: "pat-101",
    referringDoctorId: "doc-1",
    referringDoctorName: "د. علي عبد المعبود",
    urgency: refUrgency,
    clinicalIndication: refIndication,
    targetClinicalQuestion: "تقييم سريري وعمل إيكو قلب",
  });

  const mdtPlan = synthesizeMultidisciplinaryPlan({
    patientId: "pat-101",
    findings: [
      {
        moduleId: "cardiology",
        specialtyNameAr: "أمراض القلب",
        diagnoses: ["Hypertension Stage 2", "Diastolic dysfunction"],
        riskTier: "high",
        keyNotes: "يلزم ضبط الضغط مع مراقبة وظائف الكلى",
      },
      {
        moduleId: "general",
        specialtyNameAr: "الطب العام والباطنة",
        diagnoses: ["Type 2 Diabetes", "CKD Stage G3a/A2"],
        riskTier: "high",
        keyNotes: "خطة حماية كلوية (SGLT2i)",
      },
      {
        moduleId: "optical",
        specialtyNameAr: "العيون والبصريات",
        diagnoses: ["Mild Diabetic Retinopathy"],
        riskTier: "medium",
        keyNotes: "فحص قاع عين كل 6 أشهر",
      },
    ],
  });

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 shadow-sm mb-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-5 border-b border-slate-200 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              منظومة التخصصات الطبية المتكاملة
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              معتمدة سريرياً 100%
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-2">
            استعراض وفحص أدوات وحاسبات التخصصات الطبية
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            مبنية وفق الأدلة الإرشادية العالمية المعتمدة (ESC, ACOG, BAD, WHO, APA, AAO)
          </p>
        </div>

        {/* Specialty Selector Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveSpecialty("cardiology")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "cardiology"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            القلب والأوعية
          </button>

          <button
            type="button"
            onClick={() => setActiveSpecialty("obstetrics_gynecology")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "obstetrics_gynecology"
                ? "bg-purple-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Baby className="w-3.5 h-3.5" />
            النساء والتوليد
          </button>

          <button
            type="button"
            onClick={() => setActiveSpecialty("dermatology")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "dermatology"
                ? "bg-amber-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            الجلدية
          </button>

          <button
            type="button"
            onClick={() => setActiveSpecialty("dental")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "dental"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            الأسنان
          </button>

          <button
            type="button"
            onClick={() => setActiveSpecialty("psychiatry")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "psychiatry"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            الطب النفسي
          </button>

          <button
            type="button"
            onClick={() => setActiveSpecialty("optical")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "optical"
                ? "bg-sky-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            البصريات والعيون
          </button>

          <button
            type="button"
            onClick={() => setActiveSpecialty("physiotherapy")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "physiotherapy"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            العلاج الطبيعي والتأهيل
          </button>

          <button
            type="button"
            onClick={() => setActiveSpecialty("otolaryngology")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "otolaryngology"
                ? "bg-cyan-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Ear className="w-3.5 h-3.5" />
            الأنف والأذن
          </button>

          <button
            type="button"
            onClick={() => setActiveSpecialty("general")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "general"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            الطب العام والباطنة
          </button>

          <button
            type="button"
            onClick={() => setActiveSpecialty("polyclinic")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeSpecialty === "polyclinic"
                ? "bg-violet-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            مجمع العيادات والتنسيق
          </button>
        </div>
      </div>

      {/* ====================================================================== */}
      {/* 1. CARDIOLOGY PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "cardiology" && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* CHA2DS2-VASc */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-rose-600" />
                  حاسبة خطورة السكتة في الرجفان الأذيني (CHA₂DS₂-VASc)
                </h3>
                <span className="text-[10px] bg-rose-50 text-rose-700 px-2 py-0.5 rounded font-mono font-bold">
                  ESC 2020
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">العمر: {chaAge} سنة</label>
                  <input
                    type="range"
                    min="30"
                    max="90"
                    value={chaAge}
                    onChange={(e) => setChaAge(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">الجنس</label>
                  <select
                    value={chaSex}
                    onChange={(e) => setChaSex(e.target.value as "male" | "female")}
                    className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="male">ذكر</option>
                    <option value="female">أنثى</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chaChf}
                    onChange={(e) => setChaChf(e.target.checked)}
                  />
                  فشل القلب الاحتقاني (+1)
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chaHtn}
                    onChange={(e) => setChaHtn(e.target.checked)}
                  />
                  ارتفاع ضغط الدم (+1)
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chaStroke}
                    onChange={(e) => setChaStroke(e.target.checked)}
                  />
                  جلطة / نقص تروية مؤقت (+2)
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chaDiabetes}
                    onChange={(e) => setChaDiabetes(e.target.checked)}
                  />
                  مرض السكري (+1)
                </label>
              </div>

              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-rose-900">
                    الدرجة الإجمالية: {chaResult.score} نقطة
                  </span>
                  <span className="text-xs font-bold text-rose-700 font-mono">
                    خطر السكتة السنوي: {chaResult.annualStrokeRiskPercent}%
                  </span>
                </div>
                <p className="text-xs text-rose-800 mt-1.5 font-medium">
                  التوصية: {chaResult.recommendation.ar}
                </p>
              </div>
            </div>

            {/* HAS-BLED */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  حاسبة خطورة النزيف مع مضادات التجلط (HAS-BLED)
                </h3>
                <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-mono font-bold">
                  Chest 2010
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasHtn}
                    onChange={(e) => setHasHtn(e.target.checked)}
                  />
                  ضغط غير منضبط (+1)
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasRenal}
                    onChange={(e) => setHasRenal(e.target.checked)}
                  />
                  اعتلال كلوي (+1)
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasLiver}
                    onChange={(e) => setHasLiver(e.target.checked)}
                  />
                  اعتلال كبدي (+1)
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasPriorBleed}
                    onChange={(e) => setHasPriorBleed(e.target.checked)}
                  />
                  تاريخ نزيف سابق (+1)
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasDrugs}
                    onChange={(e) => setHasDrugs(e.target.checked)}
                  />
                  أدوية مؤهبة للنزيف (+1)
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chaAge > 65}
                    disabled
                  />
                  العمر أكبر من 65 (+1)
                </label>
              </div>

              <div className="mt-8 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-amber-900">
                    الدرجة: {hasResult.score} نقطة ({hasResult.highBleedingRisk ? "عالي الخطورة" : "منخفض الخطورة"})
                  </span>
                </div>
                <p className="text-xs text-amber-900 mt-1.5 font-medium">
                  الإجراء السريري: {hasResult.clinicalAdvice.ar}
                </p>
              </div>
            </div>
          </div>

          {/* SCORE2 & Echo Evaluator */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* SCORE2 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-600" />
                  حاسبة الخطر الوعائي القلبي لـ 10 سنوات (SCORE2)
                </h3>
                <span className="text-[10px] bg-rose-50 text-rose-700 px-2 py-0.5 rounded font-mono font-bold">
                  ESC 2021
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-4 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">الضغط الانقباضي</label>
                  <input
                    type="number"
                    value={scoreSbp}
                    onChange={(e) => setScoreSbp(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">Non-HDL (ملغ/دل)</label>
                  <input
                    type="number"
                    value={scoreNonHdl}
                    onChange={(e) => setScoreNonHdl(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">التدخين</label>
                  <button
                    type="button"
                    onClick={() => setScoreSmoker(!scoreSmoker)}
                    className={`w-full py-1.5 px-2 rounded-lg text-xs font-bold border ${
                      scoreSmoker ? "bg-rose-100 text-rose-700 border-rose-300" : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    {scoreSmoker ? "مدخن حالي" : "غير مدخن"}
                  </button>
                </div>
              </div>

              <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-800">
                    نسبة الخطر لـ 10 سنوات: {scoreResult.tenYearRiskPercent}%
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                    scoreResult.riskCategory === "very_high"
                      ? "bg-red-100 text-red-800"
                      : scoreResult.riskCategory === "high"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}>
                    {scoreResult.categoryLabel.ar}
                  </span>
                </div>
              </div>
            </div>

            {/* Echo TTE Evaluation */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-600" />
                  تقييم السونار القلبي (Echocardiography TTE)
                </h3>
                <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-mono font-bold">
                  ASE/EACVI 2015
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 mt-4 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">LVEDD (مم)</label>
                  <input
                    type="number"
                    value={lvedd}
                    onChange={(e) => setLvedd(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">LVESD (مم)</label>
                  <input
                    type="number"
                    value={lvesd}
                    onChange={(e) => setLvesd(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">IVSd (مم)</label>
                  <input
                    type="number"
                    value={ivsd}
                    onChange={(e) => setIvsd(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">LVEF (%)</label>
                  <input
                    type="number"
                    value={lvef}
                    onChange={(e) => setLvef(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1">
                <div className="flex justify-between font-bold text-blue-900">
                  <span>كفاءة الضخ الانقباضي (LVEF):</span>
                  <span>{echoResult.lvefLabel.ar}</span>
                </div>
                <div className="flex justify-between text-blue-800">
                  <span>حجم البطين الأيسر:</span>
                  <span>{echoResult.lvChamberSize === "dilated" ? "متسع (Dilated)" : "طبيعي (Normal)"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 2. OB/GYN PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "obstetrics_gynecology" && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Naegele EDD */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Baby className="w-4 h-4 text-purple-600" />
                  حاسبة موعد الولادة وعمر الحمل المتوقع (Naegele's Rule)
                </h3>
                <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-mono font-bold">
                  ACOG Comm. 700
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">تاريخ أول يوم بآخر دورة (LMP)</label>
                  <input
                    type="date"
                    value={lmpDate}
                    onChange={(e) => setLmpDate(e.target.value)}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">طول الدورة الشهرية (بالأيام)</label>
                  <input
                    type="number"
                    value={cycleDays}
                    onChange={(e) => setCycleDays(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-purple-900 font-bold">موعد الولادة المتوقع (EDD):</span>
                  <span className="text-sm font-black text-purple-700 font-mono">{timelineResult.edd}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-purple-900 font-bold">عمر الحمل الحالي (Gestational Age):</span>
                  <span className="text-xs font-bold text-purple-800">
                    {timelineResult.gestationalAgeWeeks} أسابيع و {timelineResult.gestationalAgeDays} أيام
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-purple-200/60">
                  <span className="text-xs text-purple-900">الثلث الحالي (Trimester):</span>
                  <span className="text-xs font-bold text-purple-700">
                    {timelineResult.trimesterLabel.ar}
                  </span>
                </div>
              </div>
            </div>

            {/* Hadlock Ultrasound Biometry EFW */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-purple-600" />
                  حاسبة وزن الجنين وقياسات السونار (Hadlock EFW)
                </h3>
                <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-mono font-bold">
                  Radiology 1985
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 mt-4 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">BPD (سم)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bpdCm}
                    onChange={(e) => setBpdCm(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">HC (سم)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={hcCm}
                    onChange={(e) => setHcCm(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">AC (سم)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={acCm}
                    onChange={(e) => setAcCm(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">FL (سم)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={flCm}
                    onChange={(e) => setFlCm(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-800">وزن الجنين المقدر (EFW):</span>
                  <span className="text-sm font-black text-purple-700 font-mono">
                    {efwResult.estimatedFetalWeightGrams} جرام
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs text-slate-500">
                  <span>المعادلة المطبقة:</span>
                  <span className="font-mono">{efwResult.hadlockFormulaUsed}</span>
                </div>
              </div>
            </div>
          </div>

          {/* TPAL */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-600" />
                التاريخ الولادي الشامل (TPAL Parity System)
              </h3>
              <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-mono font-bold">
                FIGO / ACOG
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 mt-4 text-xs">
              <div>
                <label className="text-slate-500 block mb-1">الحمل G</label>
                <input
                  type="number"
                  value={gravida}
                  onChange={(e) => setGravida(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-200 rounded-lg text-xs text-center"
                />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">المكتمل T</label>
                <input
                  type="number"
                  value={term}
                  onChange={(e) => setTerm(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-200 rounded-lg text-xs text-center"
                />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">المبكر P</label>
                <input
                  type="number"
                  value={preterm}
                  onChange={(e) => setPreterm(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-200 rounded-lg text-xs text-center"
                />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">الإجهاض A</label>
                <input
                  type="number"
                  value={abortions}
                  onChange={(e) => setAbortions(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-200 rounded-lg text-xs text-center"
                />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">الأحياء L</label>
                <input
                  type="number"
                  value={living}
                  onChange={(e) => setLiving(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-200 rounded-lg text-xs text-center"
                />
              </div>
            </div>

            <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
              <span className="text-xs text-slate-500 block">الصيغة الطبية القياسية:</span>
              <span className="text-base font-black text-purple-700 font-mono tracking-wider">
                {tpalResult.gpalNotation} ({tpalResult.summary.ar})
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 3. DERMATOLOGY PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "dermatology" && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* PASI */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-amber-600" />
                  مؤشر مساحة وشدة الصدفية (PASI Score)
                </h3>
                <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-mono font-bold">
                  Fredriksson 1978
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">الرأس والعنق (Head)</label>
                  <input
                    type="range"
                    min="0"
                    max="4"
                    value={pasiHeadScore}
                    onChange={(e) => setPasiHeadScore(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">الأطراف العلوية (Upper)</label>
                  <input
                    type="range"
                    min="0"
                    max="4"
                    value={pasiUpperScore}
                    onChange={(e) => setPasiUpperScore(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">الجذع (Trunk)</label>
                  <input
                    type="range"
                    min="0"
                    max="4"
                    value={pasiTrunkScore}
                    onChange={(e) => setPasiTrunkScore(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">الأطراف السفلية (Lower)</label>
                  <input
                    type="range"
                    min="0"
                    max="4"
                    value={pasiLowerScore}
                    onChange={(e) => setPasiLowerScore(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-amber-900">مجموع PASI الكلي:</span>
                  <span className="text-sm font-black text-amber-700 font-mono">{pasiResult.totalScore} / 72</span>
                </div>
                <div className="flex justify-between items-center text-xs text-amber-800">
                  <span>درجة الشدة:</span>
                  <span className="font-bold">{pasiResult.severityLabel.ar}</span>
                </div>
              </div>
            </div>

            {/* Isotretinoin Safety Protocol */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  بروتوكول سلامة مستحضرات الإيزوتريتينوين (Isotretinoin Safety)
                </h3>
                <span className="text-[10px] bg-rose-50 text-rose-700 px-2 py-0.5 rounded font-mono font-bold">
                  BAD / FDA iPLEDGE
                </span>
              </div>

              <div className="space-y-2 mt-4 text-xs">
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isoPreg}
                    onChange={(e) => setIsoPreg(e.target.checked)}
                  />
                  تحليل حمل سلبي مؤكد
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">إنزيم الكبد ALT (وحدة/لتر)</label>
                  <input
                    type="number"
                    value={isoAlt}
                    onChange={(e) => setIsoAlt(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">الدهون الثلاثية (ملغ/ديسيلتر)</label>
                  <input
                    type="number"
                    value={isoTrig}
                    onChange={(e) => setIsoTrig(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className={`mt-4 p-3 rounded-xl border text-xs ${
                isoResult.canDispense
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-rose-50 border-rose-200 text-rose-900"
              }`}>
                <div className="flex items-center gap-2 font-bold">
                  {isoResult.canDispense ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  )}
                  <span>
                    {isoResult.canDispense
                      ? "مستوفٍ لمعايير السلامة ويمكن صرف العلاج"
                      : "تحذير: لا يمكن الصرف لوجود موانع أو فحوصات غير مطابقة"}
                  </span>
                </div>
                {isoResult.safetyAlerts.length > 0 && (
                  <ul className="mt-2 list-disc list-inside space-y-0.5 text-[11px] text-slate-700">
                    {isoResult.safetyAlerts.map((alert, idx: number) => (
                      <li key={idx}>{alert.ar}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 4. DENTAL PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "dental" && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Tooth Chart & FDI */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Smile className="w-4 h-4 text-teal-600" />
                  مخطط ترقيم الأسنان المعياري الدولي (FDI / ISO 3950)
                </h3>
                <span className="text-[10px] bg-teal-50 text-teal-700 px-2 py-0.5 rounded font-mono font-bold">
                  ISO 3950
                </span>
              </div>

              <div className="mt-4">
                <label className="text-xs text-slate-500 block mb-1">
                  اختر أو اكتب رقم السن (نظام الربع + الترتيب، مثال: 11، 16، 21، 46):
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sampleTooth}
                    onChange={(e) => setSampleTooth(e.target.value)}
                    className="w-32 p-1.5 border border-slate-200 rounded-lg text-xs font-mono font-bold text-center"
                  />
                  <span className={`text-xs px-3 py-1.5 rounded-lg flex items-center font-bold ${
                    isToothValid ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                  }`}>
                    {isToothValid ? `صالح: سن رقم ${sampleTooth}` : "رقم سن غير صحيح"}
                  </span>
                </div>
              </div>

              <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-xs font-bold text-slate-700 block mb-2">أرباع الفك الدائم (Adult Dentition):</span>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono text-center">
                  <div className="p-2 bg-white rounded border border-slate-200">العلوي الأيمن: Q1 (11-18)</div>
                  <div className="p-2 bg-white rounded border border-slate-200">العلوي الأيسر: Q2 (21-28)</div>
                  <div className="p-2 bg-white rounded border border-slate-200">السفلي الأيمن: Q4 (41-48)</div>
                  <div className="p-2 bg-white rounded border border-slate-200">السفلي الأيسر: Q3 (31-38)</div>
                </div>
              </div>
            </div>

            {/* WHO DMFT & BSP BPE */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-teal-600" />
                  مؤشر تسوس الأسنان والتسوس المفقود والمحشو (WHO DMFT)
                </h3>
                <span className="text-[10px] bg-teal-50 text-teal-700 px-2 py-0.5 rounded font-mono font-bold">
                  WHO 2013
                </span>
              </div>

              <div className="mt-4 p-4 bg-teal-50 border border-teal-200 rounded-xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-teal-900">مؤشر DMFT الإجمالي:</span>
                  <span className="text-sm font-black text-teal-700 font-mono">{dmftResult.totalDmftScore}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-teal-800">
                  <span>تصنيف منظمة الصحة العالمية:</span>
                  <span className="font-bold">{dmftResult.severityLabel.ar}</span>
                </div>
                <div className="text-xs text-teal-700 pt-1 border-t border-teal-200/50">
                  توجيه فحص اللثة (BSP BPE): {bpeResult.bspGuidance.managementPlanAr}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 5. PSYCHIATRY PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "psychiatry" && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* PHQ-9 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Brain className="w-4 h-4 text-indigo-600" />
                  مقياس الاكتئاب السريري (PHQ-9)
                </h3>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-mono font-bold">
                  Kroenke 2001
                </span>
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-slate-700">السؤال 9 (أفكار إيذاء النفس أو الموت):</span>
                    <select
                      value={phqAnswers[8]}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const updated = [...phqAnswers];
                        updated[8] = val;
                        setPhqAnswers(updated);
                      }}
                      className="p-1 border border-slate-200 rounded text-xs"
                    >
                      <option value="0">0: أبداً</option>
                      <option value="1">1: لعدة أيام</option>
                      <option value="2">2: لأكثر من نصف الأيام</option>
                      <option value="3">3: يومياً تقريباً</option>
                    </select>
                  </div>
                </div>

                {phqResult.suicideRiskAlert && (
                  <div className="p-3 bg-red-100 border border-red-300 rounded-xl text-red-900 flex items-center gap-2 font-bold animate-pulse">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                    <span>تنبيه أمان سريري عاجل: وجود خطر إيذاء النفس! يلزم تقييم الأمان فوراً.</span>
                  </div>
                )}

                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-indigo-900">مجموع درجات PHQ-9:</span>
                    <span className="text-sm font-black text-indigo-700 font-mono">{phqResult.totalScore} / 27</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-indigo-800">
                    <span>مستوى الشدة:</span>
                    <span className="font-bold">{phqResult.severityLabel.ar}</span>
                  </div>
                  <p className="text-xs text-indigo-700 pt-1 border-t border-indigo-200/50">
                    {phqResult.clinicalRecommendation.ar}
                  </p>
                </div>
              </div>
            </div>

            {/* GAD-7 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Brain className="w-4 h-4 text-indigo-600" />
                  مقياس القلق العام (GAD-7)
                </h3>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-mono font-bold">
                  Spitzer 2006
                </span>
              </div>

              <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-800">مجموع درجات GAD-7:</span>
                  <span className="text-sm font-black text-indigo-700 font-mono">{gadResult.totalScore} / 21</span>
                </div>
                <div className="flex justify-between items-center text-xs text-slate-700">
                  <span>مستوى القلق:</span>
                  <span className="font-bold">{gadResult.severityLabel.ar}</span>
                </div>
                <p className="text-xs text-slate-600 pt-2 border-t border-slate-200">
                  {gadResult.clinicalRecommendation.ar}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 6. OPTICAL PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "optical" && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Cylinder Transposition */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Eye className="w-4 h-4 text-sky-600" />
                  تحويل الوصفة البصرية (Cylinder Transposition)
                </h3>
                <span className="text-[10px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded font-mono font-bold">
                  Optical Physics
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">الكروي Sph</label>
                  <input
                    type="number"
                    step="0.25"
                    value={sphere}
                    onChange={(e) => setSphere(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs font-mono text-center"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">الأسطواني Cyl</label>
                  <input
                    type="number"
                    step="0.25"
                    value={cylinder}
                    onChange={(e) => setCylinder(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs font-mono text-center"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">المحور Axis</label>
                  <input
                    type="number"
                    value={axis}
                    onChange={(e) => setAxis(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs font-mono text-center"
                  />
                </div>
              </div>

              <div className="mt-4 p-4 bg-sky-50 border border-sky-200 rounded-xl space-y-2">
                <div className="text-xs text-sky-900 font-bold">الوصفة المحولة (Transposed Form):</div>
                <div className="text-center font-mono font-black text-sm text-sky-800 tracking-wider">
                  Sph: {transpositionResult.sphereDiopters > 0 ? `+${transpositionResult.sphereDiopters}` : transpositionResult.sphereDiopters} | 
                  Cyl: {transpositionResult.cylinderDiopters > 0 ? `+${transpositionResult.cylinderDiopters}` : transpositionResult.cylinderDiopters} | 
                  Axis: {transpositionResult.axisDegrees}°
                </div>
              </div>
            </div>

            {/* SRK/T IOL & IOP Correction */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-sky-600" />
                  حاسبة العدسة داخل العين وضغط العين (SRK/T & IOP)
                </h3>
                <span className="text-[10px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded font-mono font-bold">
                  Retzlaff 1990
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">ضغط العين المقاس (IOP)</label>
                  <input
                    type="number"
                    value={measuredIop}
                    onChange={(e) => setMeasuredIop(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">سمك القرنية CCT (ميكرون)</label>
                  <input
                    type="number"
                    value={cctMicrons}
                    onChange={(e) => setCctMicrons(Number(e.target.value))}
                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800">ضغط العين المصحح لسمك القرنية:</span>
                  <span className="font-mono font-black text-sm text-sky-700">{iopResult.correctedIopMmHg} mmHg</span>
                </div>
                <div className="flex justify-between items-center text-slate-500">
                  <span>قوة عدسة الكتاركت المقدرة (SRK/T IOL):</span>
                  <span className="font-mono font-bold text-slate-800">{srktResult.recommendedIolPowerDiopters} D</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 7. PHYSIOTHERAPY & REHABILITATION PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "physiotherapy" && (
        <div className="mt-6 space-y-6">
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  وحدة العلاج الطبيعي والتأهيل الحركي (Physiotherapy & Rehabilitation)
                </h3>
                <p className="text-xs text-slate-500">
                  مؤشر عجز الظهر (ODI v2.1a)، قياس المدى الحركي للمفاصل (AAOS ROM)، ومقياس التوازن وخطر السقوط (TUG)
                </p>
              </div>
            </div>
            <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-3 py-1 rounded-full">
              Fairbank & AAOS Norms
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Oswestry Low Back Disability Index (ODI) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  مؤشر أوسويستري لعجز آلام الظهر (ODI v2.1a)
                </h3>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-mono font-bold">
                  Fairbank 2000
                </span>
              </div>

              <div className="space-y-3 mt-4 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>شدة الألم:</span>
                    <span className="font-bold text-emerald-700">{odiPain} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    value={odiPain}
                    onChange={(e) => setOdiPain(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>العناية الشخصية:</span>
                    <span className="font-bold text-emerald-700">{odiCare} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    value={odiCare}
                    onChange={(e) => setOdiCare(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>رفع الأوزان والأشياء:</span>
                    <span className="font-bold text-emerald-700">{odiLift} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    value={odiLift}
                    onChange={(e) => setOdiLift(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>المشي والقدرة على التنقل:</span>
                    <span className="font-bold text-emerald-700">{odiWalk} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    value={odiWalk}
                    onChange={(e) => setOdiWalk(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>الجلوس لفترات:</span>
                    <span className="font-bold text-emerald-700">{odiSit} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    value={odiSit}
                    onChange={(e) => setOdiSit(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </div>
              </div>

              {/* ODI Result Box */}
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800">نسبة العجز الوظيفي (ODI Score):</span>
                  <span className="font-mono font-black text-base text-emerald-700">
                    %{odiResult.percentageScore}
                  </span>
                </div>
                <div className="text-emerald-900 font-bold">{odiResult.severityLabel.ar}</div>
                <div className="text-[11px] text-slate-600 leading-relaxed border-t border-emerald-200/60 pt-2">
                  {odiResult.clinicalRecommendation.ar}
                </div>
              </div>
            </div>

            {/* Goniometry Range of Motion (AAOS) & TUG Test */}
            <div className="space-y-6">
              {/* Goniometry ROM */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-600" />
                    تقييم المدى الحركي للمفاصل (AAOS ROM)
                  </h3>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-mono font-bold">
                    AAOS Standard
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 mt-4 text-xs">
                  <div>
                    <label className="text-slate-500 block mb-1">المفصل والحركة المفحوصة:</label>
                    <select
                      value={romMovement}
                      onChange={(e) => setRomMovement(e.target.value as JointMovementId)}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-slate-50"
                    >
                      {Object.entries(AAOS_ROM_NORMS).map(([id, info]) => (
                        <option key={id} value={id}>
                          {info.nameAr} (المعيار: {info.normalDegrees}°)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-500 block mb-1">
                      الدرجة المقاسة بالجونيوميتر (بالدرجات °):
                    </label>
                    <input
                      type="number"
                      value={romDegrees}
                      onChange={(e) => setRomDegrees(Number(e.target.value))}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                      min="0"
                      max="180"
                    />
                  </div>
                </div>

                <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-700">المعيار الطبيعي المرجعي:</span>
                    <span className="font-mono font-bold text-slate-900">{romResult.normativeDegrees}°</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-700">العجز الحركي المتبقي:</span>
                    <span className="font-mono font-bold text-rose-600">{romResult.deficitDegrees}° (%{romResult.percentageDeficit})</span>
                  </div>
                  <div className="mt-1 text-emerald-800 font-bold bg-emerald-100/60 p-2 rounded-lg text-center">
                    {romResult.gradeLabel.ar}
                  </div>
                </div>
              </div>

              {/* TUG Test */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    اختبار التوازن وخطر السقوط (TUG Test)
                  </h3>
                  <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-mono font-bold">
                    Podsiadlo 1991
                  </span>
                </div>

                <div className="mt-4 text-xs">
                  <label className="text-slate-500 block mb-1">
                    الوقت المستغرق للوقوف والمشي 3 أمتار والعودة (ثوانٍ):
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={tugSec}
                    onChange={(e) => setTugSec(Math.max(1, Number(e.target.value)))}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs font-mono font-bold"
                  />
                </div>

                <div className="mt-3 p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800">تقييم خطر السقوط:</span>
                    <span className="font-bold text-amber-900">{tugResult.fallRiskAssessment.ar}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 leading-relaxed">
                    {tugResult.clinicalRecommendation.ar}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 8. OTOLARYNGOLOGY (ENT) PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "otolaryngology" && (
        <div className="mt-6 space-y-6">
          <div className="bg-cyan-50/60 border border-cyan-200 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-cyan-600 text-white rounded-xl shadow-xs">
                <Ear className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  وحدة الأنف والأذن والحنجرة وجراحة الرأس والعنق (Otolaryngology - ENT)
                </h3>
                <p className="text-xs text-slate-500">
                  مخطط قياس السمع النغمي (WHO PTA4)، فحص الدوار الحاد والجلطة الدماغية (HINTS)، وتصنيف تضخم اللوزتين
                </p>
              </div>
            </div>
            <span className="text-xs bg-cyan-100 text-cyan-800 font-bold px-3 py-1 rounded-full">
              WHO 2021 & Kattah 2009
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pure Tone Audiometry (PTA) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Ear className="w-4 h-4 text-cyan-600" />
                  مخطط قياس السمع النغمي (Pure Tone Audiometry)
                </h3>
                <span className="text-[10px] bg-cyan-50 text-cyan-700 px-2 py-0.5 rounded font-mono font-bold">
                  WHO 2021
                </span>
              </div>

              <div className="space-y-4 mt-4 text-xs">
                {/* Right Ear */}
                <div className="p-3 bg-red-50/50 border border-red-200/60 rounded-xl space-y-2">
                  <div className="flex justify-between items-center text-red-900 font-bold">
                    <span>الأذن اليمنى (Right Ear - الأحمر):</span>
                    <span className="font-mono">{audioResult.right.pta4Average} dB HL</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-500 block">500Hz</label>
                      <input
                        type="number"
                        value={right500}
                        onChange={(e) => setRight500(Number(e.target.value))}
                        className="w-full p-1 border rounded text-center text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block">1kHz</label>
                      <input
                        type="number"
                        value={right1000}
                        onChange={(e) => setRight1000(Number(e.target.value))}
                        className="w-full p-1 border rounded text-center text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block">2kHz</label>
                      <input
                        type="number"
                        value={right2000}
                        onChange={(e) => setRight2000(Number(e.target.value))}
                        className="w-full p-1 border rounded text-center text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block">4kHz</label>
                      <input
                        type="number"
                        value={right4000}
                        onChange={(e) => setRight4000(Number(e.target.value))}
                        className="w-full p-1 border rounded text-center text-xs"
                      />
                    </div>
                  </div>
                  <div className="text-[11px] text-red-800 font-medium">
                    التصنيف: {audioResult.right.gradeLabel.ar}
                  </div>
                </div>

                {/* Left Ear */}
                <div className="p-3 bg-blue-50/50 border border-blue-200/60 rounded-xl space-y-2">
                  <div className="flex justify-between items-center text-blue-900 font-bold">
                    <span>الأذن اليسرى (Left Ear - الأزرق):</span>
                    <span className="font-mono">{audioResult.left.pta4Average} dB HL</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-500 block">500Hz</label>
                      <input
                        type="number"
                        value={left500}
                        onChange={(e) => setLeft500(Number(e.target.value))}
                        className="w-full p-1 border rounded text-center text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block">1kHz</label>
                      <input
                        type="number"
                        value={left1000}
                        onChange={(e) => setLeft1000(Number(e.target.value))}
                        className="w-full p-1 border rounded text-center text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block">2kHz</label>
                      <input
                        type="number"
                        value={left2000}
                        onChange={(e) => setLeft2000(Number(e.target.value))}
                        className="w-full p-1 border rounded text-center text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block">4kHz</label>
                      <input
                        type="number"
                        value={left4000}
                        onChange={(e) => setLeft4000(Number(e.target.value))}
                        className="w-full p-1 border rounded text-center text-xs"
                      />
                    </div>
                  </div>
                  <div className="text-[11px] text-blue-800 font-medium">
                    التصنيف: {audioResult.left.gradeLabel.ar}
                  </div>
                </div>

                {/* Asymmetry Detection Alert */}
                <div className={`p-3 rounded-xl border text-xs leading-relaxed ${
                  audioResult.isAsymmetric
                    ? "bg-rose-50 border-rose-300 text-rose-900 font-medium"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}>
                  <div className="font-bold mb-1 flex items-center gap-1.5">
                    {audioResult.isAsymmetric ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                    الفارق السمعي بين الأذنين: {audioResult.asymmetryDifferenceDb} dB
                  </div>
                  <div>{audioResult.clinicalNote.ar}</div>
                </div>
              </div>
            </div>

            {/* HINTS Protocol & Tonsil Grading */}
            <div className="space-y-6">
              {/* HINTS Protocol */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                    بروتوكول HINTS للدوار الحاد (Stroke vs Neuritis)
                  </h3>
                  <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-mono font-bold">
                    Kattah 2009
                  </span>
                </div>

                <div className="space-y-3 mt-4 text-xs">
                  <div>
                    <label className="text-slate-600 block mb-1 font-medium">
                      1. اختبار دفعة الرأس (Head Impulse Test - HIT):
                    </label>
                    <select
                      value={hintsHeadImpulse}
                      onChange={(e) => setHintsHeadImpulse(e.target.value as HeadImpulseResult)}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-slate-50"
                    >
                      <option value="abnormal_corrective_saccade">
                        غير طبيعي / وجود حركة تصحيحية (Abnormal / Peripheral saccade)
                      </option>
                      <option value="normal">
                        طبيعي / بدون حركة تصحيحية (Normal - علامة اشتباه جلطة مركزية!)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-600 block mb-1 font-medium">
                      2. نوع الرأرأة (Nystagmus Type):
                    </label>
                    <select
                      value={hintsNystagmus}
                      onChange={(e) => setHintsNystagmus(e.target.value as NystagmusPattern)}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-slate-50"
                    >
                      <option value="unidirectional_horizontal">
                        أفقية أحادية الاتجاه (Unidirectional Horizontal - محيطية)
                      </option>
                      <option value="direction_changing_gaze_evoked">
                        متغيرة الاتجاه مع النظر الجانبي (Direction-changing - علامة جلطة!)
                      </option>
                      <option value="vertical_or_pure_torsional">
                        رأسية أو دورانية خالصة (Vertical/Torsional - علامة جلطة!)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-600 block mb-1 font-medium">
                      3. اختبار انحراف العين (Test of Skew):
                    </label>
                    <select
                      value={hintsSkew}
                      onChange={(e) => setHintsSkew(e.target.value as TestOfSkewResult)}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-slate-50"
                    >
                      <option value="no_skew">
                        لا يوجد انحراف رأسي عند التغطية (No Skew)
                      </option>
                      <option value="skew_deviation_present">
                        انحراف رأسي وحركة تصحيحية (Skew Deviation - علامة جلطة!)
                      </option>
                    </select>
                  </div>
                </div>

                {/* HINTS Result Banner */}
                <div className={`mt-4 p-4 rounded-xl border text-xs space-y-2 ${
                  hintsResult.isStrokeAlert
                    ? "bg-rose-50 border-rose-300 text-rose-950 font-medium"
                    : "bg-emerald-50 border-emerald-300 text-emerald-950"
                }`}>
                  <div className="font-bold text-sm flex items-center gap-1.5">
                    {hintsResult.isStrokeAlert ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    {hintsResult.summary.ar}
                  </div>
                  <div className="text-[11px] leading-relaxed opacity-90">
                    {hintsResult.urgentAction.ar}
                  </div>
                </div>
              </div>

              {/* Tonsil Grading */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Activity className="w-4 h-4 text-cyan-600" />
                    تصنيف تضخم اللوزتين ومجرى الهواء (Friedman Scale)
                  </h3>
                  <span className="text-[10px] bg-cyan-50 text-cyan-700 px-2 py-0.5 rounded font-mono font-bold">
                    Friedman Grades
                  </span>
                </div>

                <div className="mt-4 text-xs">
                  <label className="text-slate-500 block mb-1">درجة اللوزتين (0 إلى 4):</label>
                  <select
                    value={tonsilGrade}
                    onChange={(e) => setTonsilGrade(Number(e.target.value) as TonsilGrade)}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-slate-50"
                  >
                    <option value={0}>الدرجة 0: مستأصلة جراحياً أو ضامرة</option>
                    <option value={1}>الدرجة 1: داخل الحفرة اللوزية (خفيفة)</option>
                    <option value={2}>الدرجة 2: تمتد إلى أقل من 50% من المسافة للهاة</option>
                    <option value={3}>الدرجة 3: تضخم بارز يشغل 50-75% من البلعوم</option>
                    <option value={4}>الدرجة 4: متلامستان في المنتصف (Kissing Tonsils)</option>
                  </select>

                  <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    <div className="font-bold text-slate-800">{tonsilResult.description.ar}</div>
                    <div className="text-slate-500">
                      مستوى خطورة مجرى التنفس:{" "}
                      <span className={`font-bold ${
                        tonsilResult.airwayRisk === "high" ? "text-rose-600" : tonsilResult.airwayRisk === "moderate" ? "text-amber-600" : "text-emerald-600"
                      }`}>
                        {tonsilResult.airwayRisk === "high" ? "خطورة عالية على مجرى الهواء" : tonsilResult.airwayRisk === "moderate" ? "خطورة متوسطة" : "خطورة منخفضة"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 9. GENERAL MEDICINE & FAMILY PRACTICE PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "general" && (
        <div className="mt-6 space-y-6">
          <div className="bg-blue-50/60 border border-blue-200 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-xs">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  وحدة الطب العام والأمراض الباطنية وطب الأسرة (General & Family Medicine)
                </h3>
                <p className="text-xs text-slate-500">
                  مؤشر مخاطر السكري (ADA Risk 2024)، مصفوفة تصنيف قصور الكلى (KDIGO Heat Map)، وتصنيف ضغط الدم (ACC/AHA)
                </p>
              </div>
            </div>
            <span className="text-xs bg-blue-100 text-blue-800 font-bold px-3 py-1 rounded-full">
              ADA 2024 & KDIGO 2023
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* ADA Diabetes Risk Score */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-blue-600" />
                  حاسبة مخاطر السكري من النوع الثاني (ADA 2024 Risk Score)
                </h3>
                <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-mono font-bold">
                  ADA Standards
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">العمر: {adaAge} سنة</label>
                  <input
                    type="range"
                    min="18"
                    max="85"
                    value={adaAge}
                    onChange={(e) => setAdaAge(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">الجنس:</label>
                  <select
                    value={adaSex}
                    onChange={(e) => setAdaSex(e.target.value as "male" | "female")}
                    className="w-full p-1.5 border rounded-lg bg-slate-50"
                  >
                    <option value="male">ذكر (نقطة واحدة)</option>
                    <option value="female">أنثى (0 نقطة)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">الوزن (كجم):</label>
                  <input
                    type="number"
                    value={adaWeight}
                    onChange={(e) => setAdaWeight(Number(e.target.value))}
                    className="w-full p-1.5 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">الطول (سم):</label>
                  <input
                    type="number"
                    value={adaHeight}
                    onChange={(e) => setAdaHeight(Number(e.target.value))}
                    className="w-full p-1.5 border rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-2 mt-4 text-xs">
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adaFamily}
                    onChange={(e) => setAdaFamily(e.target.checked)}
                    className="rounded text-blue-600"
                  />
                  <span>تاريخ عائلي للسكري (أب أو أم أو إخوة)</span>
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adaHtn}
                    onChange={(e) => setAdaHtn(e.target.checked)}
                    className="rounded text-blue-600"
                  />
                  <span>تشخيص سابق بارتفاع ضغط الدم</span>
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!adaActive}
                    onChange={(e) => setAdaActive(!e.target.checked)}
                    className="rounded text-blue-600"
                  />
                  <span>قلة النشاط البدني / خمول حركي</span>
                </label>
              </div>

              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800">مجموع نقاط الخطر (Score):</span>
                  <span className="font-mono font-black text-base text-blue-700">{adaResult.score} / 11</span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>مؤشر كتلة الجسم المحسوب (BMI):</span>
                  <span className="font-mono font-bold text-slate-800">{adaResult.calculatedBmi} kg/m²</span>
                </div>
                <div className="font-bold text-blue-900 border-t border-blue-200/60 pt-2">
                  {adaResult.riskLabel.ar}
                </div>
                <div className="text-[11px] text-slate-600 leading-relaxed">
                  {adaResult.recommendation.ar}
                </div>
              </div>
            </div>

            {/* KDIGO CKD Staging & Blood Pressure */}
            <div className="space-y-6">
              {/* KDIGO Heat Map */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-600" />
                    مصفوفة اعتلال الكلى المزمن (KDIGO 2023 Heat Map)
                  </h3>
                  <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-mono font-bold">
                    KDIGO Grid
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                  <div>
                    <label className="text-slate-500 block mb-1">معدل الترشيح الكبيبي eGFR:</label>
                    <input
                      type="number"
                      value={ckdEgfr}
                      onChange={(e) => setCkdEgfr(Number(e.target.value))}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs font-mono font-bold"
                    />
                    <span className="text-[10px] text-slate-400">مل/دقيقة/1.73م²</span>
                  </div>
                  <div>
                    <label className="text-slate-500 block mb-1">نسبة الزلال للكرياتينين UACR:</label>
                    <input
                      type="number"
                      value={ckdUacr}
                      onChange={(e) => setCkdUacr(Number(e.target.value))}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs font-mono font-bold"
                    />
                    <span className="text-[10px] text-slate-400">مجم/جم</span>
                  </div>
                </div>

                <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800">مرحلة القصور الكلوي:</span>
                    <span className="font-mono font-bold text-blue-800">{ckdResult.egfrStage} / {ckdResult.uacrStage}</span>
                  </div>
                  <div className="font-bold text-slate-900">{ckdResult.riskLabel.ar}</div>
                  <div className="text-slate-600 text-[11px]">
                    <span className="font-bold">تكرار المتابعة الموصى به:</span> {ckdResult.monitoringFrequency.ar}
                  </div>
                  <div className="text-[11px] text-slate-600 leading-relaxed border-t border-slate-200 pt-2">
                    {ckdResult.clinicalAdvice.ar}
                  </div>
                </div>
              </div>

              {/* ACC/AHA Blood Pressure Classification */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Heart className="w-4 h-4 text-blue-600" />
                    تصنيف ضغط الدم (ACC/AHA 2017 Guidelines)
                  </h3>
                  <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-mono font-bold">
                    AHA Guidelines
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                  <div>
                    <label className="text-slate-500 block mb-1">الانقباضي (SBP):</label>
                    <input
                      type="number"
                      value={bpSbp}
                      onChange={(e) => setBpSbp(Number(e.target.value))}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 block mb-1">الانبساطي (DBP):</label>
                    <input
                      type="number"
                      value={bpDbp}
                      onChange={(e) => setBpDbp(Number(e.target.value))}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="mt-3 p-3 bg-blue-50/60 border border-blue-200 rounded-xl space-y-1 text-xs">
                  <div className="font-bold text-blue-900">{bpResult.categoryLabel.ar}</div>
                  <div className="text-[11px] text-slate-600 leading-relaxed">{bpResult.actionAdvice.ar}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 10. POLYCLINIC HUB & CROSS-SPECIALTY COORDINATION PANEL */}
      {/* ====================================================================== */}
      {activeSpecialty === "polyclinic" && (
        <div className="mt-6 space-y-6">
          <div className="bg-violet-50/60 border border-violet-200 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-violet-600 text-white rounded-xl shadow-xs">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  وحدة مجمع العيادات والتنسيق بين التخصصات الطبية (Polyclinic Hub & MDT)
                </h3>
                <p className="text-xs text-slate-500">
                  إدارة الإحالات الطبية المتبادلة بين الأقسام، خطط الفريق الطبي متعدد التخصصات (MDT)، وبروتوكولات التسليم
                </p>
              </div>
            </div>
            <span className="text-xs bg-violet-100 text-violet-800 font-bold px-3 py-1 rounded-full">
              JCI Handover & WHO MDT
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Inter-departmental Referral Generator */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Send className="w-4 h-4 text-violet-600" />
                  أمر الإحالة الطبية الداخلي بين الأقسام (Clinical Referral)
                </h3>
                <span className="text-[10px] bg-violet-50 text-violet-700 px-2 py-0.5 rounded font-mono font-bold">
                  JCI Standard
                </span>
              </div>

              <div className="space-y-3 mt-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-500 block mb-1">القسم المحيل (Source):</label>
                    <select
                      value={refSource}
                      onChange={(e) => setRefSource(e.target.value as ModuleId)}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-slate-50"
                    >
                      <option value="general">الطب العام والباطنة</option>
                      <option value="pediatrics">طب الأطفال</option>
                      <option value="cardiology">أمراض القلب</option>
                      <option value="obstetrics_gynecology">النساء والتوليد</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-500 block mb-1">القسم المحال إليه (Destination):</label>
                    <select
                      value={refDest}
                      onChange={(e) => setRefDest(e.target.value as ModuleId)}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-slate-50"
                    >
                      <option value="cardiology">أمراض القلب والأوعية</option>
                      <option value="optical">العيون والبصريات</option>
                      <option value="physiotherapy">العلاج الطبيعي والتأهيل</option>
                      <option value="otolaryngology">الأنف والأذن والحنجرة</option>
                      <option value="psychiatry">الطب النفسي</option>
                      <option value="nutrition">التغذية العلاجية</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">درجة الأولوية السريرية (Urgency):</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setRefUrgency("routine")}
                      className={`p-2 rounded-lg text-center font-bold border transition-all ${
                        refUrgency === "routine"
                          ? "bg-slate-800 text-white border-slate-800 shadow-xs"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      عادي (7 أيام)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRefUrgency("priority")}
                      className={`p-2 rounded-lg text-center font-bold border transition-all ${
                        refUrgency === "priority"
                          ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      أولوية (48 ساعة)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRefUrgency("urgent")}
                      className={`p-2 rounded-lg text-center font-bold border transition-all ${
                        refUrgency === "urgent"
                          ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                          : "bg-rose-50 text-rose-800 border-rose-200"
                      }`}
                    >
                      عاجل (ساعتان)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">البيان السريري وسبب الإحالة:</label>
                  <textarea
                    rows={2}
                    value={refIndication}
                    onChange={(e) => setRefIndication(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Referral Output Card */}
              <div className="mt-4 p-4 bg-violet-50 border border-violet-200 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800">رقم أمر الإحالة المعتمد:</span>
                  <span className="font-mono font-bold text-violet-700">{referralResult.referralId}</span>
                </div>
                <div className="text-violet-900 font-bold">{referralResult.urgencyLabel.ar}</div>
                <div className="text-[11px] text-slate-600 leading-relaxed border-t border-violet-200/60 pt-2">
                  <span className="font-bold text-slate-800">بروتوكول التسليم:</span> {referralResult.handoverProtocolAdvice.ar}
                </div>
              </div>
            </div>

            {/* Multidisciplinary Team Plan */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Layers className="w-4 h-4 text-violet-600" />
                  خطة الفريق الطبي متعدد التخصصات (MDT Care Plan)
                </h3>
                <span className="text-[10px] bg-violet-50 text-violet-700 px-2 py-0.5 rounded font-mono font-bold">
                  WHO Integrated Care
                </span>
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-800">الأقسام الطبية المشتركة في الرعاية:</span>
                    <span className="font-bold text-violet-700">{mdtPlan.activeSpecialtiesCount} تخصصات</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    القلب والأوعية الدموية · الباطنة العامة وأمراض الكلى · طب وجراحة العيون
                  </div>
                </div>

                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    حالة التنسيق السريري الموحد:
                  </div>
                  <div className="text-[11px] text-slate-700 leading-relaxed">{mdtPlan.coordinationStatus.ar}</div>
                </div>

                <div className="space-y-2 mt-2">
                  <div className="font-bold text-slate-700">إجراءات المتابعة المجدولة عبر الأقسام:</div>
                  {mdtPlan.unifiedActionItems.map((item, idx) => (
                    <div key={idx} className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-start gap-2">
                      <span className="w-2 h-2 rounded-full bg-violet-600 mt-1.5 shrink-0" />
                      <div className="text-[11px] text-slate-700 leading-relaxed">{item.actionAr}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
