import Link from "next/link";
import { ArrowRight, Activity, TrendingDown, Leaf } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 lg:p-24 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/10 blur-[120px] pointer-events-none" />
      
      <div className="z-10 text-center max-w-4xl w-full">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glassmorphism text-primary text-sm font-medium mb-8">
          <Leaf className="w-4 h-4" />
          <span>The Mathematics of Perfect Nutrition</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
          Optimize Your Diet.<br />Minimize Your Costs.
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
          Leverage linear programming to calculate the absolute most cost-efficient combination of whole foods that mathematically satisfies 100% of your daily nutritional requirements.
        </p>

        <Link 
          href="/nutrient" 
          className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 rounded-xl font-semibold text-lg transition-all hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(16,185,129,0.3)]"
        >
          Launch Optimizer
          <ArrowRight className="w-5 h-5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 w-full max-w-5xl z-10">
        <div className="glassmorphism p-6 rounded-2xl flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mb-4">
            <Activity className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-xl font-semibold mb-2 text-foreground">35+ Nutrients</h3>
          <p className="text-muted-foreground text-sm">
            Tracks macros, vitamins, and minerals down to the microgram using USDA standards.
          </p>
        </div>
        
        <div className="glassmorphism p-6 rounded-2xl flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center mb-4">
            <TrendingDown className="w-6 h-6 text-blue-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2 text-foreground">Cost Minimized</h3>
          <p className="text-muted-foreground text-sm">
            Finds the mathematical floor for your grocery bill without sacrificing any health targets.
          </p>
        </div>

        <div className="glassmorphism p-6 rounded-2xl flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center mb-4">
            <Leaf className="w-6 h-6 text-purple-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2 text-foreground">Whole Foods</h3>
          <p className="text-muted-foreground text-sm">
            Powered by a database of real, accessible whole foods with accurate pricing data.
          </p>
        </div>
      </div>
    </main>
  );
}
