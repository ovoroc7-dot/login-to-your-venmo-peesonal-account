import { useState } from "react";
import { ArrowLeftRight, Bell, ChevronDown, Eye, List, QrCode, Settings, Store, User, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { BusinessPhoto, useCover } from "./BusinessViews";
import { cleanAmount, formatMoney, toCents } from "./amount";
import { Transactions } from "./Transactions";
import type { Business } from "./business";
import type { PendingRequest, Transaction } from "./wallet";

type BusinessTab = "Activity" | "Charge" | "Profile";

export function BusinessHome({ business, onSwitch, onSettings, onPreview, onEdit, onTransfer, onCharge, onCancel, onReceipt }: {
  business: Business;
  onSwitch: () => void;
  onSettings: () => void;
  onPreview: () => void;
  onEdit: () => void;
  onTransfer: () => void;
  onCharge: (name: string, cents: number, note: string) => void;
  onCancel: (request: PendingRequest) => void;
  onReceipt: (transaction: Transaction) => void;
}) {
  const [tab, setTab] = useState<BusinessTab>("Activity");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [qr, setQr] = useState(false);
  const [notice, setNotice] = useState("");
  const { profile, ledger } = business;
  const cover = useCover(profile);
  const cents = toCents(amount);
  return (
    <div className="relative flex h-full flex-col bg-card animate-fade-soft">
      <header className="flex h-16 shrink-0 items-center justify-between bg-brand px-4">
        <Button variant="ghost" onClick={onSwitch} className="h-8 rounded-full bg-card px-3 text-brand">
          <Store /> Business <ChevronDown />
        </Button>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" aria-label="Business notifications" onClick={() => setTab("Activity")} className="rounded-full bg-card text-brand"><Bell /></Button>
          <Button variant="ghost" size="icon" aria-label="Business settings" onClick={onSettings} className="rounded-full bg-card text-brand"><Settings /></Button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        {tab === "Activity" && <>
          <div className="flex items-center gap-3 px-4 pt-5"><BusinessPhoto profile={profile} /><div className="min-w-0"><h1 className="break-words text-lg font-semibold">{profile.name}</h1><p className="break-all text-sm text-subtle">@{profile.username}</p></div></div>
          <section className="border-b border-border px-4 py-6"><h2 className="text-sm text-subtle">Business balance</h2><p className="mt-1 text-4xl font-medium">${formatMoney(ledger.balance)}</p><Button variant="outline" onClick={onTransfer} className="mt-4 h-10 w-full rounded-full"><ArrowLeftRight /> Transfer to Personal</Button></section>
          <h2 className="px-4 pt-5 text-lg font-semibold">Activity</h2>
          <Transactions transactions={ledger.transactions} requests={ledger.requests} onCancel={onCancel} onOpen={onReceipt}
            onRemind={() => setNotice("Reminder preview — no message was sent.")} />
        </>}
        {tab === "Charge" && <form className="px-4 pt-6" onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim() || cents <= 0) return;
          onCharge(name, cents, note);
          setName(""); setAmount(""); setNote(""); setTab("Activity");
          setNotice("Charge preview saved — no real money or message was sent.");
        }}>
          <h1 className="text-2xl font-semibold">Charge</h1>
          <p className="mt-1 text-sm text-subtle">Payment request preview</p>
          <label className="mt-6 block text-sm text-subtle">Name, username, phone or email<input aria-label="Customer" value={name} onChange={(event) => setName(event.target.value)} className="mt-2 h-12 w-full rounded-lg border border-field-border bg-field px-3 text-base text-foreground outline-none focus:border-brand" /></label>
          <label className="mt-5 block text-sm text-subtle">Amount<div className="mt-2 flex items-center gap-2 border-b border-border py-3 text-4xl"><span>$</span><input aria-label="Charge amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(cleanAmount(event.target.value))} placeholder="0" className="min-w-0 flex-1 bg-transparent text-foreground outline-none" /></div></label>
          <label className="mt-5 block text-sm text-subtle">What's it for?<input aria-label="Charge note" value={note} onChange={(event) => setNote(event.target.value)} className="mt-2 h-12 w-full rounded-lg border border-field-border bg-field px-3 text-base text-foreground outline-none focus:border-brand" /></label>
          <Button type="submit" disabled={!name.trim() || cents <= 0} className="mt-6 h-12 w-full rounded-full">Request ${formatMoney(cents)}</Button>
          <Button type="button" variant="outline" onClick={() => setQr(true)} className="mt-3 h-11 w-full rounded-full"><QrCode /> Business QR code</Button>
        </form>}
        {tab === "Profile" && <>
          <div className="h-40 bg-muted">{cover && <img src={cover} alt="Business cover" className="h-full w-full object-cover" />}</div>
          <div className="relative -mt-12 flex justify-center"><BusinessPhoto profile={profile} className="h-24 w-24" ring="border-4 border-card" /></div>
          <div className="px-4 text-center"><h1 className="mt-3 break-words text-xl font-semibold">{profile.name}</h1><p className="break-all text-sm text-subtle">@{profile.username}</p><p className="mt-5 text-left text-base">{profile.about}</p><p className="mt-3 text-left text-sm text-subtle">{profile.subcategory}</p>
            <Button onClick={onEdit} className="mt-6 h-11 w-full rounded-full">Edit business profile</Button>
            <Button variant="outline" onClick={onPreview} className="mt-3 h-11 w-full rounded-full"><Eye /> Preview profile</Button>
          </div>
        </>}
      </div>
      <nav aria-label="Business navigation" className="grid h-16 shrink-0 grid-cols-3 border-t border-border bg-card">
        {([['Activity', List], ['Charge', QrCode], ['Profile', User]] as const).map(([label, Icon]) => <Button key={label} variant="ghost" onClick={() => setTab(label)} aria-current={tab === label ? "page" : undefined} className={`h-full flex-col gap-1 rounded-none px-1 text-xs ${tab === label ? "text-brand" : "text-subtle"}`}><Icon />{label}</Button>)}
      </nav>
      {notice && <div role="status" className="absolute inset-x-4 top-20 z-40 flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-sm shadow-lg"><span className="flex-1">{notice}</span><Button variant="ghost" size="icon" aria-label="Dismiss notice" onClick={() => setNotice("")}><X /></Button></div>}
      {qr && <div className="absolute inset-0 z-50 flex items-center justify-center bg-scrim px-6"><div role="dialog" aria-modal="true" aria-label="Business QR code" className="w-full max-w-sm rounded-lg bg-card p-5 text-center"><div className="flex justify-end"><Button variant="ghost" size="icon" aria-label="Close QR code" onClick={() => setQr(false)}><X /></Button></div><QRCodeSVG value={JSON.stringify({ type: "business-profile-preview", name: profile.name, username: profile.username })} size={200} className="mx-auto max-w-full" /><p className="mt-5 break-words font-semibold">{profile.name}</p><p className="mt-1 break-all text-sm text-subtle">@{profile.username}</p></div></div>}
    </div>
  );
}