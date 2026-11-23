import Link from "next/link";
import { format, differenceInMonths } from "date-fns";
import { ArrowUpRight, CheckCircle2, Clock, AlertCircle, Landmark } from "lucide-react";

interface InvestmentCardProps {
  investment: {
    _id: string;
    investorName: string;
    amount: number;
    returnAmount: number;
    mobileNo: string;
    aadharNo?: string;
    investingDate: string | Date;
    returnDate: string | Date;
    isPaid: boolean;
    roi?: number;
    accountHolderName?: string;
    accountNo?: string;
    ifscCode?: string;
    bankName?: string;
    investorBonus?: number;
    ownerBonus?: number;
  };
}

export function InvestmentCard({ investment }: InvestmentCardProps) {
  const monthsElapsed = Math.min(
    Math.max(differenceInMonths(new Date(), new Date(investment.investingDate)), 0),
    12
  );
  const isMatured = new Date() >= new Date(investment.returnDate);
  const netProfit = investment.returnAmount - investment.amount;
  const roi = investment.amount > 0 ? ((netProfit / investment.amount) * 100).toFixed(0) : "0";
  const progressPercent = Math.min(Math.round((monthsElapsed / 12) * 100), 100);
  const initial = investment.investorName?.charAt(0)?.toUpperCase() || "I";

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
    e.currentTarget.style.setProperty("--card-active", "1");
  };

  const handleCardPointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--card-active", "0");
  };

  const handleCardTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches && e.touches.length > 0) {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--mouse-x", `${e.touches[0].clientX - rect.left}px`);
      e.currentTarget.style.setProperty("--mouse-y", `${e.touches[0].clientY - rect.top}px`);
      e.currentTarget.style.setProperty("--card-active", "1");
    }
  };

  const handleCardTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--card-active", "0");
  };

  return (
    <Link href={`/investments/${investment._id}`} className="block group">
      <div 
        onPointerMove={handleCardPointerMove}
        onPointerLeave={handleCardPointerLeave}
        onTouchMove={handleCardTouchMove}
        onTouchEnd={handleCardTouchEnd}
        className="card-textured investment-card p-4 sm:p-5 rounded-2xl bg-card text-card-foreground border border-border/90 dark:border-white/[0.09] hover:border-primary/50 dark:hover:border-violet-500/40 transition-all duration-200 shadow-sm hover:shadow-xl hover:shadow-violet-500/10 flex flex-col justify-between h-full relative overflow-hidden"
      >
        {/* Subtle top ambient specular highlight line */}
        <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-[#8b5cf6]/40 dark:via-[#8b5cf6]/70 to-transparent pointer-events-none opacity-70 group-hover:opacity-100 transition-opacity" />

        <div className="space-y-4 relative z-[1]">
          {/* Header Row with Avatar & Status */}
          <div className="flex items-start justify-between gap-2.5 sm:gap-3 pb-3 border-b border-border/70 dark:border-white/[0.06]">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="h-8.5 w-8.5 sm:h-9 sm:w-9 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20 flex items-center justify-center font-bold text-xs tracking-tight shrink-0 shadow-xs">
                {initial}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-semibold text-sm text-foreground tracking-tight group-hover:text-primary transition-colors truncate">
                    {investment.investorName}
                  </h3>
                  <ArrowUpRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                </div>
                <p className="text-[11px] text-muted-foreground font-mono mt-0.5 truncate">
                  {investment.mobileNo}
                  {investment.aadharNo ? ` • ●●●● ${investment.aadharNo.slice(-4)}` : ""}
                </p>
                {(investment.accountNo || investment.bankName) && (
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 w-fit mt-1">
                    <Landmark className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">
                      {investment.bankName || "Bank"}: ••••{investment.accountNo ? investment.accountNo.slice(-4) : "—"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0">
              {investment.isPaid ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 sm:px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  <CheckCircle2 className="h-3 w-3" /> Settled
                </span>
              ) : isMatured ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 sm:px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  <AlertCircle className="h-3 w-3" /> Matured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 sm:px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  <Clock className="h-3 w-3" /> Active
                </span>
              )}
            </div>
          </div>

          {/* Capital Amounts Grid with frosted micro-card pill */}
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-secondary/50 dark:bg-white/[0.03] border border-border/60 dark:border-white/[0.05] font-mono tabular-nums">
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                Principal
              </span>
              <p className="text-sm font-bold text-foreground">
                ₹{investment.amount.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="space-y-0.5 text-right">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                Payout
              </span>
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                ₹{investment.returnAmount.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {/* Progress Timeline Tracker */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between items-center text-[10px] text-muted-foreground font-mono">
              <span>{monthsElapsed} / 12 Months</span>
              <span className="text-violet-600 dark:text-violet-400 font-semibold font-sans">
                +{netProfit > 0 ? ((netProfit / investment.amount) * 100).toFixed(0) : "0"}% Yield
              </span>
            </div>
            <div className="w-full h-1.5 bg-secondary/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  investment.isPaid
                    ? "bg-emerald-500"
                    : isMatured
                    ? "bg-amber-500"
                    : "bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 shadow-[0_0_8px_rgba(139,92,246,0.6)]"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {Boolean(investment.investorBonus || investment.ownerBonus) && (
              <div className="flex items-center gap-2 pt-1 text-[10px] font-mono">
                {Boolean(investment.investorBonus) && (
                  <span className="text-violet-600 dark:text-violet-400 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.2 rounded">
                    +₹{investment.investorBonus?.toLocaleString("en-IN")} Bonus
                  </span>
                )}
                {Boolean(investment.ownerBonus) && (
                  <span className="text-purple-600 dark:text-purple-400 bg-purple-500/10 border border-purple-500/20 px-1.5 py-0.2 rounded">
                    Owner: +₹{investment.ownerBonus?.toLocaleString("en-IN")}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer with Dates */}
        <div className="mt-4 pt-3 border-t border-border/70 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-muted-foreground font-mono relative z-[1]">
          <span>Start: {format(new Date(investment.investingDate), "dd MMM yy")}</span>
          <span>Due: {format(new Date(investment.returnDate), "dd MMM yy")}</span>
        </div>
      </div>
    </Link>
  );
}
