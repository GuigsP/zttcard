export type Position =
  | "GOL" | "LD" | "ZAD" | "ZAE" | "LE"
  | "VOL" | "M8" | "M10" | "PD" | "PE" | "ATA";

export const POSITIONS: Position[] = [
  "GOL","LD","ZAD","ZAE","LE","VOL","M8","M10","PD","PE","ATA",
];

export const POSITION_LABELS: Record<Position, string> = {
  GOL: "GOLEIRO",
  LD: "LATERAL DIREITO",
  ZAD: "ZAGUEIRO DIREITO",
  ZAE: "ZAGUEIRO ESQUERDO",
  LE: "LATERAL ESQUERDO",
  VOL: "VOLANTE",
  M8: "MEIA 8",
  M10: "MEIA 10",
  PD: "PONTA DIREITA",
  PE: "PONTA ESQUERDA",
  ATA: "ATACANTE",
};

// Short position codes for constrained spaces (small card header).
export const POSITION_SHORT: Record<Position, string> = {
  GOL: "GOL",
  LD: "LD",
  ZAD: "ZAD",
  ZAE: "ZAE",
  LE: "LE",
  VOL: "VOL",
  M8: "MEI 8",
  M10: "MEI 10",
  PD: "PD",
  PE: "PE",
  ATA: "ATA",
};

export type AttrKey =
  | "passe" | "defesa" | "fisico"
  | "posicionamento" | "reflexo"
  | "conducao"
  | "criacao" | "finalizacao" | "velocidade" | "drible";

export const ATTR_LABELS: Record<AttrKey, string> = {
  defesa: "DEFESA",
  posicionamento: "POSICIONAMENTO",
  reflexo: "REFLEXO",
  conducao: "CONDUÇÃO",
  passe: "PASSE",
  fisico: "FÍSICO",
  criacao: "CRIAÇÃO",
  finalizacao: "FINALIZAÇÃO",
  velocidade: "VELOCIDADE",
  drible: "DRIBLE",
};

// Canonical attribute options approved for the 11-position duel format.
// Keep this mapping as the single source of truth for cards, buttons and AI.
export const POSITION_ATTRIBUTES: Record<Position, readonly AttrKey[]> = {
  GOL: ["reflexo", "posicionamento", "fisico"],
  LD: ["defesa", "passe", "velocidade"],
  ZAD: ["defesa", "fisico", "posicionamento"],
  ZAE: ["defesa", "fisico", "posicionamento"],
  LE: ["defesa", "passe", "velocidade"],
  VOL: ["defesa", "passe", "fisico"],
  M8: ["passe", "criacao", "conducao"],
  M10: ["criacao", "drible", "passe"],
  PD: ["velocidade", "drible", "finalizacao"],
  PE: ["velocidade", "drible", "finalizacao"],
  ATA: ["finalizacao", "conducao", "fisico"],
};

export type Card = {
  id: string;
  name: string;
  position: Position;
  ovr: number;
  attrs: Partial<Record<AttrKey, number>>;
  quote: string;
  cardNumber?: number;
  packSlug?: string;
  imageUrl?: string | null;
  clubBadgeUrl?: string | null;
  tier?: number;
};

export type Trap = "AMARELO" | "IMPEDIMENTO" | "PENALTI";

export const TRAP_LABELS: Record<Trap, string> = {
  AMARELO: "CARTÃO AMARELO",
  IMPEDIMENTO: "IMPEDIMENTO",
  PENALTI: "PÊNALTI",
};

export type Side = "P" | "AI";

export type Difficulty = "EASY" | "NORMAL" | "HARD";

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  EASY: "FÁCIL",
  NORMAL: "NORMAL",
  HARD: "DIFÍCIL",
};

export type RoundLog = {
  pCardName: string;
  aiCardName: string;
  chooser: "P" | "AI";
  attr: AttrKey | null;
  pValue: number;
  aiValue: number;
  trap: { by: "P" | "AI"; type: Trap } | null;
  traps?: { by: "P" | "AI"; type: Trap }[];
  trapEffect?: string;
  winner: "P" | "AI" | "DRAW" | "VOID";
  penalty?: { playerDir: number; aiDir: number; result: "GOL" | "DEFENDEU" };
};

export type PositionResult = {
  position: Position;
  pScore: number;
  aiScore: number;
  winner: "P" | "AI" | "DRAW";
  rounds: RoundLog[];
};

export type LastResult = {
  goals: { p: number; ai: number };
  difficulty: Difficulty;
  positions: PositionResult[];
  at: number;
};

// Returns a fresh array so callers cannot mutate the canonical mapping.
export function attrsForPosition(pos: Position): AttrKey[] {
  return [...POSITION_ATTRIBUTES[pos]];
}
