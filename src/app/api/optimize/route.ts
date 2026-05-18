import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { targets, excludedFoods, customFoods } = body;

    // We must format targets to match NutrientRequirements schema
    // The incoming `targets` object has keys matching the RDA reference.
    const requirements = Object.keys(targets).reduce((acc: any, key) => {
      acc[key] = {
        minimum: targets[key].min !== null && targets[key].min !== "" ? Number(targets[key].min) : null,
        maximum: targets[key].max !== null && targets[key].max !== "" ? Number(targets[key].max) : null
      };
      return acc;
    }, {});

    const payload = {
      excluded_food_codes: excludedFoods || [],
      price_overrides: [],
      custom_foods: customFoods || [],
      requirements
    };

    const response = await fetch("https://dashboard-api.whitesea-02345cb2.canadacentral.azurecontainerapps.io/optimize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("Backend error:", text);
      return NextResponse.json({ error: "Failed to run optimization engine" }, { status: response.status });
    }

    const data = await response.json();

    // Map backend response back to our UI format
    const foodCombination = data.portions.reduce((acc: any, portion: any) => {
      acc[portion.food_code] = portion.grams;
      return acc;
    }, {});

    return NextResponse.json({
      feasible: data.feasible,
      resultCost: data.total_cost_pence_daily / 100,
      nutrientTotals: data.nutrient_totals,
      foodCombination
    });
  } catch (error) {
    console.error("Optimization error:", error);
    return NextResponse.json({ error: "Failed to run optimization engine" }, { status: 500 });
  }
}
