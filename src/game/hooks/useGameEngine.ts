import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import type {
  AttrKey,
  Card,
  Difficulty,
  LastResult,
  Position,
  PositionResult,
  RoundLog,
  Trap,
} from "../types";
import { ATTR_LABELS, POSITIONS, TRAP_LABELS } from "../types";
import {
  aiPenaltyChoice,
  canPlayTrap,
  resolveDuel,
} from "../engine";
import {
  loadTacticalMemory,
  pickAttrAIAdaptive,
  aiReactTrapAdaptive,
  getAITaunt,
  recordTacticalStatBatch,
} from "../aiTacticalEngine";
import { getPlayerLevel, recordMatchResult } from "../playerLevel";
import { buildDeck } from "../data";
import { sound } from "../audio";
import { DUEL_CONFRONTATION_COUNT, getMatchWinner } from "../duelRules";

export type Phase =
  | "POS_INTRO"
  | "PAR_OU_IMPAR"
  | "TRAP_ANNOUNCE"
  | "PICK_ATTR"
  | "ANNOUNCE_ATTR"
  | "REVEAL"
  | "PENALTY"
  | "PENALTY_RESULT"
  | "POS_END"
  | "HALF_TIME"
  | "GAME_END";

export type PendingResolve = { log: RoundLog; playerDir?: number | null } | null;

export type Reward = { p: Trap | null; ai: Trap | null };

export type GameState = {
  pDeck: Card[];
  aiDeck: Card[];
  difficulty: Difficulty;
  posIdx: number;
  roundIdx: number;
  posScore: { p: number; ai: number };
  goals: { p: number; ai: number };
  pTraps: Trap[];
  aiTraps: Trap[];
  pTrapsUsed: number;
  aiTrapsUsed: number;
  pTrapPlayed: Trap | null;
  aiTrapPlayed: Trap | null;
  chooser: "P" | "AI";
  phase: Phase;
  chosenAttr: AttrKey | null;
  toast: { text: string; color?: "green" | "yellow" | "red" | "blue" } | null;
  lastRoundLoser: "P" | "AI" | null;
  playerLastPenaltyDir: number | null;
  positionResults: PositionResult[];
  pSelectedCardId: string | null;
  aiSelectedCardId: string | null;
  pUsedCardIds: string[];
  aiUsedCardIds: string[];
  currentRounds: RoundLog[];
  trapAnnounceFor: "P" | "AI" | null;
  pendingResolve: PendingResolve;
  lastReward: Reward;
  aiSpeech: string | null;
  playerLevel: number;
};

type InitArgs = { difficulty: Difficulty; decks?: { P: Card[]; AI: Card[] } | null };

function initState({ difficulty, decks }: InitArgs): GameState {
  const pLevelInfo = getPlayerLevel();
  return {
    pDeck: decks?.P ?? buildDeck("P"),
    aiDeck: decks?.AI ?? buildDeck("AI"),
    difficulty,
    posIdx: 0,
    roundIdx: 0,
    posScore: { p: 0, ai: 0 },
    goals: { p: 0, ai: 0 },
    pTraps: ["AMARELO", "IMPEDIMENTO", "PENALTI"],
    aiTraps: ["AMARELO", "IMPEDIMENTO", "PENALTI"],
    pTrapsUsed: 0,
    aiTrapsUsed: 0,
    pTrapPlayed: null,
    aiTrapPlayed: null,
    chooser: "P",
    phase: "POS_INTRO",
    chosenAttr: null,
    toast: null,
    lastRoundLoser: null,
    playerLastPenaltyDir: null,
    positionResults: [],
    pSelectedCardId: null,
    aiSelectedCardId: null,
    pUsedCardIds: [],
    aiUsedCardIds: [],
    currentRounds: [],
    trapAnnounceFor: null,
    pendingResolve: null,
    lastReward: { p: null, ai: null },
    aiSpeech: getAITaunt({ event: "MATCH_START", playerLevel: pLevelInfo.level }),
    playerLevel: pLevelInfo.level,
  };
}

function removeOne<T>(list: T[], item: T): T[] {
  const i = list.indexOf(item);
  if (i < 0) return list;
  return [...list.slice(0, i), ...list.slice(i + 1)];
}

export type Action =
  | { type: "START_POS" }
  | { type: "PAR_DONE"; winner: "P" | "AI" }
  | { type: "PLAY_TRAP_P"; trap: Trap }
  | { type: "PLAY_TRAP_AI"; trap: Trap }
  | { type: "TRAP_ANNOUNCED" }
  | { type: "SET_PHASE"; phase: Phase }
  | { type: "PICK_ATTR"; attr: AttrKey }
  | { type: "SET_PENDING"; pending: PendingResolve; phase: Phase }
  | { type: "CONSUME_PENDING" }
  | { type: "ADVANCE_ROUND" }
  | { type: "END_POS" }
  | { type: "NEXT_POS" }
  | { type: "START_SECOND_HALF" }
  | { type: "TOAST"; toast: GameState["toast"] }
  | { type: "SET_AI_SPEECH"; speech: string | null };

function gameReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "START_POS": {
      const pCard = state.pDeck.find((card) => card.position === POSITIONS[state.posIdx]);
      const aiCard = state.aiDeck.find((card) => card.position === POSITIONS[state.posIdx]);
      return {
        ...state,
        posScore: { p: 0, ai: 0 },
        roundIdx: 0,
        pTrapPlayed: null,
        aiTrapPlayed: null,
        chosenAttr: null,
        lastRoundLoser: null,
        pSelectedCardId: pCard?.id ?? null,
        aiSelectedCardId: aiCard?.id ?? null,
        pUsedCardIds: [],
        aiUsedCardIds: [],
        currentRounds: [],
        trapAnnounceFor: null,
        pendingResolve: null,
        lastReward: { p: null, ai: null },
        phase: state.posIdx === 0 ? "PAR_OU_IMPAR" : "PICK_ATTR",
      };
    }
    case "PAR_DONE":
      return { ...state, chooser: action.winner, phase: "PICK_ATTR" };
    case "PLAY_TRAP_P":
      if (state.pTrapsUsed >= 2 || state.pTrapPlayed || !state.pTraps.includes(action.trap)) return state;
      return {
        ...state,
        pTrapPlayed: action.trap,
        pTrapsUsed: state.pTrapsUsed + 1,
        pTraps: removeOne(state.pTraps, action.trap),
        trapAnnounceFor: "P",
        phase: "TRAP_ANNOUNCE",
      };
    case "PLAY_TRAP_AI":
      if (state.aiTrapsUsed >= 2 || state.aiTrapPlayed || !state.aiTraps.includes(action.trap)) return state;
      return {
        ...state,
        aiTrapPlayed: action.trap,
        aiTrapsUsed: state.aiTrapsUsed + 1,
        aiTraps: removeOne(state.aiTraps, action.trap),
        trapAnnounceFor: "AI",
        phase: "TRAP_ANNOUNCE",
      };
    case "TRAP_ANNOUNCED":
      return { ...state, trapAnnounceFor: null, phase: "ANNOUNCE_ATTR" };
    case "SET_PHASE":
      return { ...state, phase: action.phase };
    case "PICK_ATTR":
      return { ...state, chosenAttr: action.attr, phase: "ANNOUNCE_ATTR" };
    case "SET_PENDING":
      return { ...state, pendingResolve: action.pending, phase: action.phase };
    case "CONSUME_PENDING": {
      const p = state.pendingResolve;
      if (!p) return state;
      const posScore = { ...state.posScore };
      if (p.log.winner === "P") posScore.p += 1;
      else if (p.log.winner === "AI") posScore.ai += 1;
      const chooser: "P" | "AI" = state.chooser === "P" ? "AI" : "P";
      const lastRoundLoser: "P" | "AI" | null =
        p.log.winner === "P"
          ? "AI"
          : p.log.winner === "AI"
            ? "P"
            : state.lastRoundLoser;
      return {
        ...state,
        posScore,
        chooser,
        lastRoundLoser,
        playerLastPenaltyDir: p.playerDir ?? state.playerLastPenaltyDir,
        currentRounds: [...state.currentRounds, p.log],
        pendingResolve: null,
      };
    }
    case "ADVANCE_ROUND": {
      const pUsed = state.pSelectedCardId
        ? [...state.pUsedCardIds, state.pSelectedCardId]
        : state.pUsedCardIds;
      const aiUsed = state.aiSelectedCardId
        ? [...state.aiUsedCardIds, state.aiSelectedCardId]
        : state.aiUsedCardIds;
      return {
        ...state,
        pUsedCardIds: pUsed,
        aiUsedCardIds: aiUsed,
        phase: "POS_END",
      };
    }
    case "END_POS": {
      // A fixed-position confrontation must produce exactly one completed log
      // and exactly one point. Never silently advance a broken/duplicated round.
      const pointsAwarded = state.posScore.p + state.posScore.ai;
      const completedLog = state.currentRounds[0];
      const validWinner =
        completedLog?.winner === "P" ? state.posScore.p === 1 && state.posScore.ai === 0 :
        completedLog?.winner === "AI" ? state.posScore.ai === 1 && state.posScore.p === 0 :
        false;
      if (
        state.currentRounds.length !== 1 ||
        pointsAwarded !== 1 ||
        !validWinner ||
        state.positionResults.length !== state.posIdx
      ) {
        return {
          ...state,
          toast: {
            text: "ERRO NO CONFRONTO: PONTUAÇÃO INVÁLIDA",
            color: "red",
          },
        };
      }

      const goals = {
        p: state.goals.p + state.posScore.p,
        ai: state.goals.ai + state.posScore.ai,
      };
      const winner: "P" | "AI" = state.posScore.p === 1 ? "P" : "AI";
      const positionResults: PositionResult[] = [
        ...state.positionResults,
        {
          position: POSITIONS[state.posIdx],
          pScore: state.posScore.p,
          aiScore: state.posScore.ai,
          winner,
          rounds: state.currentRounds,
        },
      ];
      return { ...state, goals, positionResults };
    }
    case "NEXT_POS": {
      // END_POS must have committed this position before the match can move on.
      if (state.positionResults.length !== state.posIdx + 1) return state;
      const posIdx = state.posIdx + 1;
      if (posIdx >= DUEL_CONFRONTATION_COUNT) {
        const matchWinner = getMatchWinner(state.goals);
        if (
          state.positionResults.length !== DUEL_CONFRONTATION_COUNT ||
          matchWinner === null
        ) {
          return {
            ...state,
            toast: {
              text: "ERRO NO ENCERRAMENTO: REVISE O PLACAR",
              color: "red",
            },
          };
        }
        return { ...state, phase: "GAME_END" };
      }
      if (posIdx === 5) return { ...state, posIdx, phase: "HALF_TIME" };
      return {
        ...state,
        posIdx,
        roundIdx: 0,
        chosenAttr: null,
        posScore: { p: 0, ai: 0 },
        pTrapPlayed: null,
        aiTrapPlayed: null,
        pSelectedCardId: null,
        aiSelectedCardId: null,
        pUsedCardIds: [],
        aiUsedCardIds: [],
        currentRounds: [],
        trapAnnounceFor: null,
        pendingResolve: null,
        lastReward: { p: null, ai: null },
        phase: "POS_INTRO",
      };
    }
    case "START_SECOND_HALF":
      return { ...state, phase: "POS_INTRO" };
    case "TOAST":
      return { ...state, toast: action.toast };
    case "SET_AI_SPEECH":
      return { ...state, aiSpeech: action.speech };
    default:
      return state;
  }
}

export function handFor(deck: Card[], pos: Position): Card[] {
  return deck.filter((c) => c.position === pos);
}

export function trapGenericEffect(trap: Trap, by: "P" | "AI"): string {
  const who = by === "P" ? "VOCÊ" : "IA";
  if (trap === "AMARELO")
    return `CARTÃO AMARELO (${who}) — o adversário perde 15 pontos no atributo desta rodada.`;
  if (trap === "IMPEDIMENTO")
    return `IMPEDIMENTO (${who}) — a rodada de ataque será anulada.`;
  return `PÊNALTI (${who}) — a rodada vai para o minigame de chute vs defesa.`;
}

export function trapConcreteEffect(
  trap: Trap,
  by: "P" | "AI",
  attr: AttrKey | null,
  preP: number,
  preAI: number,
  postP: number,
  postAI: number,
  winner: "P" | "AI" | "DRAW" | "VOID",
  penalty?: { playerDir: number; aiDir: number; result: "GOL" | "DEFENDEU" },
): string {
  const who = by === "P" ? "VOCÊ" : "IA";
  const target = by === "P" ? "IA" : "VOCÊ";
  if (trap === "AMARELO" && attr) {
    const preTarget = by === "P" ? preAI : preP;
    const postTarget = by === "P" ? postAI : postP;
    return `CARTÃO AMARELO (${who}) — ${target} perdeu 15 em ${ATTR_LABELS[attr]} (${preTarget} → ${postTarget}).`;
  }
  if (trap === "IMPEDIMENTO") {
    return `IMPEDIMENTO (${who}) — ataque adversário anulado; ponto para ${who}.`;
  }
  if (trap === "PENALTI" && penalty) {
    return `PÊNALTI (${who}) — Você ${penalty.playerDir}, IA ${penalty.aiDir} → ${penalty.result}.`;
  }
  return `${TRAP_LABELS[trap]} (${who}).`;
}

type UseGameEngineProps = {
  difficulty: Difficulty;
  decks: { P: Card[]; AI: Card[] } | null;
  onEnd: (result: LastResult) => void;
};

export function useGameEngine({ difficulty, decks, onEnd }: UseGameEngineProps) {
  const [state, dispatch] = useReducer(gameReducer, { difficulty, decks }, initState);
  const pos = POSITIONS[state.posIdx];
  const pHand = useMemo(() => handFor(state.pDeck, pos), [state.pDeck, pos]);
  const aiHand = useMemo(() => handFor(state.aiDeck, pos), [state.aiDeck, pos]);

  const pCard = pHand.find((c) => c.id === state.pSelectedCardId) ?? pHand[0];
  const aiCard = aiHand.find((c) => c.id === state.aiSelectedCardId) ?? aiHand[0];

  const endedRef = useRef(false);
  const aiReactRef = useRef<string | null>(null);
  const revealComputedRef = useRef<string | null>(null);

  // Carregar memória tática do Supabase no mount
  useEffect(() => {
    void loadTacticalMemory();
  }, []);

  // Toast auto-clear
  useEffect(() => {
    if (!state.toast) return;
    const t = setTimeout(() => dispatch({ type: "TOAST", toast: null }), 1200);
    return () => clearTimeout(t);
  }, [state.toast]);

  // POS_INTRO -> start position immediately
  useEffect(() => {
    if (state.phase === "POS_INTRO") {
      dispatch({ type: "START_POS" });
    }
  }, [state.phase]);

  // AI auto-pick attribute (adaptativo por nível do jogador e memória tática)
  useEffect(() => {
    if (state.phase === "PICK_ATTR" && state.chooser === "AI" && aiCard) {
      const t = setTimeout(() => {
        // A IA decide usando somente a própria carta e a posição. A escolha do jogador
        // não é passada ao algoritmo, preservando a decisão simultânea/às cegas.
        const attr = pickAttrAIAdaptive(aiCard, null, pos, state.playerLevel, state.difficulty);
        dispatch({ type: "PICK_ATTR", attr });
      }, 700);
      return () => clearTimeout(t);
    }
  }, [state.phase, state.chooser, aiCard, state.difficulty, state.playerLevel, pos, pHand, state.pUsedCardIds]);

  // AI reactive trap (adaptativo por nível do jogador)
  useEffect(() => {
    if (state.phase !== "ANNOUNCE_ATTR") return;
    if (state.aiTrapPlayed) return;
    if (!state.chosenAttr || !pCard || !aiCard) return;
    if (state.aiTraps.length === 0 || state.aiTrapsUsed >= 2) return;
    const key = `${state.posIdx}-${state.roundIdx}-${state.chosenAttr}-${state.pTrapPlayed ?? "none"}`;
    if (aiReactRef.current === key) return;
    aiReactRef.current = key;
    const decision = aiReactTrapAdaptive(
      state.aiTraps,
      pos,
      state.chosenAttr,
      pCard,
      aiCard,
      state.goals,
      state.playerLevel,
      state.difficulty,
    );
    if (decision && canPlayTrap(decision, pos)) {
      const t = setTimeout(() => {
        dispatch({
          type: "TOAST",
          toast: { text: "IA BAIXOU UMA TRAP!", color: "blue" },
        });
        dispatch({
          type: "SET_AI_SPEECH",
          speech: getAITaunt({ event: "AI_TRAP", playerLevel: state.playerLevel }),
        });
        dispatch({ type: "PLAY_TRAP_AI", trap: decision });
      }, 500);
      return () => clearTimeout(t);
    }
  }, [
    state.phase,
    state.chosenAttr,
    state.pTrapPlayed,
    state.aiTrapPlayed,
    state.aiTraps,
    state.posScore,
    state.roundIdx,
    state.playerLevel,
    state.difficulty,
    state.posIdx,
    pos,
    pCard,
    aiCard,
  ]);

  // REVEAL entry
  useEffect(() => {
    if (state.phase !== "REVEAL" || !state.chosenAttr || !pCard || !aiCard) return;
    const key = `${state.posIdx}-${state.roundIdx}-${state.chosenAttr}`;
    if (revealComputedRef.current === key) return;
    revealComputedRef.current = key;

    const activeTraps = [
      ...(state.pTrapPlayed ? [{ trap: state.pTrapPlayed, bySide: "P" as const }] : []),
      ...(state.aiTrapPlayed ? [{ trap: state.aiTrapPlayed, bySide: "AI" as const }] : []),
    ];
    const res = resolveDuel(pCard, aiCard, state.chosenAttr, activeTraps);

    // Empate de atributo: o ponto é decidido no minigame de pênaltis.
    // O lado que escolheu o atributo assume a cobrança; o outro defende.
    if (res.winner === "DRAW") {
      dispatch({ type: "TOAST", toast: { text: "EMPATE NO ATRIBUTO! PÊNALTI!", color: "blue" } });
      sound.playWhistle();
      dispatch({ type: "SET_PHASE", phase: "PENALTY" });
      return;
    }

    let toastText = "";
    let color: "green" | "yellow" | "red" | "blue" = "green";
    if (activeTraps.some((item) => item.trap === "AMARELO")) {
      toastText = "CARTÃO AMARELO!";
      color = "yellow";
      sound.playYellowCard();
    } else if (res.winner === "VOID") {
      toastText = "IMPEDIMENTO!";
      color = "red";
      sound.playWhistle();
    } else if (res.winner === "P") {
      toastText = "PONTO SEU!";
      color = "green";
      sound.playPointWon();
    } else if (res.winner === "AI") {
      toastText = "PONTO DA IA!";
      color = "red";
      sound.playPointLost();
    } else {
      toastText = "EMPATE!";
      color = "blue";
    }
    dispatch({ type: "TOAST", toast: { text: toastText, color } });

    const prePVal = pCard.attrs[state.chosenAttr] ?? 0;
    const preAIVal = aiCard.attrs[state.chosenAttr] ?? 0;
    const trapEffect = activeTraps.length
      ? activeTraps.map((item) =>
          trapConcreteEffect(
            item.trap,
            item.bySide,
            res.winner === "VOID" ? null : state.chosenAttr,
            prePVal,
            preAIVal,
            res.pVal,
            res.aiVal,
            res.winner,
          ),
        ).join(" ")
      : undefined;

    const log: RoundLog = {
      pCardName: pCard.name,
      aiCardName: aiCard.name,
      chooser: state.chooser,
      attr: res.winner === "VOID" ? null : state.chosenAttr,
      pValue: res.pVal,
      aiValue: res.aiVal,
      trap: activeTraps[0] ? { by: activeTraps[0].bySide, type: activeTraps[0].trap } : null,
      traps: activeTraps.map((item) => ({ by: item.bySide, type: item.trap })),
      trapEffect,
      winner: res.winner,
    };
    dispatch({ type: "SET_PENDING", pending: { log }, phase: "REVEAL" });

    // Fala contextual da IA com o nome da carta jogada (paródia cadastrada)
    const tauntEvent =
      res.winner === "AI"
        ? "AI_WON_ROUND"
        : res.winner === "P"
          ? "PLAYER_WON_ROUND"
          : "ROUND_DRAW";
    dispatch({
      type: "SET_AI_SPEECH",
      speech: getAITaunt({
        event: tauntEvent,
        cardName: pCard.name,
        playerLevel: state.playerLevel,
      }),
    });

    // Registra aprendizado coletivo no Supabase em segundo plano
    if (state.chosenAttr) {
      const statsBatch: { statKey: string; attribute: string }[] = [
        { statKey: `pos_attr:${pos}`, attribute: state.chosenAttr },
      ];
      if (state.roundIdx === 0) {
        statsBatch.push({
          statKey: "round0_tier_choice",
          attribute: `tier_${pCard.tier ?? 0}`,
        });
      }
      void recordTacticalStatBatch(statsBatch);
    }
  }, [
    state.phase,
    state.chosenAttr,
    state.pTrapPlayed,
    state.aiTrapPlayed,
    state.chooser,
    state.posIdx,
    state.roundIdx,
    state.playerLevel,
    pos,
    pCard,
    aiCard,
  ]);

  // Game End callback
  useEffect(() => {
    if (state.phase === "GAME_END" && !endedRef.current) {
      endedRef.current = true;
      const won = state.goals.p > state.goals.ai;
      const draw = state.goals.p === state.goals.ai;
      if (won) {
        sound.playVictory();
      }
      // Concede XP e atualiza o nível do jogador
      recordMatchResult(won, draw);

      onEnd({
        goals: state.goals,
        difficulty: state.difficulty,
        positions: state.positionResults,
        at: Date.now(),
      });
    }
  }, [state.phase, state.goals, state.difficulty, state.positionResults, onEnd]);

  const selectCard = useCallback((_card: Card) => {
    // A escalação titular é fixa durante a partida. Mantido por compatibilidade
    // com o componente PlayerHand legado, que agora não oferece seleção.
  }, []);

  const handlePenalty = useCallback(
    (playerDir: number, aiDir: number, result: "GOL" | "DEFENDEU") => {
      const bothSidesForcedPenalty =
        state.pTrapPlayed === "PENALTI" && state.aiTrapPlayed === "PENALTI";
      const penaltyTrapSide = bothSidesForcedPenalty
        ? null
        : state.pTrapPlayed === "PENALTI"
          ? "P"
          : state.aiTrapPlayed === "PENALTI"
            ? "AI"
            : null;
      const playerBated = penaltyTrapSide
        ? penaltyTrapSide === "P"
        : state.chooser === "P";
      const winner: "P" | "AI" = playerBated
        ? result === "GOL"
          ? "P"
          : "AI"
        : result === "DEFENDEU"
          ? "P"
          : "AI";

      sound.playPenaltyKick();
      if (result === "GOL") {
        setTimeout(() => sound.playGoal(), 200);
      } else {
        setTimeout(() => sound.playPenaltySave(), 200);
      }

      dispatch({
        type: "TOAST",
        toast: {
          text: result === "GOL" ? "GOOOL!" : "DEFENDEU!",
          color: result === "GOL" ? "green" : "yellow",
        },
      });
      dispatch({
        type: "SET_AI_SPEECH",
        speech: getAITaunt({
          event: "PENALTY_START",
          playerLevel: state.playerLevel,
        }),
      });
      const activePenaltyTrap = state.pTrapPlayed === "PENALTI"
        ? { type: "PENALTI" as const, by: "P" as const }
        : state.aiTrapPlayed === "PENALTI"
          ? { type: "PENALTI" as const, by: "AI" as const }
          : null;
      const trapEffect = activePenaltyTrap
        ? trapConcreteEffect(
            activePenaltyTrap.type,
            activePenaltyTrap.by,
            state.chosenAttr,
            0,
            0,
            0,
            0,
            winner,
            { playerDir, aiDir, result },
          )
        : `DESEMPATE POR PÊNALTIS — ${playerBated ? "VOCÊ" : "IA"} cobrou; ${result === "GOL" ? "gol" : "defesa"}.`;
      const log: RoundLog = {
        pCardName: pCard?.name ?? "",
        aiCardName: aiCard?.name ?? "",
        chooser: state.chooser,
        attr: state.chosenAttr,
        pValue: 0,
        aiValue: 0,
        trap: activePenaltyTrap
          ? { by: activePenaltyTrap.by, type: "PENALTI" }
          : null,
        traps: [
          ...(state.pTrapPlayed ? [{ by: "P" as const, type: state.pTrapPlayed }] : []),
          ...(state.aiTrapPlayed ? [{ by: "AI" as const, type: state.aiTrapPlayed }] : []),
        ],
        trapEffect,
        winner,
        penalty: { playerDir, aiDir, result },
      };
      dispatch({
        type: "SET_PENDING",
        pending: { log, playerDir },
        phase: "PENALTY_RESULT",
      });
    },
    [state.pTrapPlayed, state.aiTrapPlayed, state.chosenAttr, state.chooser, pCard?.name, aiCard?.name],
  );

  const advancePhase = useCallback(() => {
    if (state.phase === "TRAP_ANNOUNCE") {
      dispatch({ type: "TRAP_ANNOUNCED" });
      return;
    }
    if (state.phase === "ANNOUNCE_ATTR") {
      if (state.pTrapPlayed === "PENALTI" || state.aiTrapPlayed === "PENALTI") {
        sound.playWhistle();
        dispatch({ type: "SET_PHASE", phase: "PENALTY" });
      } else {
        dispatch({ type: "SET_PHASE", phase: "REVEAL" });
      }
      return;
    }
    if (state.phase === "REVEAL" || state.phase === "PENALTY_RESULT") {
      dispatch({ type: "CONSUME_PENDING" });
      dispatch({ type: "ADVANCE_ROUND" });
      return;
    }
    if (state.phase === "POS_END") {
      if (state.posScore.p > state.posScore.ai) sound.playGoal();
      dispatch({ type: "END_POS" });
      dispatch({ type: "NEXT_POS" });
      return;
    }
    if (state.phase === "HALF_TIME") {
      dispatch({ type: "START_SECOND_HALF" });
      return;
    }
  }, [state.phase, state.pTrapPlayed, state.aiTrapPlayed, state.posScore]);

  return {
    state,
    dispatch,
    pos,
    pHand,
    aiHand,
    pCard,
    aiCard,
    selectCard,
    handlePenalty,
    advancePhase,
  };
}
