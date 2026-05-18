"use client";

import { useState, useEffect } from "react";
import { 
  Activity, ArrowRight, CheckCircle2, ChevronRight, 
  DollarSign, AlertCircle, RefreshCw, SlidersHorizontal, Package, Leaf, Info, X, Plus
} from "lucide-react";
import rdaData from "@/data/rda-reference.json";
import foodDatabase from "@/data/food-database.json";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from "recharts";

type NutrientLimits = { min: number | null; max: number | null };
type TargetsState = Record<string, NutrientLimits>;

export default function NutrientDashboard() {
  const [activeTab, setActiveTab] = useState<"profile" | "database" | "results">("database");
  const [targets, setTargets] = useState<TargetsState>({});
  const [excludedFoods, setExcludedFoods] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [combinationDetails, setCombinationDetails] = useState<any>({});
  const [selectedCoverageNutrient, setSelectedCoverageNutrient] = useState<string | null>(null);

  // Custom Foods State
  const [customFoods, setCustomFoods] = useState<any[]>([]);
  const [isAddCustomModalOpen, setIsAddCustomModalOpen] = useState(false);
  const [newCustomFood, setNewCustomFood] = useState<any>({
    food_name: "",
    cost_per_100g_cents: 0,
    nutrients: {}
  });

  // Search and Pagination for Database
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  // Food Details Modal State
  const [selectedFoodDetails, setSelectedFoodDetails] = useState<any>(null);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Initialize targets from RDA
  useEffect(() => {
    const initialTargets: TargetsState = {};
    Object.keys(rdaData).forEach((key) => {
      initialTargets[key] = { 
        min: (rdaData as any)[key].minimum, 
        max: (rdaData as any)[key].maximum 
      };
    });
    setTargets(initialTargets);
  }, []);

  const handleOptimize = async () => {
    setIsLoading(true);
    setActiveTab("results");
    
    try {
      const response = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets, excludedFoods, customFoods })
      });
      
      const data = await response.json();
      setResults(data);

      if (data.feasible) {
        const details: any = {};
        Promise.all(Object.keys(data.foodCombination).map(async (foodId) => {
          try {
            const resp = await fetch(`https://dashboard-api.whitesea-02345cb2.canadacentral.azurecontainerapps.io/foods/${foodId}/nutrients`);
            if (resp.ok) details[foodId] = await resp.json();
          } catch (e) {}
        })).then(() => {
          setCombinationDetails(details);
        });
      }

    } catch (error) {
      console.error("Failed to optimize:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleFoodExclusion = (foodId: string) => {
    setExcludedFoods(prev => 
      prev.includes(foodId) ? prev.filter(id => id !== foodId) : [...prev, foodId]
    );
  };

  const handleTargetChange = (nutrient: string, bound: "min" | "max", value: string) => {
    const numValue = value === "" ? null : Number(value);
    setTargets(prev => ({
      ...prev,
      [nutrient]: { ...prev[nutrient], [bound]: numValue }
    }));
  };

  const filteredFoods = foodDatabase.filter(food => 
    food.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    food.id.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalPages = Math.ceil(filteredFoods.length / itemsPerPage);
  const currentFoods = filteredFoods.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleOpenDetails = async (e: React.MouseEvent, foodId: string) => {
    e.stopPropagation();
    setIsModalOpen(true);
    setIsDetailsLoading(true);
    setSelectedFoodDetails(null);
    
    // Check if it's a custom food first
    const customMatch = customFoods.find(cf => cf.food_name === foodId); // Using name as ID for custom
    if (customMatch) {
      setSelectedFoodDetails(customMatch);
      setIsDetailsLoading(false);
      return;
    }

    try {
      const res = await fetch(`https://dashboard-api.whitesea-02345cb2.canadacentral.azurecontainerapps.io/foods/${foodId}/nutrients`);
      if (res.ok) {
        const data = await res.json();
        setSelectedFoodDetails(data);
      }
    } catch (error) {
      console.error("Failed to fetch details", error);
    } finally {
      setIsDetailsLoading(false);
    }
  };

  const handleOpenAddCustom = () => {
    const initNutrients: any = {};
    Object.keys(rdaData).forEach(k => initNutrients[k] = 0);
    setNewCustomFood({
      food_name: "",
      cost_per_100g_cents: 0,
      nutrients: initNutrients
    });
    setIsAddCustomModalOpen(true);
  };

  const handleSaveCustomFood = () => {
    if (!newCustomFood.food_name) return;
    setCustomFoods(prev => [...prev, newCustomFood]);
    setIsAddCustomModalOpen(false);
  };

  const renderNutrientSection = (title: string, keys: string[]) => {
    if (!selectedFoodDetails || !selectedFoodDetails.nutrients) return null;
    return (
      <div className="mb-6">
        <h4 className="text-sm font-bold text-primary tracking-widest uppercase mb-3 border-b border-border pb-1">{title}</h4>
        <div className="flex flex-col gap-2">
          {keys.map(key => {
            const val = selectedFoodDetails.nutrients[key];
            return (
              <div key={key} className="flex justify-between items-center text-sm border-b border-border/50 pb-1">
                <span className="text-muted-foreground">{key}</span>
                <span className="font-semibold">{val !== 0 && val ? val : "—"}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <div className="w-full md:w-72 border-r border-border bg-card/50 p-6 flex flex-col gap-6 hidden md:flex shrink-0">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 text-primary font-bold text-xl">
            <Leaf className="w-6 h-6 shrink-0" />
            <span>NutrientOptimizer</span>
          </div>
          
          <div className="text-xs text-muted-foreground bg-background/50 p-3 rounded-lg border border-border/50 leading-relaxed">
            This is a food and diet optimization application which uses concepts such as linear programming and data optimization to achieve nutritional needs while aiming for the lowest cost.
          </div>
        </div>
        
        <nav className="flex flex-col gap-2 mt-2">
          <button 
            onClick={() => setActiveTab("database")}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === "database" ? "bg-primary/10 text-primary" : "hover:bg-accent text-muted-foreground hover:text-foreground"}`}
          >
            <Package className="w-5 h-5" />
            <span className="font-medium">Food Database</span>
          </button>

          <button 
            onClick={() => setActiveTab("profile")}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === "profile" ? "bg-primary/10 text-primary" : "hover:bg-accent text-muted-foreground hover:text-foreground"}`}
          >
            <SlidersHorizontal className="w-5 h-5" />
            <span className="font-medium">Requirements</span>
          </button>

          <button 
            onClick={() => setActiveTab("results")}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === "results" ? "bg-primary/10 text-primary" : "hover:bg-accent text-muted-foreground hover:text-foreground"}`}
          >
            <Activity className="w-5 h-5" />
            <span className="font-medium">Optimal Plan</span>
          </button>
        </nav>

        <div className="mt-auto">
          <button 
            onClick={handleOptimize}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white p-3 rounded-xl font-semibold transition-all disabled:opacity-50"
          >
            {isLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
            Run Optimizer
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          
          {/* Requirements Tab */}
          {activeTab === "profile" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8">
                <h2 className="text-3xl font-bold tracking-tight mb-2">Nutritional Requirements</h2>
                <p className="text-muted-foreground">Adjust your daily minimum and maximum bounds for all 35 tracked nutrients.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.keys(rdaData).map((nutrient) => {
                  const niceName = nutrient; // Keys are already nice like "Energy (cal)"
                  return (
                    <div key={nutrient} className="glassmorphism p-4 rounded-xl flex flex-col gap-3">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-sm">{niceName}</span>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-xs text-muted-foreground mb-1 block">Min</label>
                          <input 
                            type="number" 
                            className="w-full bg-background border border-border rounded-lg p-2 text-sm focus:ring-1 focus:ring-primary outline-none"
                            value={targets[nutrient]?.min ?? ""}
                            onChange={(e) => handleTargetChange(nutrient, "min", e.target.value)}
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-muted-foreground mb-1 block">Max</label>
                          <input 
                            type="number" 
                            className="w-full bg-background border border-border rounded-lg p-2 text-sm focus:ring-1 focus:ring-primary outline-none"
                            value={targets[nutrient]?.max ?? ""}
                            onChange={(e) => handleTargetChange(nutrient, "max", e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Database Tab */}
          {activeTab === "database" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col h-full">
              <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight mb-2">Food Database</h2>
                  <p className="text-muted-foreground">Select which foods the optimizer is allowed to consider. Uncheck to exclude.</p>
                </div>
                
                <div className="flex flex-col gap-2 w-full md:w-auto shrink-0">
                  <button 
                    onClick={handleOpenAddCustom}
                    className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-2 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add Food
                  </button>
                  <button 
                    onClick={() => setExcludedFoods([])}
                    className="w-full bg-card hover:bg-accent border border-border text-foreground font-medium py-2 px-4 rounded-xl transition-colors"
                  >
                    Include All
                  </button>
                  <button 
                    onClick={() => setExcludedFoods(foodDatabase.map(f => f.id))}
                    className="w-full bg-card hover:bg-accent border border-border text-foreground font-medium py-2 px-4 rounded-xl transition-colors"
                  >
                    Exclude All
                  </button>
                </div>
              </div>

              <div className="mb-4 relative">
                <input 
                  type="text" 
                  placeholder="Search foods..." 
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1); // Reset to page 1 on search
                  }}
                  className="w-full bg-card border border-border rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-primary shadow-sm"
                />
              </div>

              {customFoods.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-bold tracking-widest uppercase text-muted-foreground mb-3">Custom Foods</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {customFoods.map((food, idx) => {
                      const isExcluded = excludedFoods.includes(food.food_name);
                      return (
                        <div 
                          key={`custom-${idx}`}
                          onClick={() => toggleFoodExclusion(food.food_name)}
                          className={`cursor-pointer p-4 rounded-xl border flex justify-between items-center transition-all border-dashed ${isExcluded ? 'bg-background border-border opacity-60' : 'bg-card border-primary shadow-[0_0_15px_rgba(16,185,129,0.05)]'}`}
                        >
                          <div className="flex-1 pr-4">
                            <h4 className="font-semibold text-lg line-clamp-1">{food.food_name}</h4>
                            <p className="text-sm text-muted-foreground">${(food.cost_per_100g_cents / 100).toFixed(2)} / 100g</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <button 
                              onClick={(e) => handleOpenDetails(e, food.food_name)}
                              className="p-2 rounded-full hover:bg-accent text-muted-foreground transition-colors"
                            >
                              <Info className="w-5 h-5" />
                            </button>
                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${isExcluded ? 'border-muted-foreground' : 'border-primary bg-primary text-white'}`}>
                              {!isExcluded && <CheckCircle2 className="w-4 h-4" />}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <h3 className="text-sm font-bold tracking-widest uppercase text-muted-foreground mb-3">Database</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {currentFoods.map((food) => {
                  const isExcluded = excludedFoods.includes(food.id);
                  return (
                    <div 
                      key={food.id} 
                      onClick={() => toggleFoodExclusion(food.id)}
                      className={`cursor-pointer p-4 rounded-xl border flex justify-between items-center transition-all ${isExcluded ? 'bg-background border-border opacity-60' : 'bg-card border-primary/30 shadow-[0_0_15px_rgba(16,185,129,0.05)]'}`}
                    >
                      <div className="flex-1 pr-4">
                        <h4 className="font-semibold text-lg line-clamp-1">{food.name}</h4>
                        <p className="text-sm text-muted-foreground">${food.cost_per_100g.toFixed(2)} / 100g</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={(e) => handleOpenDetails(e, food.id)}
                          className="p-2 rounded-full hover:bg-accent text-muted-foreground transition-colors"
                        >
                          <Info className="w-5 h-5" />
                        </button>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${isExcluded ? 'border-muted-foreground' : 'border-primary bg-primary text-white'}`}>
                          {!isExcluded && <CheckCircle2 className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-auto pt-6 border-t border-border">
                  <button 
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => prev - 1)}
                    className="px-4 py-2 rounded-lg bg-card border border-border disabled:opacity-50 hover:bg-accent transition-colors"
                  >
                    Previous
                  </button>
                  <span className="text-muted-foreground text-sm font-medium">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button 
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    className="px-4 py-2 rounded-lg bg-card border border-border disabled:opacity-50 hover:bg-accent transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Results Tab */}
          {activeTab === "results" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8 flex flex-col md:flex-row justify-between items-end gap-4 border-b border-border pb-6">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight mb-2">Optimal Diet Plan</h2>
                  <p className="text-muted-foreground">The absolute most cost-effective grocery list satisfying your constraints.</p>
                </div>
                {results && results.feasible && (
                  <div className="flex gap-6 text-right">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Daily Cost</p>
                      <p className="text-3xl font-bold text-primary flex items-center justify-end">
                        <DollarSign className="w-6 h-6" />
                        {results.resultCost.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Monthly Cost</p>
                      <p className="text-xl font-bold text-muted-foreground flex items-center justify-end">
                        <DollarSign className="w-4 h-4" />
                        {(results.resultCost * 30.437).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Yearly Cost</p>
                      <p className="text-xl font-bold text-muted-foreground flex items-center justify-end">
                        <DollarSign className="w-4 h-4" />
                        {(results.resultCost * 365.25).toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {!results && !isLoading && (
                <div className="glassmorphism p-12 rounded-2xl flex flex-col items-center text-center">
                  <Activity className="w-16 h-16 text-muted-foreground mb-4 opacity-50" />
                  <h3 className="text-xl font-semibold mb-2">No Results Yet</h3>
                  <p className="text-muted-foreground">Run the optimizer to generate your diet plan.</p>
                  <button 
                    onClick={handleOptimize}
                    className="mt-6 bg-primary text-white px-6 py-2 rounded-lg font-medium"
                  >
                    Run Now
                  </button>
                </div>
              )}

              {isLoading && (
                <div className="glassmorphism p-12 rounded-2xl flex flex-col items-center justify-center min-h-[300px]">
                  <RefreshCw className="w-12 h-12 text-primary animate-spin mb-4" />
                  <p className="text-lg font-medium animate-pulse">Running Simplex Algorithm...</p>
                </div>
              )}

              {results && !results.feasible && (
                <div className="bg-destructive/10 border border-destructive/30 p-8 rounded-2xl flex flex-col items-center text-center">
                  <AlertCircle className="w-16 h-16 text-destructive mb-4" />
                  <h3 className="text-2xl font-bold text-destructive mb-2">Mathematically Infeasible</h3>
                  <p className="text-destructive/80 max-w-md">
                    No combination of the available foods can satisfy all your minimum and maximum nutritional constraints simultaneously. Try loosening your bounds or including more foods.
                  </p>
                </div>
              )}

              {results && results.feasible && (
                <div className="space-y-8">
                  {/* Grocery List */}
                  <div className="glassmorphism p-6 rounded-2xl">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                      <Package className="w-5 h-5 text-primary" />
                      Daily Shopping List
                    </h3>
                    <div className="grid gap-3">
                      {Object.keys(results.foodCombination).map((foodId) => {
                        const amount = results.foodCombination[foodId];
                        if (amount < 1) return null; // Hide effectively zero amounts
                        const food = foodDatabase.find(f => f.id === foodId);
                        const cost = (amount / 100) * (food?.cost_per_100g || 0);

                        return (
                          <div key={foodId} className="flex justify-between items-center p-4 bg-background/50 rounded-xl border border-border">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center font-bold text-sm">
                                {amount.toFixed(0)}g
                              </div>
                              <span className="font-medium text-lg">{food?.name || foodId}</span>
                            </div>
                            <span className="text-primary font-semibold">${cost.toFixed(2)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Nutritional Coverage */}
                  {results.nutrientTotals && (
                    <div className="mt-8">
                      <h3 className="text-xl font-semibold mb-6 uppercase tracking-widest text-muted-foreground text-sm">Nutritional Coverage</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {Object.keys(results.nutrientTotals).map(nutrient => {
                          const data = results.nutrientTotals[nutrient];
                          // calculate progress percentage (cap at 100%)
                          // if there is a minimum, target is minimum. If no minimum but maximum, target is maximum.
                          let progress = 100;
                          if (data.minimum) {
                            progress = Math.min(100, (data.actual / data.minimum) * 100);
                          } else if (data.maximum) {
                            progress = data.actual <= data.maximum ? 100 : (data.maximum / data.actual) * 100;
                          }

                          return (
                            <div 
                              key={nutrient} 
                              onClick={() => setSelectedCoverageNutrient(nutrient)}
                              className="bg-card border border-border p-4 rounded-xl flex flex-col gap-2 relative overflow-hidden cursor-pointer hover:border-primary transition-colors hover:shadow-sm"
                            >
                              <div className="flex justify-between items-start mb-1">
                                <span className="font-semibold text-sm truncate pr-2">{nutrient}</span>
                                {data.met && <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-sm flex items-center gap-1 shrink-0"><CheckCircle2 className="w-3 h-3" /> MET</span>}
                                {!data.met && <span className="text-[10px] font-bold text-destructive bg-destructive/10 px-2 py-0.5 rounded-sm flex items-center gap-1 shrink-0"><AlertCircle className="w-3 h-3" /> FAIL</span>}
                              </div>
                              
                              {/* Progress bar */}
                              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded-full transition-all duration-1000 ${data.met ? 'bg-primary' : 'bg-destructive'}`}
                                  style={{ width: `${progress}%` }}
                                />
                              </div>

                              <div className="text-xs text-muted-foreground mt-1 flex justify-between">
                                <span>{data.actual.toFixed(2)}</span>
                                <span>
                                  {data.minimum ? data.minimum : '—'} / {data.maximum ? data.maximum : '—'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Details Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsModalOpen(false)}>
          <div className="bg-card w-full max-w-md max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start p-6 bg-accent/50 border-b border-border">
              <div>
                <p className="text-xs font-bold text-primary tracking-widest uppercase mb-1">Nutritional Breakdown</p>
                <h3 className="text-xl font-bold line-clamp-1 pr-4">{selectedFoodDetails ? selectedFoodDetails.food_name : "Loading..."}</h3>
                <p className="text-xs text-muted-foreground mt-1">Per 100g · McCance & Widdowson</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-lg bg-background hover:bg-muted transition-colors border border-border shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {isDetailsLoading && (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <RefreshCw className="w-8 h-8 animate-spin mb-4" />
                  <p>Fetching nutrients...</p>
                </div>
              )}

              {!isDetailsLoading && selectedFoodDetails && (
                <>
                  {renderNutrientSection("Energy & Macros", [
                    "Energy (cal)", "Protein (g)", "Total Fat (g)", "Saturated Fat (g)", 
                    "Total Carbohydrate (g)", "Total sugars (g)", "Dietary Fibre (g)", "Cholesterol (mg)"
                  ])}
                  {renderNutrientSection("Minerals", [
                    "Calcium (mg)", "Iron (mg)", "Potassium (mg)", "Sodium (mg)", 
                    "Magnesium (mg)", "Phosphorus (mg)", "Zinc (mg)", "Copper (mg)", 
                    "Manganese (mg)", "Selenium (µg)", "Iodine (µg)", "Chloride (mg)"
                  ])}
                  {renderNutrientSection("Vitamins", [
                    "Vitamin C (mg)", "Vitamin D (µg)", "Vitamin A [Retinol] (µg)", 
                    "Total Vitamin A (µg)", "Beta-Carotene (µg)", "Vitamin E (mg)", 
                    "Vitamin K1 (µg)", "Vitamin B1 (Thiamin) (mg)", "Vitamin B2 (Riboflavin) (mg)", 
                    "Vitamin B3 (Niacin) (mg)", "Vitamin B5 (Pantothenic Acid) (mg)", 
                    "Vitamin B6 (mg)", "Vitamin B12 (µg)", "Folate (Vitamin B9) (µg)", "Biotin (µg)"
                  ])}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Coverage Breakdown Modal */}
      {selectedCoverageNutrient && results && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setSelectedCoverageNutrient(null)}>
          <div className="bg-card w-full max-w-md max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start p-6 bg-accent/50 border-b border-border">
              <div>
                <p className="text-xs font-bold text-primary tracking-widest uppercase mb-1">Source Breakdown</p>
                <h3 className="text-xl font-bold">{selectedCoverageNutrient}</h3>
                <p className="text-xs text-muted-foreground mt-1">Total: {results.nutrientTotals[selectedCoverageNutrient].actual.toFixed(2)}</p>
              </div>
              <button onClick={() => setSelectedCoverageNutrient(null)} className="p-2 rounded-lg bg-background hover:bg-muted transition-colors border border-border shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {Object.keys(combinationDetails).length === 0 && customFoods.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <RefreshCw className="w-8 h-8 animate-spin mb-4" />
                  <p>Calculating sources...</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {Object.keys(results.foodCombination)
                    .map(foodId => {
                      const amount = results.foodCombination[foodId];
                      const dbDetail = combinationDetails[foodId];
                      const customDetail = customFoods.find(f => f.food_name === foodId);
                      
                      let foodName = foodId;
                      let unitNutrient = 0;

                      if (customDetail) {
                        foodName = customDetail.food_name;
                        unitNutrient = customDetail.nutrients[selectedCoverageNutrient] || 0;
                      } else if (dbDetail) {
                        foodName = dbDetail.food_name;
                        unitNutrient = dbDetail.nutrients[selectedCoverageNutrient] || 0;
                      } else {
                        return null;
                      }

                      const total = (unitNutrient / 100) * amount;
                      return { foodId, name: foodName, amount: total };
                    })
                    .filter(Boolean)
                    .sort((a, b) => (b?.amount || 0) - (a?.amount || 0))
                    .map((item, idx) => {
                      if (!item || item.amount === 0) return null;
                      const percentage = (item.amount / results.nutrientTotals[selectedCoverageNutrient].actual) * 100;
                      return (
                        <div key={item.foodId} className="flex flex-col gap-1">
                          <div className="flex justify-between text-sm">
                            <span className="font-semibold">{item.name}</span>
                            <span className="text-muted-foreground">{item.amount.toFixed(2)} ({percentage.toFixed(0)}%)</span>
                          </div>
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${percentage}%` }} />
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Food Modal */}
      {isAddCustomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsAddCustomModalOpen(false)}>
          <div className="bg-card w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center p-6 bg-accent/50 border-b border-border">
              <h3 className="text-xl font-bold">Add Custom Food</h3>
              <button onClick={() => setIsAddCustomModalOpen(false)} className="p-2 rounded-lg bg-background hover:bg-muted transition-colors border border-border shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-6">
              <div>
                <label className="text-xs font-bold text-primary tracking-widest uppercase mb-1 block">Food Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. Spinach"
                  className="w-full bg-background border border-border rounded-lg p-3 outline-none focus:ring-2 focus:ring-primary"
                  value={newCustomFood.food_name}
                  onChange={e => setNewCustomFood({...newCustomFood, food_name: e.target.value})}
                />
              </div>
              
              <div>
                <label className="text-xs font-bold text-primary tracking-widest uppercase mb-1 block">Cost (Pence per 100g)</label>
                <input 
                  type="number" 
                  placeholder="10"
                  className="w-full md:w-64 bg-background border border-border rounded-lg p-3 outline-none focus:ring-2 focus:ring-primary"
                  value={newCustomFood.cost_per_100g_cents || ""}
                  onChange={e => setNewCustomFood({...newCustomFood, cost_per_100g_cents: Number(e.target.value)})}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-primary tracking-widest uppercase mb-4 block border-b border-border pb-2">Nutrition Per 100g</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.keys(rdaData).map(nutrient => (
                    <div key={nutrient}>
                      <label className="text-xs text-muted-foreground mb-1 block">{nutrient}</label>
                      <input 
                        type="number" 
                        className="w-full bg-background border border-border rounded-lg p-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                        value={newCustomFood.nutrients[nutrient] ?? ""}
                        onChange={e => {
                          const val = e.target.value === "" ? 0 : Number(e.target.value);
                          setNewCustomFood({
                            ...newCustomFood, 
                            nutrients: { ...newCustomFood.nutrients, [nutrient]: val }
                          });
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-border bg-accent/30">
              <button 
                onClick={handleSaveCustomFood}
                disabled={!newCustomFood.food_name}
                className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3 rounded-xl transition-all disabled:opacity-50"
              >
                Add to Food List
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
