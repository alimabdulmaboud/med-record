import { describe, it, expect } from "vitest";
import {
  analyzeRefraction,
  calculateIolPower,
  evaluateIOP,
  transposeCylinder,
} from "./service";
import type {
  RefractionInput,
  IolCalculationInput,
  IopMeasurementInput,
} from "./types";

describe("Optical Service — Refraction & Cylinder Transposition", () => {
  it("transposes minus cylinder to plus cylinder accurately", () => {
    // +2.00 / -1.00 x 90° -> +1.00 / +1.00 x 180°
    const transposed = transposeCylinder({
      sphereDiopters: 2.0,
      cylinderDiopters: -1.0,
      axisDegrees: 90,
    });
    expect(transposed.sphereDiopters).toBe(1.0);
    expect(transposed.cylinderDiopters).toBe(1.0);
    expect(transposed.axisDegrees).toBe(180);
  });

  it("calculates spherical equivalent and detects anisometropia", () => {
    const input: RefractionInput = {
      rightEye: {
        sphereDiopters: 2.0,
        cylinderDiopters: -1.0,
        axisDegrees: 90,
      },
      leftEye: {
        sphereDiopters: -4.0,
        cylinderDiopters: 0.0,
        axisDegrees: 180,
      },
      pupillaryDistanceMm: 63,
    };
    const result = analyzeRefraction(input);
    // OD SE = 2.0 + (-0.5) = +1.50 D
    expect(result.rightEye.sphericalEquivalent).toBe(1.5);
    expect(result.rightEye.isHyperopic).toBe(true);
    expect(result.rightEye.isAstigmatic).toBe(true);

    // OS SE = -4.00 D
    expect(result.leftEye.sphericalEquivalent).toBe(-4.0);
    expect(result.leftEye.isMyopic).toBe(true);

    // Absolute difference = 5.5 D (>= 2.0 D -> Anisometropia)
    expect(result.isAnisometropic).toBe(true);
  });
});

describe("Optical Service — IOL Power Calculation (SRK/T)", () => {
  it("calculates standard emmetropic IOL power for normal axial length", () => {
    const input: IolCalculationInput = {
      axialLengthMm: 23.5,
      k1Diopters: 43.5,
      k2Diopters: 44.5,
      aConstant: 118.4,
      targetRefractionDiopters: 0.0,
    };
    const result = calculateIolPower(input);
    expect(result.averageKDiopters).toBe(44.0);
    expect(result.recommendedIolPowerDiopters).toBe(20.0);
    expect(result.axialLengthCategory).toBe("normal (22.0 - 24.5 mm)");
  });

  it("adjusts IOL power for long myopic eyes", () => {
    const input: IolCalculationInput = {
      axialLengthMm: 26.5,
      k1Diopters: 43.0,
      k2Diopters: 43.0,
      aConstant: 118.4,
      targetRefractionDiopters: 0.0,
    };
    const result = calculateIolPower(input);
    expect(result.recommendedIolPowerDiopters).toBeLessThan(15.0);
    expect(result.axialLengthCategory).toBe("long (> 24.5 mm)");
  });
});

describe("Optical Service — Intraocular Pressure & Pachymetry Correction (AAO)", () => {
  it("returns normal IOP when CCT is standard (545 µm)", () => {
    const input: IopMeasurementInput = {
      measuredIopMmHg: 16,
      centralCornealThicknessMicrons: 545,
    };
    const result = evaluateIOP(input);
    expect(result.correctedIopMmHg).toBe(16);
    expect(result.cctCorrectionFactorMmHg).toBe(0);
    expect(result.status).toBe("normal");
  });

  it("unmasks ocular hypertension hidden by a thin cornea", () => {
    const input: IopMeasurementInput = {
      measuredIopMmHg: 20,
      centralCornealThicknessMicrons: 495, // 50 µm thinner than 545 -> add ~2.5 mmHg
    };
    const result = evaluateIOP(input);
    expect(result.correctedIopMmHg).toBe(22.5);
    expect(result.status).toBe("ocular_hypertension");
    expect(result.statusLabel.ar).toContain("ارتفاع ضغط العين");
  });

  it("flags severe pressure elevation requiring urgent management", () => {
    const input: IopMeasurementInput = {
      measuredIopMmHg: 35,
      centralCornealThicknessMicrons: 545,
    };
    const result = evaluateIOP(input);
    expect(result.status).toBe("severe_elevation");
    expect(result.clinicalRecommendation.ar).toContain("ارتفاع حاد يستلزم التدخل العاجل");
  });
});
