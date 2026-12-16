import { useEffect, useRef, useState } from "react";
import type { CardRarity, CatalogCard } from "../economy/economyTypes";
import { RARITY_CONFIG } from "../economy/economyTypes";
import { RECYCLE_VALUES, removeDuplicateCard, addCoins } from "../economy/economyService";
import { sound } from "../audio";
import { ATTR_LABELS, POSITION_LABELS } from "../types";

type DrawnCard = {
  card: CatalogCard;
  wasNewInAlbum: boolean;
};

type Props = {
  packName: string;
  cards: DrawnCard[];
  onClose: () => void;
};

type Stage = "sealed" | "tearing" | "revealing" | "done";

// Configuração visual de aura/glow no verso para gerar o spoiler sutil de suspense
const BACK_AURA_CONFIG: Record<
  CardRarity,
  {
    glowClass: string;
    borderColor: string;
    badgeLabel: string;
    badgeColor: string;
    isLegendary: boolean;
  }
> = {
  COMUM: {
    glowClass: "shadow-[0_0_8px_rgba(148,163,184,0.35)]",
    borderColor: "border-slate-500",
    badgeLabel: "COMUM",
    badgeColor: "text-slate-400 border-slate-600 bg-slate-900/80",
    isLegendary: false,
  },
  INCOMUM: {
    glowClass: "shadow-[0_0_14px_rgba(34,197,94,0.5)]",
    borderColor: "border-green-500",
    badgeLabel: "INCOMUM",
    badgeColor: "text-green-300 border-green-500 bg-green-950/80",
    isLegendary: false,
  },
  RARA: {
    glowClass: "shadow-[0_0_20px_rgba(59,130,246,0.7)]",
    borderColor: "border-blue-400",
    badgeLabel: "RARA",
    badgeColor: "text-blue-200 border-blue-400 bg-blue-950/80",
    isLegendary: false,
  },
  LENDA: {
    glowClass:
      "shadow-[0_0_30px_rgba(250,204,21,0.95)] ring-2 ring-yellow-400/80 animate-pulse",
    borderColor: "border-yellow-400",
    badgeLabel: "★ LENDA ★",
    badgeColor: "text-yellow-300 border-yellow-400 bg-yellow-950/90 font-bold",
    isLegendary: true,
  },
};

export function PackOpeningModal({ packName, cards, onClose }: Props) {
  const [stage, setStage] = useState<Stage>("sealed");
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(new Set());
  const [isShaking, setIsShaking] = useState(false);
  const [walkoutCard, setWalkoutCard] = useState<CatalogCard | null>(null);
  const [isRevealingAll, setIsRevealingAll] = useState(false);
  const activeWalkoutRef = useRef<CatalogCard | null>(null);
  const walkoutQueueRef = useRef<CatalogCard[]>([]);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const schedule = (callback: () => void, delay: number) => {
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      callback();
    }, delay);
    timersRef.current.add(timer);
  };

  const clearScheduled = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current.clear();
    walkoutQueueRef.current = [];
    activeWalkoutRef.current = null;
  };

  useEffect(() => () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current.clear();
  }, []);

  // Filtra as repetidas e calcula o retorno em Contos pelo RECYCLE_VALUES
  const duplicateCards = cards.filter((c) => !c.wasNewInAlbum);
  const totalContosFromDuplicates = duplicateCards.reduce(
    (acc, c) => acc + (RECYCLE_VALUES[c.card.rarity] || 0),
    0
  );

  const handleTearPack = () => {
    if (stage !== "sealed") return;
    sound.playPackTear();
    setStage("tearing");
    schedule(() => sound.playPackTear(), 520);
    schedule(() => {
      setStage("revealing");
      sound.playCardReveal();
    }, 1850);
  };

  const handleRevealCard = (idx: number, card: CatalogCard) => {
    if (revealedIndices.has(idx) || isRevealingAll) return;
    const next = new Set(revealedIndices);
    next.add(idx);
    setRevealedIndices(next);

    if (card.rarity === "LENDA") {
      // 1. Som triunfal de lenda
      sound.playLegendaryReveal();
      // 2. Tremor na tela
      setIsShaking(true);
      schedule(() => setIsShaking(false), 600);
      // 3. Ativa o overlay cinematográfico do Walkout
      activeWalkoutRef.current = card;
      setWalkoutCard(card);
    } else {
      sound.playCardReveal();
    }

    if (next.size === cards.length) {
      schedule(() => {
        setStage("done");
      }, 500);
    }
  };

  const handleRevealAll = () => {
    if (isRevealingAll || stage !== "revealing") return;

    setIsRevealingAll(true);
    const pendingCards = cards
      .map((item, idx) => ({ item, idx }))
      .filter(({ idx }) => !revealedIndices.has(idx));

    if (pendingCards.length === 0) {
      setStage("done");
      setIsRevealingAll(false);
      return;
    }

    // Revelação em sequência: cada carta ganha seu próprio momento de destaque.
    pendingCards.forEach(({ item, idx }, order) => {
      schedule(() => {
        setRevealedIndices((current) => {
          const next = new Set(current);
          next.add(idx);
          return next;
        });

        if (item.card.rarity === "LENDA") {
          sound.playLegendaryReveal();
          setIsShaking(true);
          schedule(() => setIsShaking(false), 600);
          if (activeWalkoutRef.current) {
            walkoutQueueRef.current.push(item.card);
          } else {
            activeWalkoutRef.current = item.card;
            setWalkoutCard(item.card);
          }
        } else {
          sound.playCardReveal();
        }

        if (order === pendingCards.length - 1) {
          schedule(() => {
            setStage("done");
            setIsRevealingAll(false);
          }, 350);
        }
      }, order * 280);
    });
  };

  const handleFinish = () => {
    clearScheduled();
    sound.playStickerStick();
    onClose();
  };

  const handleRecycleDuplicates = () => {
    clearScheduled();
    // Vende todas as repetidas recém-tiradas e credita Contos na carteira
    duplicateCards.forEach((c) => {
      removeDuplicateCard(c.card.id);
    });
    addCoins(totalContosFromDuplicates);
    sound.playCoinEarn();
    onClose();
  };

  return (
    <div className={`pack-opening-scene fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto ${stage === "tearing" ? "pack-opening-scene--impact" : ""}`}>
      <div className="pack-opening-vignette" aria-hidden="true" />
      {/* OVERLAY CINEMATOGRÁFICO: WALKOUT DE LENDA */}
      {walkoutCard && (
        <div key={walkoutCard.id} className={`legend-walkout fixed inset-0 z-[60] flex flex-col items-center justify-center p-4 overflow-hidden ${isShaking ? "animate-screen-shake" : ""}`}>
          {/* Raios Dourados Girando ao Fundo */}
          <div className="walkout-light-rays absolute w-[600px] h-[600px] sm:w-[900px] sm:h-[900px] rounded-full pointer-events-none" />
          <div className="walkout-stadium-lights absolute inset-x-0 top-0 pointer-events-none" />
          <div className="walkout-particles absolute inset-0 pointer-events-none" aria-hidden="true" />

          {/* Faíscas e estrelas */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
            <div className="text-6xl sm:text-8xl animate-pulse">✨</div>
          </div>

          <div className="walkout-content relative z-10 flex flex-col items-center text-center max-w-md w-full">
            <div className="walkout-kicker mb-4 rounded-full border border-amber-200/40 bg-amber-300/10 px-5 py-2 text-[10px] font-black uppercase tracking-[.35em] text-amber-200">
              ⚡ WALKOUT LENDÁRIO! ⚡
            </div>

            <h2 className="walkout-player-name mb-1 text-center font-display text-4xl font-black uppercase tracking-[.12em] text-amber-100 sm:text-6xl">
              {walkoutCard.name.toUpperCase()}
            </h2>
            <div className="walkout-meta font-arcade text-xs text-arcade-cream/90 mb-5">
              {POSITION_LABELS[walkoutCard.position]} · OVR {walkoutCard.ovr} · COLEÇÃO ANOS 90
            </div>

            {/* Carta Grande em Destaque */}
            <div className="walkout-card relative flex h-[390px] w-[270px] flex-col justify-between overflow-hidden rounded-[26px] border border-amber-100/70 bg-gradient-to-b from-[#fff3c4] via-[#e9c66e] to-[#8f6422] p-4 text-[#17130a] sm:h-[450px] sm:w-[310px]">
              <div className="flex justify-between items-center border-b-2 border-arcade-dark pb-1">
                <span className="font-arcade text-[10px] text-arcade-red font-bold">
                  #{walkoutCard.slotNumber}
                </span>
                <span className="font-arcade text-[9px] px-2 py-0.5 rounded bg-yellow-400 text-arcade-dark font-bold">
                  LENDA
                </span>
              </div>

              {/* Centro com OVR Gigante e Ícone */}
              <div className="flex flex-col items-center justify-center my-2">
                <div className="text-4xl sm:text-5xl mb-1 animate-pulse">👑</div>
                <div className="font-arcade text-3xl sm:text-4xl text-yellow-400 bg-arcade-dark px-4 py-1 border-2 border-yellow-400 shadow-md">
                  {walkoutCard.ovr}
                </div>
                <span className="font-arcade text-[9px] text-arcade-dark/80 mt-1 uppercase">
                  CLASSIFICAÇÃO GERAL
                </span>
              </div>

              {/* Atributos Resumidos */}
              <div className="grid grid-cols-3 gap-1 bg-arcade-dark/10 p-1.5 rounded text-[8px] font-arcade">
                {Object.entries(walkoutCard.attrs).slice(0, 3).map(([k, v]) => (
                  <div key={k} className="text-center">
                    <span className="text-arcade-dark/60 block text-[7px]">
                      {ATTR_LABELS[k as keyof typeof ATTR_LABELS]?.slice(0, 3)}
                    </span>
                    <span className="font-bold text-arcade-dark">{v}</span>
                  </div>
                ))}
              </div>

              <div className="mt-1 pt-1 border-t border-arcade-dark/30 text-center font-arcade text-[8px] text-arcade-green font-bold">
                🌟 FIGURINHA DOURADA
              </div>
            </div>

            {/* Botão para Continuar */}
            <button
              type="button"
              onClick={() => {
                const nextWalkout = walkoutQueueRef.current.shift() ?? null;
                activeWalkoutRef.current = nextWalkout;
                setWalkoutCard(nextWalkout);
              }}
              className="mt-6 font-arcade text-xs sm:text-sm px-6 py-3 bg-yellow-400 text-arcade-dark border-3 border-arcade-cream shadow-[0_0_20px_rgba(250,204,21,0.7)] hover:bg-yellow-300 active:scale-95 transition-all cursor-pointer font-bold"
            >
              CONTINUAR ABERTURA ➔
            </button>
          </div>
        </div>
      )}

      {/* MODAL PRINCIPAL DE ABERTURA */}
      <div
        className={`relative flex max-h-[96dvh] w-full max-w-5xl flex-col items-center overflow-hidden rounded-[28px] border border-white/10 bg-[#091426]/95 p-4 text-center shadow-[0_30px_100px_rgba(0,0,0,.65)] backdrop-blur-2xl sm:max-h-[92dvh] sm:p-7 flex flex-col items-center text-center relative overflow-hidden rounded-xl ${
          isShaking ? "animate-screen-shake" : ""
        }`}
      >
        {/* Botão Fechar (X) fixo no topo direito */}
        <button
          type="button"
          onClick={handleFinish}
          className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 w-9 h-9 rounded-full bg-white/[.06] hover:bg-rose-500/15 border border-white/10 text-slate-200 flex items-center justify-center font-arcade text-xs sm:text-sm active:scale-95 transition-all z-20 cursor-pointer shadow"
          title="Fechar e ir para o Álbum"
          aria-label="Fechar"
        >
          ✕
        </button>

        {/* Glow effect */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-sky-400/[.09] rounded-full blur-[100px] pointer-events-none" />

        <div className="text-[10px] font-black uppercase tracking-[.3em] text-amber-200 sm:text-xs pr-8">
          {packName}
        </div>
        <div className="mb-4 mt-1 text-xs text-slate-400 sm:mb-6">
          {stage === "sealed" && "Rasgue o pacotinho e descubra o que veio!"}
          {stage === "tearing" && "A torcida está de pé..."}
          {stage === "revealing" && "Cada figurinha pode esconder uma surpresa. Revele uma a uma!"}
          {stage === "done" && "Figurinhas reveladas com sucesso!"}
        </div>

        {/* STAGE: SEALED PACK */}
        {stage === "sealed" && (
          <div className="flex flex-col items-center gap-5 my-4 sm:my-6 overflow-y-auto">
            <div
              className="relative group cursor-pointer animate-pulse hover:scale-105 transition-transform"
              onClick={handleTearPack}
            >
              <div className="pack-halo" aria-hidden="true" />
              <div className="pack-foil h-[300px] w-[218px] sm:h-[340px] sm:w-[245px] flex flex-col items-center justify-between p-4">
                <div className="font-arcade text-xs text-arcade-dark border-2 border-arcade-dark px-2 py-0.5 bg-arcade-cream/80 rounded">
                  ZTT 90s
                </div>
                <div className="pack-emblem text-6xl drop-shadow-lg">⚽</div>
                <div className="pack-title text-2xl font-black uppercase tracking-tight">ZERO TO TOP</div>
                <div className="pack-edition">PACOTE ESPECIAL · ANOS 90</div>
                <div className="font-arcade text-[10px] text-arcade-dark/80">
                  {cards.length} FIGURINHAS
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTearPack}
              className="rounded-xl bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 px-8 py-3.5 text-xs font-black uppercase tracking-[.16em] text-slate-950 shadow-[0_12px_35px_rgba(250,204,21,.2)] hover:bg-arcade-yellow hover:text-arcade-dark active:scale-95 transition-all cursor-pointer font-bold"
            >
              ✂️ RASGAR PACOTINHO!
            </button>
          </div>
        )}

        {/* STAGE: TEARING ANIMATION */}
        {stage === "tearing" && (
          <div className="pack-tear-sequence flex flex-col items-center justify-center gap-7 py-16 sm:py-24">
            <div className="stadium-beam stadium-beam--left" />
            <div className="stadium-beam stadium-beam--right" />
            <div className="pack-burst" aria-hidden="true"><span>⚽</span></div>
            <div className="pack-tear-copy text-center">
              <div className="font-display text-4xl sm:text-6xl font-black uppercase tracking-[.18em] text-amber-100">É AGORA!</div>
              <div className="mt-3 font-arcade text-[10px] sm:text-xs tracking-[.24em] text-amber-300">PREPARE-SE PARA A REVELAÇÃO</div>
            </div>
            <div className="pack-tear-progress"><span /></div>
          </div>
        )}

        {/* STAGE: REVEALING & DONE */}
        {(stage === "revealing" || stage === "done") && (
          <div className="w-full flex-1 flex flex-col items-center min-h-0 overflow-hidden">
            {/* Área Rolável das Cartas (2 colunas no mobile, 3 ou 5 no desktop) */}
            <div className="w-full flex-1 overflow-y-auto px-1 py-1">
              <div className="grid grid-cols-2 justify-items-center gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 w-full justify-items-center">
                {cards.map((item, idx) => {
                  const isFlipped = revealedIndices.has(idx);
                  const rConf = RARITY_CONFIG[item.card.rarity];
                  const aura = BACK_AURA_CONFIG[item.card.rarity];

                  return (
                    <div
                      key={item.card.id + idx}
                      onClick={() => handleRevealCard(idx, item.card)}
                      role="button"
                      tabIndex={isFlipped || isRevealingAll ? -1 : 0}
                      aria-label={isFlipped ? item.card.name : `Revelar figurinha ${idx + 1}`}
                      aria-disabled={isFlipped || isRevealingAll}
                      onKeyDown={(event) => {
                        if ((event.key === "Enter" || event.key === " ") && !isFlipped) {
                          event.preventDefault();
                          handleRevealCard(idx, item.card);
                        }
                      }}
                      className={`w-full max-w-[170px] overflow-hidden rounded-2xl cursor-pointer transition-all duration-300 transform perspective-1000 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                        isFlipped ? "rotate-0 scale-100" : "hover:-translate-y-1.5"
                      }`}
                    >
                      {!isFlipped ? (
                        /* Card Back COM SPOILER DE LUZ / AURA DE RARIDADE */
                        <div
                          className={`w-full h-full bg-gradient-to-br from-[#172c46] via-[#0b192c] to-[#050c18] border ${aura.borderColor} ${aura.glowClass} rounded-sm p-2 sm:p-3 flex flex-col items-center justify-between shadow-arcade relative overflow-hidden`}
                        >
                          {/* Partículas douradas pulsantes exclusivas de Lenda */}
                          {aura.isLegendary && (
                            <div className="absolute inset-0 bg-yellow-400/10 animate-pulse pointer-events-none flex items-center justify-center">
                              <span className="text-3xl opacity-30 animate-spin-slow">✨</span>
                            </div>
                          )}

                          {/* Top Tag do Spoiler */}
                          <div
                            className={`font-arcade text-[7px] sm:text-[8px] px-1.5 py-0.5 rounded border ${aura.badgeColor} z-10`}
                          >
                            {aura.badgeLabel}
                          </div>

                          {/* Centro com Ícone */}
                          <div className="relative z-10 flex flex-col items-center">
                            <span
                              className={`text-2xl sm:text-3xl ${
                                aura.isLegendary ? "animate-bounce" : "animate-pulse"
                              }`}
                            >
                              {aura.isLegendary ? "👑" : "⚽"}
                            </span>
                            <span className="font-arcade text-[8px] text-arcade-cream/60 mt-1">
                              ?
                            </span>
                          </div>

                          {/* Botão de Clique */}
                          <div className="font-arcade text-[7px] sm:text-[8px] text-arcade-cream bg-arcade-dark px-2 py-0.5 sm:py-1 border border-arcade-yellow z-10">
                            DESVIRAR
                          </div>
                        </div>
                      ) : (
                        /* Card Front */
                        <div
                          className={`w-full h-full bg-gradient-to-b from-[#fff8df] via-[#e8d9ae] to-[#bca36c] text-slate-950 border-[3px] ${rConf.glowClass} flex flex-col justify-between p-1.5 sm:p-2 rounded-sm shadow-arcade card-face-reveal`}
                          style={{ borderColor: rConf.borderColor }}
                        >
                          {/* Header */}
                          <div className="flex justify-between items-center border-b sm:border-b-2 border-arcade-dark pb-0.5 sm:pb-1">
                            <span className="font-arcade text-[8px] sm:text-[9px] text-arcade-red">
                              #{item.card.slotNumber}
                            </span>
                            <span
                              className="font-arcade text-[7px] sm:text-[8px] px-1 sm:px-1.5 py-0.5 rounded text-white font-bold"
                              style={{ backgroundColor: rConf.badgeBg }}
                            >
                              {rConf.label}
                            </span>
                          </div>

                          {/* Name & Position */}
                          <div className="my-0.5 sm:my-1 text-center">
                            <div className="font-arcade text-[10px] sm:text-xs text-arcade-dark truncate uppercase tracking-wider font-bold">
                              {item.card.name.toUpperCase()}
                            </div>
                            <div className="font-arcade text-[7px] sm:text-[8px] text-arcade-dark/70">
                              {POSITION_LABELS[item.card.position]}
                            </div>
                          </div>

                          {/* OVR & Badge */}
                          <div className="flex justify-center items-center my-0.5 sm:my-1">
                            <div className="font-arcade text-base sm:text-lg px-2 py-0.5 bg-arcade-dark text-arcade-yellow border border-arcade-yellow">
                              {item.card.ovr}
                            </div>
                          </div>

                          {/* Attributes Mini-table */}
                          <div className="grid grid-cols-3 gap-0.5 sm:gap-1 bg-arcade-dark/10 p-1 rounded text-[7px] sm:text-[8px] font-arcade">
                            {Object.entries(item.card.attrs).slice(0, 3).map(([k, v]) => (
                              <div key={k} className="text-center">
                                <span className="text-arcade-dark/60 block text-[6px]">
                                  {ATTR_LABELS[k as keyof typeof ATTR_LABELS]?.slice(0, 3)}
                                </span>
                                <span className="font-bold text-arcade-dark">{v}</span>
                              </div>
                            ))}
                          </div>

                          {/* Status Stamp: NEW vs DUPLICATE */}
                          <div className="mt-0.5 sm:mt-1 pt-0.5 sm:pt-1 border-t border-arcade-dark/30">
                            {item.wasNewInAlbum ? (
                              <div className="font-arcade text-[7px] sm:text-[8px] bg-arcade-green text-arcade-cream py-0.5 px-1 rounded animate-pulse font-bold">
                                🌟 NOVA NO ÁLBUM!
                              </div>
                            ) : (
                              <div className="font-arcade text-[7px] sm:text-[8px] bg-amber-500 text-arcade-dark py-0.5 px-1 rounded font-bold">
                                🔁 REPETIDA (+1)
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* FOOTER FIXO: BOTÕES DE DESVIRAR, COLAR NO ÁLBUM OU RECICLAR REPETIDAS */}
            <div className="w-full pt-3 mt-2 border-t border-white/10 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-2.5 shrink-0 bg-[#091426]">
              {stage === "revealing" && revealedIndices.size < cards.length && (
                <button
                  type="button"
                  onClick={handleRevealAll}
                  disabled={isRevealingAll}
                  className="w-full sm:w-auto disabled:cursor-wait disabled:opacity-60 font-arcade text-[10px] sm:text-xs px-4 py-2.5 bg-arcade-blue hover:bg-arcade-yellow hover:text-arcade-dark text-arcade-cream border-2 border-arcade-yellow active:scale-95 transition-all cursor-pointer shadow"
                >
                  ⚡ DESVIRAR TODAS ({cards.length - revealedIndices.size})
                </button>
              )}

              {(stage === "done" || revealedIndices.size === cards.length) && (
                <>
                  {/* Botão de Venda Rápida de Repetidas (Se houver repetidas) */}
                  {duplicateCards.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRecycleDuplicates}
                      className="w-full sm:w-auto font-arcade text-xs sm:text-sm px-4 sm:px-5 py-2.5 sm:py-3 bg-amber-500 text-arcade-dark border-3 border-yellow-300 shadow-arcade hover:bg-yellow-400 active:scale-95 transition-all cursor-pointer font-bold flex items-center justify-center gap-1.5"
                    >
                      <span>💰</span>
                      <span>
                        VENDER {duplicateCards.length} REPETIDA{duplicateCards.length > 1 ? "S" : ""} (+{totalContosFromDuplicates} CONTO)
                      </span>
                    </button>
                  )}

                  {/* Botão Padrão: Colar Tudo no Álbum */}
                  <button
                    type="button"
                    onClick={handleFinish}
                    className="w-full sm:w-auto font-arcade text-xs sm:text-sm px-5 sm:px-6 py-2.5 sm:py-3 bg-arcade-green text-arcade-cream border-3 sm:border-4 border-arcade-yellow shadow-arcade hover:bg-arcade-yellow hover:text-arcade-dark active:scale-95 transition-all cursor-pointer font-bold"
                  >
                    📖 {duplicateCards.length > 0 ? "GUARDAR TUDO NO ÁLBUM ➔" : "COLAR NO ÁLBUM & CONTINUAR ➔"}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
