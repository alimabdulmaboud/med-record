import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { evaluateVitalMeasurement } from "@/lib/med-record/vitals-evaluator";
import { calculateGrowthPercentiles } from "@/lib/med-record/who-growth";
import { calculatePersonAge, createFamilyService } from "@/lib/family/service";
import type { CreateMeasurementInput, GrowthPercentilesData } from "@/types/measurements";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const personId = searchParams.get("personId");
  if (!personId) {
    return NextResponse.json({ error: "personId is required" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("person_measurements")
    .select("*")
    .eq("person_id", personId)
    .is("archived_at", null)
    .order("recorded_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ measurements: data || [] });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const input = (await request.json()) as CreateMeasurementInput;
    if (!input?.person_id || !input?.measurement_type || !input?.values) {
      return NextResponse.json(
        { error: "person_id, measurement_type, and values are required" },
        { status: 400 }
      );
    }

    const familyService = createFamilyService(supabase);
    const person = await familyService.getPersonById(input.person_id);
    if (!person) {
      return NextResponse.json({ error: "Person not found" }, { status: 404 });
    }

    const recordedAt = input.recorded_at || new Date().toISOString();
    const age = calculatePersonAge(person.birth_date, new Date(recordedAt));

    let isAbnormal = false;
    let severity: "normal" | "low" | "high" | "critical" = "normal";
    let labelAr: string | undefined;
    let labelEn: string | undefined;
    let normalRange: string | undefined;
    let adviceAr: string | undefined;

    if (
      ["blood_pressure", "blood_glucose", "heart_rate", "spo2", "temperature"].includes(
        input.measurement_type
      )
    ) {
      const evalType =
        input.measurement_type === "blood_glucose" ? "blood_sugar" : input.measurement_type;
      const evalValues: Record<string, any> = {
        ...input.values,
        context: input.values.meal_context || "random",
      };
      const evalResult = evaluateVitalMeasurement(evalType as any, evalValues as any);
      isAbnormal = evalResult.isAbnormal;
      severity = evalResult.severity;
      labelAr = evalResult.labelAr;
      labelEn = evalResult.labelEn;
      normalRange = evalResult.normalRange;
      adviceAr = evalResult.adviceAr;
    }

    let percentiles: GrowthPercentilesData | undefined;
    const hasGrowthValues =
      input.values.weight_kg !== undefined ||
      input.values.height_cm !== undefined ||
      input.values.head_circumference_cm !== undefined;

    if (hasGrowthValues && age.isChild) {
      const growthRes = calculateGrowthPercentiles({
        birthDate: person.birth_date,
        evaluationDate: recordedAt,
        sex: person.sex,
        weightKg: input.values.weight_kg,
        heightCm: input.values.height_cm,
        headCircumferenceCm: input.values.head_circumference_cm,
      });

      percentiles = {
        age_in_days: growthRes.ageInDays,
        age_in_months: growthRes.ageInMonths,
        weight_for_age_percentile: growthRes.weightForAgePercentile,
        height_for_age_percentile: growthRes.heightForAgePercentile,
        head_circumference_percentile: growthRes.headCircumferencePercentile,
        weight_for_age_zscore: growthRes.weightForAgeZScore,
        height_for_age_zscore: growthRes.heightForAgeZScore,
        head_circumference_zscore: growthRes.headCircumferenceZScore,
        classification: {
          weight: growthRes.classification.weight,
          height: growthRes.classification.height,
          head_circumference: growthRes.classification.headCircumference,
        },
      };

      if (growthRes.isAbnormal) {
        isAbnormal = true;
        severity = "high";
      }
    }

    const { data, error } = await supabase
      .from("person_measurements")
      .insert({
        family_id: person.family_id,
        person_id: person.id,
        measurement_type: input.measurement_type,
        values: input.values,
        unit: input.unit || "",
        is_abnormal: isAbnormal,
        severity,
        label_ar: labelAr || null,
        label_en: labelEn || null,
        normal_range: normalRange || null,
        advice_ar: adviceAr || null,
        percentiles: percentiles || null,
        notes: input.notes || null,
        recorded_at: recordedAt,
      })
      .select()
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to save measurement" },
        { status: 400 }
      );
    }

    return NextResponse.json({ measurement: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Invalid request" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from("person_measurements")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
