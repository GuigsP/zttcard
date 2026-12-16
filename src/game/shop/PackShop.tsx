import { useState, useEffect } from "react";
import {
  canClaimDailyFree,
  getPlayerWallet,
  openPack,
  STORE_PACKS,
} from "../economy/economyService";
import type { CatalogCard, PackProduct } from "../economy/economyTypes";
import { PackOpeningModal } from "./PackOpeningModal";
import { sound } from "../audio";

type Props = {
  onBack: () => void;
};

export function PackShop({ onBack }: Props) {
  const [wallet, setWallet] = useState(getPlayerWallet());
  const [dailyStatus, setDailyStatus] = useState(canClaimDailyFree());
  const [openingCards, setOpeningCards] = useState<{ card: CatalogCard; wasNewInAlbum: boolean }[] | null>(null);
  const [openedPackName, setOpenedPackName] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setDailyStatus(canClaimDailyFree()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatRemainingTime = (ms: number): string => {
    const totalSecs = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleBuyPack = (pack: PackProduct, useAlternativeCurrency = false) => {
    setErrorMessage(null);

    if (pack.isDailyFree && !dailyStatus.canClaim) {
      sound.playPointLost();
      setErrorMessage("Pacote diário já resgatado. Aguarde o cronômetro do jornaleiro!");
      return;
    }

    if (pack.id === "lendas_90s") {
      if (useAlternativeCurrency) {
        if (wallet.contos < 1500) {
          sound.playPointLost();
          setErrorMessage("Conto insuficiente! São necessários 1.500 Conto para a Caixa Lendas 90s.");
          return;
        }
      } else if (wallet.fichasOuro < 120) {
        sound.playPointLost();
        setErrorMessage("Fichas de Ouro insuficientes! Adquira na banca ou use 1.500 Conto.");
        return;
      }
    } else if (!pack.isDailyFree && wallet.contos < pack.priceCoins) {
      sound.playPointLost();
      setErrorMessage("Conto insuficiente! Jogue partidas ou venda repetidas para acumular.");
      return;
    }

    const res = openPack(pack.id, useAlternativeCurrency);
    if (!res.success) {
      sound.playPointLost();
      setErrorMessage(res.error ?? "Erro ao abrir pacote.");
      return;
    }

    sound.playCoinEarn();
    setWallet(getPlayerWallet());
    setOpenedPackName(pack.name);
    setOpeningCards(res.cards);
  };

  const handleCloseOpening = () => {
    setOpeningCards(null);
    setWallet(getPlayerWallet());
    setDailyStatus(canClaimDailyFree());
  };

  return (
    <main className="relative min-h-screen min-h-[100dvh] overflow-hidden bg-[#07101f] px-4 py-5 pb-32 text-slate-100 sm:px-7 md:px-10 md:pb-12">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(29,78,216,.2),transparent_70%)]" />
      <div className="pointer-events-none fixed inset-0 opacity-[.025] [background-image:linear-gradient(rgba(255,255,255,.25)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.25)_1px,transparent_1px)] [background-size:32px_32px]" />

      {openingCards && (
        <PackOpeningModal packName={openedPackName} cards={openingCards} onClose={handleCloseOpening} />
      )}

      <div className="relative z-10 mx-auto w-full max-w-6xl">
        <header className="mb-7 flex flex-col gap-5 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => { sound.playAttrSelect(); onBack(); }}
              className="shrink-0 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-xs font-bold text-slate-300 transition hover:border-amber-300/40 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              ← Voltar
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[.24em] text-emerald-300">O jornaleiro chegou</p>
              <h1 className="mt-1 font-display text-3xl font-black uppercase leading-none tracking-wide text-white sm:text-4xl">Banca de Jornal</h1>
              <p className="mt-1 max-w-xl text-xs text-slate-400 sm:text-sm">Abra pacotinhos, descubra craques e complete sua coleção dos anos 90.</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto">
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/[.07] px-3 py-2 sm:flex-none">
              <span className="text-xl" aria-hidden="true">🪙</span>
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-200/70">Contos</p>
                <p className="text-sm font-black tabular-nums text-amber-200">{wallet.contos.toLocaleString()}</p>
              </div>
            </div>
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-yellow-300/20 bg-yellow-300/[.06] px-3 py-2 sm:flex-none">
              <span className="text-xl" aria-hidden="true">🟡</span>
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-yellow-100/70">Fichas de ouro</p>
                <p className="text-sm font-black tabular-nums text-yellow-100">{wallet.fichasOuro.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </header>

        <section className="relative mb-7 overflow-hidden rounded-2xl border border-amber-200/15 bg-gradient-to-r from-[#17243a] via-[#111d30] to-[#14283a] p-5 shadow-[0_18px_45px_rgba(0,0,0,.22)] sm:p-7">
          <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-amber-300/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[9px] font-bold uppercase tracking-[.18em] text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Edição especial · Futebol retrô
              </div>
              <h2 className="font-display text-3xl font-black uppercase leading-[.95] text-white sm:text-5xl">Toda lenda começa<br /><span className="text-amber-300">em um pacotinho.</span></h2>
              <p className="mt-3 max-w-lg text-xs leading-relaxed text-slate-300 sm:text-sm">Escolha seu pacote, rasgue o envelope e descubra quem vai entrar para a sua história.</p>
            </div>
            <div className="flex items-center gap-3 self-start rounded-2xl border border-white/10 bg-black/20 px-4 py-3 sm:self-center">
              <span className="text-3xl" aria-hidden="true">⚽</span>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Pacotes disponíveis</p>
                <p className="text-2xl font-black tabular-nums text-white">{STORE_PACKS.length.toString().padStart(2, "0")}</p>
              </div>
            </div>
          </div>
        </section>

        {errorMessage && (
          <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100 shadow-lg">
            <span aria-hidden="true">⚠️</span><span>{errorMessage}</span>
          </div>
        )}

        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-emerald-300">Escolha sua próxima descoberta</p>
            <h2 className="mt-1 font-display text-2xl font-black uppercase text-white sm:text-3xl">Pacotes da banca</h2>
          </div>
          <p className="text-[10px] text-slate-500">Novas figurinhas · Repetidas · Grandes lendas</p>
        </div>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {STORE_PACKS.map((pack) => {
            const isFree = pack.isDailyFree;
            const isLendas = pack.id === "lendas_90s";
            const canAfford = isFree ? dailyStatus.canClaim : isLendas ? wallet.fichasOuro >= 120 || wallet.contos >= 1500 : wallet.contos >= pack.priceCoins;

            return (
              <article
                key={pack.id}
                className={`group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-[#0d192a]/95 p-4 shadow-[0_14px_36px_rgba(0,0,0,.2)] transition duration-200 hover:-translate-y-1 hover:border-white/20 sm:p-5 ${isLendas ? "border-amber-300/45 ring-1 ring-amber-300/10" : "border-white/10"}`}
              >
                <div className={`pointer-events-none absolute inset-x-0 top-0 h-28 opacity-70 ${isLendas ? "bg-gradient-to-b from-amber-300/15 to-transparent" : isFree ? "bg-gradient-to-b from-emerald-300/10 to-transparent" : "bg-gradient-to-b from-sky-300/[.07] to-transparent"}`} />
                <div className="relative flex items-start justify-between gap-3">
                  <span className={`rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-wider ${isLendas ? "border-amber-300/35 bg-amber-300/10 text-amber-200" : isFree ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-200" : "border-white/10 bg-white/[.05] text-slate-300"}`}>
                    {pack.badge}
                  </span>
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{isFree ? "Presente diário" : isLendas ? "Pacote premium" : "Pacote de coleção"}</span>
                </div>

                <div className="relative my-5 flex min-h-[154px] items-center justify-center overflow-hidden rounded-xl border border-white/[.07] bg-gradient-to-br from-[#17283d] to-[#0a1423]">
                  <div className={`absolute h-28 w-28 rounded-full blur-2xl ${isLendas ? "bg-amber-300/20" : isFree ? "bg-emerald-300/15" : "bg-sky-300/10"}`} />
                  <div className={`relative flex h-[124px] w-[94px] -rotate-3 flex-col items-center justify-between overflow-hidden rounded-lg border p-2.5 shadow-[0_16px_30px_rgba(0,0,0,.35)] transition duration-300 group-hover:rotate-0 group-hover:scale-105 ${isLendas ? "border-amber-100/70 bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 text-amber-950" : isFree ? "border-emerald-100/50 bg-gradient-to-br from-emerald-300 via-emerald-600 to-emerald-950 text-white" : "border-sky-100/50 bg-gradient-to-br from-sky-300 via-blue-700 to-indigo-950 text-white"}`}>
                    <div className="flex w-full items-center justify-between text-[7px] font-black tracking-[.14em]"><span>ZERO TO TOP</span><span>★</span></div>
                    <span className="text-4xl drop-shadow-md" aria-hidden="true">{isLendas ? "👑" : isFree ? "🎁" : "⚽"}</span>
                    <div className="w-full border-t border-current/25 pt-1 text-center">
                      <p className="text-[8px] font-black uppercase tracking-wide">{pack.cardsCount} FIGURINHAS</p>
                      {pack.guaranteedRarity && <p className="mt-1 text-[7px] font-black uppercase tracking-wider">★ {pack.guaranteedRarity} ★</p>}
                    </div>
                  </div>
                  <div className="absolute bottom-2 right-3 text-[8px] font-bold uppercase tracking-[.2em] text-slate-600">ZTT · PACK</div>
                </div>

                <div className="relative flex-1">
                  <h3 className="font-display text-2xl font-black uppercase leading-none text-white">{pack.name}</h3>
                  <p className="mt-2 min-h-[40px] text-xs leading-relaxed text-slate-400">{pack.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-white/[.07] pt-3">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Conteúdo</span>
                    <span className="text-xs font-black text-slate-200">{pack.cardsCount} {pack.cardsCount === 1 ? "figurinha" : "figurinhas"}</span>
                  </div>
                  {pack.guaranteedRarity && (
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Garantia</span>
                      <span className={`text-[10px] font-black uppercase ${isLendas ? "text-amber-200" : "text-emerald-200"}`}>{pack.guaranteedRarity}</span>
                    </div>
                  )}
                </div>

                <div className="relative mt-5 border-t border-white/10 pt-4">
                  {isFree ? (
                    dailyStatus.canClaim ? (
                      <button onClick={() => handleBuyPack(pack)} className="w-full rounded-xl bg-emerald-300 px-4 py-3 text-xs font-black uppercase tracking-wide text-emerald-950 shadow-[0_8px_22px_rgba(52,211,153,.15)] transition hover:-translate-y-0.5 hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200">
                        🎁 Resgatar gratuitamente
                      </button>
                    ) : (
                      <div className="rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-center">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Próximo resgate em</p>
                        <p className="mt-1 font-mono text-lg font-black tabular-nums text-emerald-200">{formatRemainingTime(dailyStatus.msRemaining)}</p>
                      </div>
                    )
                  ) : isLendas ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => handleBuyPack(pack, false)} disabled={wallet.fichasOuro < 120} className={`rounded-xl px-2 py-3 text-[10px] font-black uppercase transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 ${wallet.fichasOuro >= 120 ? "bg-amber-300 text-amber-950 hover:bg-amber-200" : "cursor-not-allowed border border-white/10 bg-white/[.04] text-slate-600"}`}>
                        🟡 120 fichas
                      </button>
                      <button onClick={() => handleBuyPack(pack, true)} disabled={wallet.contos < 1500} className={`rounded-xl px-2 py-3 text-[10px] font-black uppercase transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 ${wallet.contos >= 1500 ? "border border-amber-200/40 bg-amber-300/10 text-amber-100 hover:bg-amber-300/20" : "cursor-not-allowed border border-white/10 bg-white/[.04] text-slate-600"}`}>
                        🪙 1.500 contos
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => handleBuyPack(pack)} disabled={wallet.contos < pack.priceCoins} className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 ${wallet.contos >= pack.priceCoins ? "bg-amber-300 text-slate-950 shadow-[0_8px_22px_rgba(250,204,21,.12)] hover:-translate-y-0.5 hover:bg-amber-200" : "cursor-not-allowed border border-white/10 bg-white/[.04] text-slate-600"}`}>
                      <span>{wallet.contos >= pack.priceCoins ? "Abrir pacote" : "Saldo insuficiente"}</span>
                      <span className="tabular-nums">{pack.priceCoins.toLocaleString()} 🪙</span>
                    </button>
                  )}
                  {!canAfford && !isFree && !isLendas && <p className="mt-2 text-center text-[9px] text-slate-500">Jogue partidas ou recicle repetidas para ganhar Contos.</p>}
                </div>
              </article>
            );
          })}
        </section>

        <aside className="mt-7 rounded-2xl border border-white/10 bg-[#0b1728]/80 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-300/10 text-lg" aria-hidden="true">💡</span>
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-amber-200">Como funciona a coleção?</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">A primeira cópia de cada figurinha vai direto para o seu <strong className="text-slate-200">Álbum Virtual</strong>. As repetidas vão para o <strong className="text-slate-200">Montinho</strong>, onde podem ser recicladas por Contos (Comum = 6, Incomum = 20, Rara = 70, Lenda = 250) ou trocadas com amigos na <strong className="text-slate-200">Pracinha</strong>.</p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
