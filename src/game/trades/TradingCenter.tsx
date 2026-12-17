import { useState } from "react";
import {
  buyMarketListing,
  createTradeListing,
  getDuplicatesList,
  getMarketListings,
  getPlayerInventory,
  sellDuplicateCard,
} from "../economy/economyService";
import { getCardById, getMasterCatalog } from "../economy/cardCatalog";
import { readIdentity, ensurePlayerId } from "../storage";
import { RARITY_CONFIG } from "../economy/economyTypes";
import { sound } from "../audio";
import { POSITION_LABELS } from "../types";

type Props = {
  onBack: () => void;
  onOpenShop: () => void;
};

type Tab = "duplicates" | "market" | "p2p";

export function TradingCenter({ onBack, onOpenShop }: Props) {
  const [tab, setTab] = useState<Tab>("duplicates");
  const [duplicates, setDuplicates] = useState(getDuplicatesList());
  const [listings, setListings] = useState(getMarketListings());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Listing Modal State
  const [listingCardId, setListingCardId] = useState<string | null>(null);
  const [listingPrice, setListingPrice] = useState<number>(50);

  // P2P Room State
  const [p2pCode, setP2pCode] = useState("");
  const [p2pSelectedMyCard, setP2pSelectedMyCard] = useState<string | null>(null);
  const [p2pActiveRoom, setP2pActiveRoom] = useState<string | null>(null);

  const identity = readIdentity() ?? {
    playerId: ensurePlayerId(),
    nickname: "Colecionador",
    avatar: "av1",
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSellDuplicate = (cardId: string) => {
    const res = sellDuplicateCard(cardId);
    if (res.success) {
      sound.playCoinEarn();
      setDuplicates(getDuplicatesList());
      showToast(`Figurinha vendida! +${res.earnedCoins} Conto.`);
    } else {
      sound.playPointLost();
      showToast("Não foi possível vender. Você só pode vender figurinhas repetidas!");
    }
  };

  const handleCreateListing = () => {
    if (!listingCardId) return;
    const res = createTradeListing(
      identity.playerId,
      identity.nickname,
      identity.avatar,
      listingCardId,
      listingPrice,
      null,
    );
    if (res.success) {
      sound.playCoinEarn();
      setDuplicates(getDuplicatesList());
      setListings(getMarketListings());
      setListingCardId(null);
      showToast("Anúncio publicado na Feira do Álbum!");
    } else {
      sound.playPointLost();
      showToast(res.error ?? "Erro ao publicar anúncio.");
    }
  };

  const handleBuyListing = (listingId: string) => {
    const res = buyMarketListing(listingId, identity.playerId);
    if (res.success) {
      sound.playCoinEarn();
      setListings(getMarketListings());
      setDuplicates(getDuplicatesList());
      showToast("Compra realizada com sucesso! Figurinha adicionada ao álbum.");
    } else {
      sound.playPointLost();
      showToast(res.error ?? "Erro na compra.");
    }
  };

  const handleStartP2P = () => {
    if (!p2pCode.trim()) {
      showToast("Insira um código de 5 letras para a sala.");
      return;
    }
    sound.playAttrSelect();
    setP2pActiveRoom(p2pCode.toUpperCase());
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#071225] text-slate-100 flex flex-col px-4 py-6 md:px-8 md:py-8 pb-28 md:pb-10"><div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,89,135,.34),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(212,164,48,.10),transparent_42%)]" />
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#10233b] border border-amber-300/40 px-5 py-3 text-amber-200 text-xs font-bold shadow-2xl">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="relative z-10 max-w-6xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 mb-7">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              sound.playAttrSelect();
              onBack();
            }}
            className="rounded-xl px-4 py-2.5 bg-white/5 text-amber-300 border border-white/15 hover:bg-white/10 transition-colors text-xs font-bold tracking-wide"
          >
            ← VOLTAR
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white flex items-center gap-2">
              <span className="text-amber-300">🌳</span>
              <span>A PRACINHA</span>
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              O ponto de encontro dos colecionadores! Negocie no montinho, anuncie ou troque com amigos!
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            sound.playAttrSelect();
            onOpenShop();
          }}
          className="rounded-xl px-4 py-3 bg-emerald-400 text-emerald-950 font-extrabold text-xs tracking-wide shadow-[0_10px_30px_rgba(52,211,153,.16)] hover:bg-emerald-300 transition-colors flex items-center gap-2"
        >
          <span>📰</span>
          <span>IR À BANCA DE JORNAL</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-1 sm:grid-cols-3 gap-2 mb-6 rounded-2xl border border-white/10 bg-[#0c1a30]/85 p-2 shadow-2xl backdrop-blur-xl">
        <button
          onClick={() => {
            sound.playAttrSelect();
            setTab("duplicates");
          }}
          className={`rounded-xl min-h-12 justify-center font-bold text-[11px] px-3 py-3 border transition-all flex items-center gap-2 ${
            tab === "duplicates"
              ? "bg-amber-300 text-slate-950 border-amber-200 shadow-lg shadow-amber-400/10"
              : "bg-white/[0.035] text-slate-300 border-white/10 hover:bg-white/[0.08]"
          }`}
        >
          <span>🥞</span>
          <span>MEU MONTINHO ({duplicates.reduce((acc, d) => acc + d.duplicatesCount, 0)})</span>
        </button>

        <button
          onClick={() => {
            sound.playAttrSelect();
            setTab("market");
          }}
          className={`rounded-xl min-h-12 justify-center font-bold text-[11px] px-3 py-3 border transition-all flex items-center gap-2 ${
            tab === "market"
              ? "bg-amber-300 text-slate-950 border-amber-200 shadow-lg shadow-amber-400/10"
              : "bg-white/[0.035] text-slate-300 border-white/10 hover:bg-white/[0.08]"
          }`}
        >
          <span>🎪</span>
          <span>FEIRINHA DA PRAÇA</span>
        </button>

        <button
          onClick={() => {
            sound.playAttrSelect();
            setTab("p2p");
          }}
          className={`rounded-xl min-h-12 justify-center font-bold text-[11px] px-3 py-3 border transition-all flex items-center gap-2 ${
            tab === "p2p"
              ? "bg-violet-500 text-white border-violet-300 shadow-lg shadow-violet-500/15"
              : "bg-white/[0.035] text-slate-300 border-white/10 hover:bg-white/[0.08]"
          }`}
        >
          <span>🤝</span>
          <span>BATER CARA / TROCA 1X1</span>
        </button>
      </div>

      {/* TAB 1: MEU MONTINHO (DUPLICATES) */}
      {tab === "duplicates" && (
        <div className="relative z-10 max-w-6xl w-full mx-auto flex flex-col gap-4">
          <div className="rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] p-4 text-sm text-amber-100/80 flex items-start gap-3">
            <span>
              Regra da Praça: A 1ª cópia fica <b>sempre colada no seu Álbum</b>. Apenas as cópias repetidas (2ª em diante) podem ser vendidas ou trocadas!
            </span>
          </div>

          {duplicates.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#0d1b30] p-12 text-center shadow-2xl">
              <div className="text-4xl mb-3">🥞</div>
              <div className="text-sm font-black tracking-widest text-amber-300 mb-2">
                SEU MONTINHO ESTÁ VAZIO!
              </div>
              <p className="text-sm text-slate-400 max-w-md mx-auto mb-5">
                Você não possui figurinhas repetidas no momento. Passe na <b>Banca de Jornal</b> para abrir pacotinhos e conseguir repetidas!
              </p>
              <button
                onClick={onOpenShop}
                className="font-arcade text-xs px-4 py-2.5 bg-arcade-green text-arcade-cream border-2 border-arcade-yellow shadow-arcade hover:bg-arcade-yellow hover:text-arcade-dark flex items-center justify-center gap-1.5 mx-auto"
              >
                <span>📰</span>
                <span>COMPRAR PACOTES NA BANCA</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {duplicates.map(({ card, duplicatesCount, sellPrice }) => {
                const rConf = RARITY_CONFIG[card.rarity];

                return (
                  <div
                    key={card.id}
                    className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#142844] to-[#0b1729] p-5 flex flex-col justify-between shadow-xl shadow-black/20 transition-all hover:-translate-y-1 hover:border-amber-300/40"
                  >
                    {/* Badge */}
                    <div className="absolute top-3 right-3 rounded-full bg-amber-300/15 text-amber-200 border border-amber-300/20 px-2.5 py-1 text-[10px] font-extrabold tracking-wide">
                      {duplicatesCount}x REPETIDA
                    </div>

                    <div>
                      <div className="text-[10px] font-bold tracking-widest text-slate-500 mb-2">
                        #{card.slotNumber} · {card.position}
                      </div>
                      <div className="text-lg font-black text-white truncate mb-2 uppercase tracking-wide">
                        {card.name.toUpperCase()}
                      </div>
                      <div className="flex items-center gap-2 mb-4">
                        <span className="rounded-lg text-xs font-extrabold px-2.5 py-1 bg-sky-400/10 text-sky-200 border border-sky-300/20">
                          OVR {card.ovr}
                        </span>
                        <span
                          className="rounded-lg text-[9px] font-extrabold px-2 py-1 text-white"
                          style={{ backgroundColor: rConf.badgeBg }}
                        >
                          {rConf.label}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-3 border-t border-white/10">
                      {card.isExclusive ? (
                        <div className="bg-amber-950/80 border border-amber-500/50 p-2 text-center rounded">
                          <span className="font-arcade text-[8px] text-amber-300 flex items-center justify-center gap-1">
                            <span>⭐</span>
                            <span>FIGURINHA EXCLUSIVA DE APOIADOR (NÃO NEGOCIÁVEL)</span>
                          </span>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleSellDuplicate(card.id)}
                            className="w-full rounded-xl text-xs font-extrabold py-3 bg-emerald-400 text-emerald-950 hover:bg-emerald-300 transition-all flex items-center justify-center gap-2"
                          >
                            <span>🪙</span>
                            <span>VENDER (+{sellPrice} CONTO)</span>
                          </button>

                          <button
                            onClick={() => {
                              setListingCardId(card.id);
                              setListingPrice(sellPrice);
                            }}
                            className="w-full rounded-xl text-xs font-bold py-3 bg-white/[0.05] text-amber-200 border border-amber-300/30 hover:bg-amber-300/10 transition-all"
                          >
                            🎪 ANUNCIAR NA FEIRA
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Modal Anunciar */}
          {listingCardId && (
            <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="rounded-2xl bg-[#10233b] border border-amber-300/30 max-w-sm w-full p-6 shadow-2xl">
                <div className="text-sm font-black tracking-widest text-amber-300 mb-2">
                  ANUNCIAR NA FEIRA
                </div>
                <p className="text-sm text-slate-400 mb-4">
                  Defina o valor em moedas ZTT que deseja receber pela sua figurinha repetida:
                </p>

                <div className="flex items-center gap-2 mb-4 rounded-xl bg-[#071225] p-3 border border-white/10">
                  <span className="text-xl">🪙</span>
                  <input
                    type="number"
                    min="10"
                    max="1000"
                    value={listingPrice}
                    onChange={(e) => setListingPrice(Number(e.target.value))}
                    className="w-full bg-transparent text-amber-200 text-sm font-bold outline-none"
                  />
                  <span className="font-arcade text-[9px] text-arcade-cream/60">
                    MOEDAS
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setListingCardId(null)}
                    className="flex-1 rounded-xl text-xs font-bold py-3 bg-white/5 text-slate-300 hover:bg-white/10"
                  >
                    CANCELAR
                  </button>
                  <button
                    onClick={handleCreateListing}
                    className="flex-1 rounded-xl text-xs font-extrabold py-3 bg-emerald-400 text-emerald-950 hover:bg-emerald-300"
                  >
                    PUBLICAR
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FEIRA DO ÁLBUM (MARKETPLACE) */}
      {tab === "market" && (
        <div className="relative z-10 max-w-6xl w-full mx-auto flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {listings
              .filter((l) => l.status === "active")
              .map((item) => {
                const card = getCardById(item.offeredCardId);
                if (!card) return null;
                const rConf = RARITY_CONFIG[card.rarity];
                const isMyListing = item.sellerId === identity.playerId;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#142844] to-[#0b1729] p-5 shadow-xl shadow-black/20 flex flex-col justify-between transition-all hover:-translate-y-1 hover:border-amber-300/40"
                  >
                    <div>
                      {/* Seller header */}
                      <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm">👤</span>
                          <span className="text-xs font-bold text-slate-300">
                            {item.sellerNickname}
                          </span>
                        </div>
                        {isMyListing && (
                          <span className="text-[9px] font-extrabold tracking-wide bg-amber-300/10 px-2 py-1 rounded-full text-amber-200">
                            SEU ANÚNCIO
                          </span>
                        )}
                      </div>

                      {/* Card Details */}
                      <div className="text-[10px] font-bold tracking-widest text-slate-500">
                        #{card.slotNumber} · {POSITION_LABELS[card.position]}
                      </div>
                      <div className="text-lg font-black text-white truncate my-2 uppercase tracking-wide">
                        {card.name.toUpperCase()}
                      </div>

                      <div className="flex items-center gap-2 mb-4">
                        <span className="rounded-lg text-xs font-extrabold px-2.5 py-1 bg-sky-400/10 text-sky-200 border border-sky-300/20">
                          OVR {card.ovr}
                        </span>
                        <span
                          className="rounded-lg text-[9px] font-extrabold px-2 py-1 text-white"
                          style={{ backgroundColor: rConf.badgeBg }}
                        >
                          {rConf.label}
                        </span>
                      </div>
                    </div>

                    {/* Buy Action */}
                    <div className="pt-3 border-t border-white/10">
                      {isMyListing ? (
                        <div className="text-xs text-center text-slate-400 py-3">
                          Aguardando comprador ({item.priceCoins} 🪙)
                        </div>
                      ) : (
                        <button
                          onClick={() => handleBuyListing(item.id)}
                          className="w-full rounded-xl text-xs font-extrabold py-3 bg-emerald-400 text-emerald-950 hover:bg-emerald-300 flex items-center justify-center gap-2 transition-all active:scale-[.98]"
                        >
                          <span>🪙</span>
                          <span>COMPRAR POR {item.priceCoins} CONTO</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 3: TROCA COM AMIGOS (P2P CODE) */}
      {tab === "p2p" && (
        <div className="relative z-10 max-w-3xl w-full mx-auto rounded-3xl border border-white/10 bg-gradient-to-br from-[#132945] to-[#091629] p-6 md:p-8 shadow-2xl text-center">
          {!p2pActiveRoom ? (
            <div className="flex flex-col items-center gap-4">
              <div className="text-4xl">🤝</div>
              <div className="text-sm font-black tracking-widest text-amber-300">
                MESA DE TROCA DIRETA (P2P)
              </div>
              <p className="text-sm text-slate-400 max-w-md">
                Combine com seu amigo, crie ou digite o código de 5 letras da sala de troca e selecionem uma figurinha repetida de cada lado!
              </p>

              <div className="flex flex-col sm:flex-row gap-2 w-full max-w-sm">
                <input
                  type="text"
                  maxLength={5}
                  placeholder="CÓDIGO (EX: COPA9)"
                  value={p2pCode}
                  onChange={(e) => setP2pCode(e.target.value.toUpperCase())}
                  className="min-w-0 flex-1 rounded-xl bg-[#071225] text-amber-200 text-center tracking-widest text-sm p-3 border border-white/15 outline-none uppercase placeholder:text-slate-600 focus:border-amber-300/60"
                />
                <button
                  onClick={handleStartP2P}
                  className="rounded-xl text-xs font-extrabold px-5 py-3 bg-emerald-400 text-emerald-950 hover:bg-emerald-300"
                >
                  ENTRAR NA SALA
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="flex justify-between items-center w-full border-b border-white/10 pb-3">
                <span className="text-xs font-bold text-amber-300">
                  SALA DE TROCA: <b className="text-arcade-cream">{p2pActiveRoom}</b>
                </span>
                <button
                  onClick={() => setP2pActiveRoom(null)}
                  className="font-arcade text-[9px] text-arcade-red hover:underline"
                >
                  SAIR DA SALA
                </button>
              </div>

              <p className="mt-1 text-sm text-slate-400">
                Selecione qual figurinha do seu Montinho você quer colocar na mesa:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full my-3 max-h-60 overflow-y-auto">
                {duplicates.filter(({ card }) => !card.isExclusive).map(({ card }) => (
                  <button
                    key={card.id}
                    onClick={() => setP2pSelectedMyCard(card.id)}
                    className={`rounded-xl p-3 border text-left transition-all ${
                      p2pSelectedMyCard === card.id
                        ? "bg-amber-300/15 text-amber-100 border-amber-300 scale-[1.02]"
                        : "bg-white/[0.04] text-slate-200 border-white/10 hover:bg-white/[0.08]"
                    }`}
                  >
                    <div className="font-arcade text-[8px] text-arcade-red">
                      #{card.slotNumber} · {card.position}
                    </div>
                    <div className="text-xs font-extrabold truncate uppercase tracking-wide">
                      {card.name.toUpperCase()}
                    </div>
                  </button>
                ))}
              </div>

              {p2pSelectedMyCard && (
                <div className="w-full rounded-2xl bg-amber-300/[0.07] p-4 border border-amber-300/25 text-center">
                  <div className="text-xs font-black tracking-widest text-amber-300 mb-2">
                    FIGURINHA SELECIONADA NA MESA!
                  </div>
                  <button
                    onClick={() => {
                      sound.playStickerStick();
                      showToast("Proposta de troca enviada para a sala!");
                    }}
                    className="rounded-xl text-xs font-extrabold px-6 py-3 bg-emerald-400 text-emerald-950 hover:bg-emerald-300 shadow-lg"
                  >
                    CONFIRMAR TROCA 🤝
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
