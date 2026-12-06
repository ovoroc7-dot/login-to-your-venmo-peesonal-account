import { useEffect, useRef, useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Check, ChevronLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cleanAmount, formatMoney, toCents } from "./amount";

export type ProfileTransferDirection = "personalToBusiness" | "businessToPersonal";

type Phase = "amount" | "review" | "loading" | "done";

export function ProfileTransferSheet({
  direction,
  businessName,
  personalBalance,
  businessBalance,
  onClose,
  onTransfer,
}: {
  direction: ProfileTransferDirection;
  businessName: string;
  personalBalance: number;
  businessBalance: number;
  onClose: () => void;
  onTransfer: (cents: number) => void;
}) {
  const [amount, setAmount] = useState("");
  const [phase, setPhase] = useState<Phase>("amount");
  const amountInput = useRef<HTMLInputElement>(null);
  const onTransferRef = useRef(onTransfer);
  onTransferRef.current = onTransfer;

  const personalToBusiness = direction === "personalToBusiness";
  const fromName = personalToBusiness ? "Personal profile" : businessName;
  const toName = personalToBusiness ? businessName : "Personal profile";
  const fromBalance = personalToBusiness ? personalBalance : businessBalance;
  const toBalance = personalToBusiness ? businessBalance : personalBalance;
  const cents = toCents(amount);
  const tooMuch = cents > fromBalance;

  useEffect(() => {
    if (phase !== "loading") return;
    const timer = setTimeout(() => {
      onTransferRef.current(cents);
      setPhase("done");
    }, 650);
    return () => clearTimeout(timer);
  }, [phase, cents]);

  const closeOrBack = () => {
    if (phase === "review") setPhase("amount");
    else onClose();
  };

  return (
    <div className="absolute inset-0 z-[60] flex flex-col justify-end bg-scrim animate-fade-soft">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-transfer-title"
        className="flex max-h-full min-h-[78%] flex-col overflow-hidden rounded-t-xl bg-card animate-sheet-up"
      >
        <header className="relative flex h-14 shrink-0 items-center justify-center border-b border-border px-4">
          {phase !== "done" && phase !== "loading" && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={phase === "review" ? "Back to amount" : "Close transfer"}
              onClick={closeOrBack}
              className="absolute left-2 text-brand"
            >
              {phase === "review" ? <ChevronLeft /> : <X />}
            </Button>
          )}
          <h2 id="profile-transfer-title" className="text-base font-semibold">
            {phase === "done" ? "Transfer complete" : "Transfer between profiles"}
          </h2>
        </header>

        {phase === "loading" ? (
          <div role="status" className="flex flex-1 items-center justify-center text-subtle">
            <ArrowLeftRight className="h-7 w-7 animate-pulse" />
            <span className="sr-only">Completing simulated transfer</span>
          </div>
        ) : phase === "done" ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 pb-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
              <Check className="h-7 w-7" strokeWidth={3} />
            </span>
            <p className="mt-4 text-2xl font-semibold">${formatMoney(cents)} moved</p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-subtle">
              Your personal and business balances are updated. This is a simulated transfer; no real money moved.
            </p>
            <Button onClick={onClose} className="mt-8 h-12 w-full max-w-sm rounded-full">Done</Button>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5">
              {phase === "amount" ? (
                <>
                  <div className="my-5 flex items-center gap-3 rounded-lg bg-muted/60 p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                      <ArrowUpRight className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-subtle">From</p>
                      <p className="truncate text-sm font-semibold">{fromName}</p>
                      <p className="text-xs text-subtle">Balance ${formatMoney(fromBalance)}</p>
                    </div>
                    <ArrowLeftRight className="h-4 w-4 shrink-0 text-subtle" />
                    <div className="min-w-0 flex-1 text-right">
                      <p className="text-xs text-subtle">To</p>
                      <p className="truncate text-sm font-semibold">{toName}</p>
                      <p className="text-xs text-subtle">Balance ${formatMoney(toBalance)}</p>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                      <ArrowDownLeft className="h-5 w-5" />
                    </span>
                  </div>

                  <label htmlFor="profile-transfer-amount" className="mt-7 block text-sm font-medium text-subtle">
                    Amount
                  </label>
                  <div className="mt-2 flex items-center border-b border-border py-2">
                    <span className="mr-2 text-3xl text-foreground">$</span>
                    <input
                      ref={amountInput}
                      id="profile-transfer-amount"
                      aria-label="Transfer amount"
                      type="text"
                      inputMode="decimal"
                      enterKeyHint="done"
                      autoComplete="off"
                      value={amount}
                      onChange={(event) => setAmount(cleanAmount(event.target.value))}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && cents > 0 && !tooMuch) {
                          amountInput.current?.blur();
                          setPhase("review");
                        }
                      }}
                      placeholder="0.00"
                      className="min-w-0 flex-1 bg-transparent text-4xl text-foreground outline-none placeholder:text-muted-foreground"
                    />
                    {amount && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Clear amount"
                        onClick={() => {
                          setAmount("");
                          amountInput.current?.focus();
                        }}
                      >
                        <X />
                      </Button>
                    )}
                  </div>
                  <p className={`mt-2 text-xs ${tooMuch ? "text-destructive" : "text-subtle"}`}>
                    {tooMuch ? "Amount is more than the available balance." : `Available: $${formatMoney(fromBalance)}`}
                  </p>
                  <p className="mt-6 rounded-lg border border-border px-3 py-3 text-xs leading-relaxed text-subtle">
                    This transfer is a simulation between your profiles. It does not move real money.
                  </p>
                </>
              ) : (
                <div className="pt-6">
                  <p className="text-center text-sm text-subtle">Review your transfer</p>
                  <p className="mt-3 text-center text-4xl font-semibold">${formatMoney(cents)}</p>
                  <div className="mt-6 divide-y divide-border border-y border-border">
                    <div className="flex justify-between gap-4 py-4 text-sm">
                      <span className="text-subtle">From</span><span className="text-right font-medium">{fromName}</span>
                    </div>
                    <div className="flex justify-between gap-4 py-4 text-sm">
                      <span className="text-subtle">To</span><span className="text-right font-medium">{toName}</span>
                    </div>
                    <div className="flex justify-between gap-4 py-4 text-sm">
                      <span className="text-subtle">Fee</span><span className="font-medium">$0.00</span>
                    </div>
                    <div className="flex justify-between gap-4 py-4 text-sm">
                      <span className="text-subtle">Remaining balance</span>
                      <span className="font-medium">${formatMoney(fromBalance - cents)}</span>
                    </div>
                  </div>
                  <p className="mt-4 text-center text-xs text-subtle">Simulated only — no real money moves.</p>
                </div>
              )}
            </div>
            <footer className="shrink-0 border-t border-border bg-card px-4 pb-6 pt-3">
              {phase === "amount" ? (
                <Button
                  disabled={cents <= 0 || tooMuch}
                  onClick={() => setPhase("review")}
                  className="h-12 w-full rounded-full"
                >
                  Review transfer
                </Button>
              ) : (
                <Button onClick={() => setPhase("loading")} className="h-12 w-full rounded-full">
                  Confirm transfer
                </Button>
              )}
            </footer>
          </>
        )}
      </section>
    </div>
  );
}