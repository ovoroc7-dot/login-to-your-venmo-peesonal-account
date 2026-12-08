import { useEffect, useState } from "react";
import { ArrowLeftRight, Check, Landmark, Store, X } from "lucide-react";
import { AddFunds } from "./AddFunds";
import { formatCents, formatMoney } from "./amount";
import illustration from "@/assets/notification-illustration.jpg";
import { BottomNav, type Tab } from "./BottomNav";
import { HomeFeed } from "./HomeFeed";
import { MeScreen, type MeView } from "./MeScreen";
import { SettingsScreen } from "./Settings";
import { PaymentMethods } from "./PaymentMethods";
import { PayRequest } from "./PayRequest";
import { CardsScreen } from "./CardsScreen";
import { CryptoScreen } from "./CryptoScreen";
import { AddMoneySheet } from "./AddMoneySheet";
import { TransferBalance } from "./TransferBalance";
import { SentOverlay } from "./SentOverlay";
import { useWallet } from "./useWallet";
import { Spinner } from "./logos";
import { PayRequestSheet } from "./Transactions";
import { PrivacySheet } from "./PrivacySheet";
import { TransactionReceipt } from "./Receipt";
import { PrivacySettings } from "./PrivacySettings";
import { ProfilePhotoSheet } from "./ProfilePhotoSheet";
import { ProfileTransferSheet } from "./ProfileTransferSheet";
import { loadProfilePhoto } from "./profilePhoto";
import { Button } from "@/components/ui/button";
import { BusinessSetup } from "./BusinessSetup";
import { BusinessHome } from "./BusinessHome";
import { BusinessPublicProfile, BusinessSettings, TippingScreen } from "./BusinessViews";
import { useAccountInfo } from "./businessMedia";
import { createBusinessCharge, saveBusinessProfile } from "./business";
import {
  completeOutgoingRequest,
  createRequest,
  dueRequests,
  newTxId,
  payIncomingRequest,
  removeRequest,
  sendsAsPending,
  setAllPastPrivacy,
  setTransactionPrivacy,
  transferBetweenProfiles,
  type ProfileTransferDirection,
  type PendingRequest,
  type Privacy,
  type Transaction,
} from "./wallet";

type Screen = "tabs" | "settings" | "payment" | "pay" | "privacy" | "businessSetup" | "businessPreview" | "businessSettings" | "tipping";

export function Home({ userId, onSignOut }: { userId: string; onSignOut?: () => void }) {
  const [prompt, setPrompt] = useState(true);
  const [tab, setTab] = useState<Tab>("Home");
  const [screen, setScreen] = useState<Screen>("tabs");
  const [cryptoIntro, setCryptoIntro] = useState(true);
  const [overlay, setOverlay] = useState<"addMoney" | "addFunds" | "transfer" | "transferOptions" | "profileTransfer" | null>(null);
  const [sent, setSent] = useState<{ name: string; pending: boolean } | null>(null);
  const [receipt, setReceipt] = useState<Transaction | null>(null);
  const { wallet, record, update, loaded } = useWallet(userId);
  const [meView, setMeView] = useState<MeView>("Wallet");
  const [paying, setPaying] = useState<PendingRequest | null>(null);
  const [editing, setEditing] = useState<{ id: string; privacy: Privacy } | null>(null);
  const balance = wallet.balance;
  const [notice, setNotice] = useState<{ title: string; detail: string } | null>(null);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [profileMode, setProfileMode] = useState<"personal" | "business">("personal");
  const [profileTransferDirection, setProfileTransferDirection] = useState<ProfileTransferDirection>("personalToBusiness");
  const [switcher, setSwitcher] = useState(false);
  const account = useAccountInfo();
  const business = wallet.business;
  const settingsScreen = profileMode === "business" ? "businessSettings" : "settings";
  const profileSwitcher = switcher && (
    <div className="absolute inset-0 z-50 flex flex-col justify-end bg-scrim">
      <Button variant="ghost" aria-label="Close profile switcher" onClick={() => setSwitcher(false)} className="min-h-0 flex-1 rounded-none" />
      <div role="dialog" aria-modal="true" aria-label="Switch profile" className="rounded-t-2xl bg-card px-4 pb-6 pt-5">
        <h2 className="mb-4 text-lg font-semibold">Your profiles</h2>
        <Button variant="ghost" onClick={() => { setProfileMode("personal"); setSwitcher(false); setTab("Me"); }} className="h-14 w-full justify-start text-base">Personal</Button>
        <Button variant="ghost" onClick={() => { setSwitcher(false); if (business) setProfileMode("business"); else setScreen("businessSetup"); }} className="h-14 w-full justify-start text-base text-brand">{business ? business.profile.name : "Create a business profile"}</Button>
      </div>
    </div>
  );

  useEffect(() => {
    void loadProfilePhoto(userId);
  }, [userId]);

  useEffect(() => {
    if (notice === null) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  // Friends pay the requests you send them a short while later; the money lands in your Venmo balance.
  useEffect(() => {
    if (!loaded) return;
    const outgoing = wallet.requests.filter((r) => r.direction === "outgoing" && r.respondAt);
    if (outgoing.length === 0) return;
    const next = Math.min(...outgoing.map((r) => new Date(r.respondAt as string).getTime()));
    const t = setTimeout(() => {
      const due = dueRequests(wallet, Date.now());
      if (due.length === 0) return;
      update((w) =>
        due.reduce((acc, r) => completeOutgoingRequest(acc, r.id, newTxId(), new Date().toISOString()), w),
      );
      const r = due[0];
      if (r) {
        setNotice({
          title: `${r.counterparty} paid your $${formatMoney(r.cents)} request`,
          detail: r.note ? `"${r.note}" · added to your Venmo balance` : "Added to your Venmo balance",
        });
      }
    }, Math.max(0, next - Date.now()));
    return () => clearTimeout(t);
  }, [wallet, loaded, update]);

  const openOverlay = (o: "addMoney" | "transfer") => {
    setNotice(null);
    setOverlay(o);
  };

  const transferProfiles = (cents: number) => {
    update((w) => transferBetweenProfiles(
      w,
      profileTransferDirection,
      cents,
      { personal: newTxId(), business: newTxId() },
      new Date().toISOString(),
    ));
  };

  const dismiss = (ask: boolean) => {
    if (ask && typeof Notification !== "undefined") {
      Notification.requestPermission().catch(() => {});
    }
    setPrompt(false);
  };

  if (!loaded) {
    return (
      <div className="flex h-full items-center justify-center text-subtle">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }
  if (screen === "businessSetup") {
    return <BusinessSetup userId={userId} personalName={account.name} personalUsername={account.username} existing={business?.profile}
      onClose={() => setScreen("tabs")} onSaved={(profile) => {
        update((w) => saveBusinessProfile(w, profile)); setProfileMode("business"); setScreen("tabs");
      }} />;
  }
  if (business && screen === "businessPreview") {
    return <BusinessPublicProfile profile={business.profile} email={account.email} phone={account.phone}
      onBack={() => setScreen("tabs")} onSettings={() => setScreen("businessSettings")} onEdit={() => setScreen("businessSetup")} />;
  }
  if (business && screen === "businessSettings") {
    return <BusinessSettings tipsOn={business.profile.tipsOn} onBack={() => setScreen("tabs")}
      onEdit={() => setScreen("businessSetup")} onPaymentMethods={() => setScreen("payment")}
      onPrivacy={() => setScreen("privacy")} onTipping={() => setScreen("tipping")} />;
  }
  if (business && screen === "tipping") {
    return <TippingScreen tipsOn={business.profile.tipsOn} tips={business.profile.tips} onBack={() => setScreen("businessSettings")}
      onToggle={(tipsOn) => update((w) => w.business ? saveBusinessProfile(w, { ...w.business.profile, tipsOn }) : w)}
      onSave={(tips) => { update((w) => w.business ? saveBusinessProfile(w, { ...w.business.profile, tips }) : w); setScreen("businessSettings"); }} />;
  }
  if (screen === "settings") {
    return (
      <SettingsScreen
        onBack={() => setScreen("tabs")}
        onPaymentMethods={() => setScreen("payment")}
        onPrivacy={() => setScreen("privacy")}
        onSignOut={onSignOut}
      />
    );
  }
  if (screen === "privacy") {
    return (
      <PrivacySettings
        defaultPrivacy={profileMode === "business" && business ? business.ledger.defaultPrivacy : wallet.defaultPrivacy}
        onDefault={(p) => update((w) => profileMode === "business" && w.business ? { ...w, business: { ...w.business, ledger: { ...w.business.ledger, defaultPrivacy: p } } } : { ...w, defaultPrivacy: p })}
        onPast={(p) => update((w) => profileMode === "business" && w.business ? { ...w, business: { ...w.business, ledger: setAllPastPrivacy(w.business.ledger, p) } } : setAllPastPrivacy(w, p))}
        onBack={() => setScreen(settingsScreen)}
      />
    );
  }
  if (screen === "payment") {
    return <PaymentMethods onBack={() => setScreen(settingsScreen)} />;
  }
  if (screen === "pay") {
    return (
      <PayRequest
        balance={balance}
        defaultPrivacy={wallet.defaultPrivacy}
        onBack={() => setScreen("tabs")}
        onSent={(p, payment) => {
          record({
            kind: "payment",
            cents: payment.cents,
            counterparty: p.name,
            note: payment.note,
            fromBalance: payment.fromBalance,
            privacy: payment.privacy,
          });
          setSent({
            name: p.name.split(" ")[0] ?? p.name,
            pending: sendsAsPending({ kind: "payment", cents: payment.cents }),
          });
          setMeView("Wallet");
          setTab("Me");
          setScreen("tabs");
        }}
        onRequested={(p, req) => {
          update((w) =>
            createRequest(w, {
              id: newTxId(),
              cents: req.cents,
              counterparty: p.name,
              note: req.note,
              privacy: req.privacy,
              at: new Date().toISOString(),
            }),
          );
          setMeView("Transactions");
          setTab("Me");
          setScreen("tabs");
          setNotice({
            title: `You requested $${formatMoney(req.cents)} from ${p.name}`,
            detail: "You'll be notified when they pay",
          });
        }}
      />
    );
  }

  if (profileMode === "business" && business) {
    return <div className="relative h-full">
      <BusinessHome business={business} onSwitch={() => setSwitcher(true)} onSettings={() => setScreen("businessSettings")}
        onPreview={() => setScreen("businessPreview")} onEdit={() => setScreen("businessSetup")} onReceipt={setReceipt}
        onTransfer={() => { setProfileTransferDirection("businessToPersonal"); setOverlay("profileTransfer"); }}
        onCharge={(name, cents, note) => update((w) => createBusinessCharge(w, { id: newTxId(), counterparty: name, cents, note, privacy: w.business?.ledger.defaultPrivacy ?? "Public", at: new Date().toISOString() }))}
        onCancel={(request) => update((w) => w.business ? { ...w, business: { ...w.business, ledger: removeRequest(w.business.ledger, request.id) } } : w)} />
      {profileSwitcher}
      {receipt && <TransactionReceipt tx={receipt} onClose={() => setReceipt(null)} />}
      {overlay === "profileTransfer" && business && <ProfileTransferSheet
        direction={profileTransferDirection}
        businessName={business.profile.name}
        personalBalance={balance}
        businessBalance={business.ledger.balance}
        onClose={() => setOverlay(null)}
        onTransfer={transferProfiles}
      />}
    </div>;
  }

  return (
    <div className="relative flex h-full w-full flex-col bg-screen animate-fade-soft">
      <div className="min-h-0 flex-1">
        {tab === "Me" && (
          <MeScreen
            onSettings={() => setScreen("settings")}
            onAddMoney={() => openOverlay("addMoney")}
            onTransfer={() => {
              if (business) {
                setNotice(null);
                setOverlay("transferOptions");
              } else {
                openOverlay("transfer");
              }
            }}
            balance={balance}
            transactions={wallet.transactions}
            requests={wallet.requests}
            view={meView}
            onView={setMeView}
            onCancelRequest={(r) => {
              update((w) => removeRequest(w, r.id));
              setNotice({ title: "Request canceled", detail: `$${formatMoney(r.cents)} request to ${r.counterparty}` });
            }}
            onRemindRequest={(r) =>
              setNotice({ title: "Reminder sent", detail: `We reminded ${r.counterparty} about your request` })
            }
            onDeclineRequest={(r) => {
              update((w) => removeRequest(w, r.id));
              setNotice({ title: "Request declined", detail: `${r.counterparty}'s $${formatMoney(r.cents)} request` });
            }}
            onPayRequest={setPaying}
            onOpenTransaction={setReceipt}
            onEditPhoto={() => setPhotoSheet(true)}
            onSwitchProfile={() => setSwitcher(true)}
          />
        )}
        {tab === "Cards" && <CardsScreen />}
        {tab === "Crypto" && <CryptoScreen showIntro={cryptoIntro} onIntroDone={() => setCryptoIntro(false)} />}
        {tab === "Home" && (
          <HomeFeed
            transactions={wallet.transactions}
            onEditPrivacy={(id, privacy) => setEditing({ id, privacy })}
            firstSteps={{
              onAddMoney: () => openOverlay("addMoney"),
              onPay: () => setScreen("pay"),
              onAddBank: () => setScreen("payment"),
            }}
          />
        )}
      </div>

      <BottomNav
        tab={tab}
        onTab={(t) => {
          if (t === "Pay/Request") setScreen("pay");
          else {
            if (t === "Me" && tab !== "Me") setMeView("Wallet");
            setTab(t);
          }
        }}
      />

      {overlay === "addMoney" && (
        <AddMoneySheet onClose={() => setOverlay(null)} onFromBank={() => setOverlay("addFunds")} />
      )}
      {overlay === "addFunds" && (
        <AddFunds
          balance={balance}
          onClose={() => setOverlay(null)}
          onAdded={(cents, source) => {
            const next = balance + cents;
            record({ kind: "add", cents, counterparty: source });
            setOverlay(null);
            setTab("Me");
            setNotice({ title: "Money added", detail: `Your Venmo balance is now $${formatCents(next)}` });
          }}
        />
      )}
      {notice !== null && (
        <div
          role="status"
          className="absolute inset-x-4 top-3 z-40 flex items-start gap-3 rounded-lg bg-card px-4 py-3 shadow-lg animate-pop-in"
        >
          <Check className="mt-0.5 h-4 w-4 text-success" strokeWidth={3} />
          <span>
            <span className="block text-sm text-foreground/80">{notice.title}</span>
            <span className="block text-xs text-subtle">{notice.detail}</span>
          </span>
        </div>
      )}
      {overlay === "transfer" && (
        <TransferBalance
          balance={balance}
          onClose={() => setOverlay(null)}
          onTransferred={(cents, info) => record({ kind: "transfer", cents, fee: info.fee, counterparty: info.bank })}
        />
      )}
      {overlay === "transferOptions" && business && (
        <div className="absolute inset-0 z-[60] flex flex-col justify-end bg-scrim animate-fade-soft">
          <Button variant="ghost" aria-label="Close transfer options" onClick={() => setOverlay(null)} className="min-h-0 flex-1 rounded-none" />
          <section role="dialog" aria-modal="true" aria-labelledby="transfer-options-title" className="rounded-t-xl bg-card px-4 pb-6 pt-5 animate-sheet-up">
            <header className="mb-5 flex items-center justify-between">
              <h2 id="transfer-options-title" className="text-lg font-semibold">Transfer money</h2>
              <Button variant="ghost" size="icon" aria-label="Close transfer options" onClick={() => setOverlay(null)}><X /></Button>
            </header>
            <div className="space-y-3">
              <Button variant="outline" onClick={() => setOverlay("transfer")} className="h-14 w-full justify-start gap-3 rounded-lg text-left">
                <Landmark className="h-5 w-5 shrink-0" />
                <span><span className="block font-semibold">To your bank</span><span className="block text-xs font-normal text-subtle">Transfer money out of your personal balance</span></span>
              </Button>
              <Button variant="outline" onClick={() => { setProfileTransferDirection("personalToBusiness"); setOverlay("profileTransfer"); }} className="h-14 w-full justify-start gap-3 rounded-lg text-left">
                <ArrowLeftRight className="h-5 w-5 shrink-0" />
                <span><span className="block font-semibold">To {business.profile.name}</span><span className="block text-xs font-normal text-subtle">Move money between your profiles</span></span>
                <Store className="ml-auto h-4 w-4 shrink-0 text-subtle" />
              </Button>
            </div>
          </section>
        </div>
      )}
      {overlay === "profileTransfer" && business && (
        <ProfileTransferSheet
          direction={profileTransferDirection}
          businessName={business.profile.name}
          personalBalance={balance}
          businessBalance={business.ledger.balance}
          onClose={() => setOverlay(null)}
          onTransfer={transferProfiles}
        />
      )}
      {paying && (
        <PayRequestSheet
          req={paying}
          balance={balance}
          onClose={() => setPaying(null)}
          onPay={(fromBalance) => {
            const r = paying;
            update((w) => payIncomingRequest(w, r.id, fromBalance, newTxId(), new Date().toISOString()));
            setPaying(null);
            const held = sendsAsPending({ kind: "payment", cents: r.cents });
            setNotice({
              title: held
                ? `Your $${formatMoney(r.cents)} payment to ${r.counterparty} is pending`
                : `You paid ${r.counterparty} $${formatMoney(r.cents)}`,
              detail: held
                ? "We'll notify you once it's complete"
                : fromBalance
                  ? "Paid from your Venmo balance"
                  : "Paid from your bank",
            });
          }}
        />
      )}
      {editing && (
        <PrivacySheet
          value={editing.privacy}
          defaultPrivacy={wallet.defaultPrivacy}
          onSelect={(p) => update((w) => setTransactionPrivacy(w, editing.id, p))}
          onClose={() => setEditing(null)}
        />
      )}
      {sent && <SentOverlay name={sent.name} pending={sent.pending} onDone={() => setSent(null)} />}
      {profileSwitcher}
      {receipt && <TransactionReceipt tx={receipt} onClose={() => setReceipt(null)} />}
      {photoSheet && (
        <ProfilePhotoSheet
          userId={userId}
          onClose={() => setPhotoSheet(false)}
          onDone={(title) => {
            setPhotoSheet(false);
            setNotice({ title, detail: "It shows on your account on every device" });
          }}
        />
      )}

      {/* notifications prompt */}
      {prompt && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-overlay px-6 animate-fade-soft">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notif-title"
            className="relative w-full max-w-sm rounded-2xl bg-card px-6 pb-6 pt-8 text-center shadow-2xl animate-pop-in"
          >
            <button
              aria-label="Close"
              onClick={() => dismiss(false)}
              className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
            <img
              src={illustration}
              alt=""
              width={816}
              height={816}
              className="mx-auto h-40 w-40 object-contain mix-blend-multiply"
            />
            <h2 id="notif-title" className="mt-3 text-xl font-semibold leading-tight text-foreground">
              Get automatic updates on your account
            </h2>
            <p className="mt-4 text-sm leading-snug text-muted-foreground">
              We'll let you know when you get a payment or request. We'll also keep you posted on new Venmo
              features or offers.
            </p>
            <p className="mt-4 text-sm leading-snug text-muted-foreground">
              You can change this anytime in Settings.
            </p>
            <button
              onClick={() => dismiss(true)}
              className="mt-6 h-12 w-full rounded-full bg-brand text-base font-bold text-brand-foreground active:opacity-80"
            >
              Continue
            </button>
            <button onClick={() => dismiss(false)} className="mt-4 text-base font-semibold text-brand">
              Not now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
