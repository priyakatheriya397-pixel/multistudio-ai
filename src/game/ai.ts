import { ActionState } from './types';

export interface FighterInput {
  fwd: number;   // -1 back, +1 forward toward opponent
  side: number;  // -1 sidestep left, +1 sidestep right
  block: boolean;
  justLight: boolean;
  justHeavy: boolean;
  justSpecial: boolean;
  justJump: boolean;
  justDash: boolean;
  justBlock: boolean;
}

export interface AiContext {
  distance: number;
  selfHpRatio: number;
  enemyHpRatio: number;
  selfEnergy: number;
  selfAction: ActionState;
  enemyAction: ActionState;
  enemyAttackProgress: number; // 0..1 when enemy is attacking
  boutNumber: number;          // 1..3 difficulty ramp
  dt: number;
}

export class FighterAI {
  private decisionTimer = 0.15;
  private moveFwd = 0;
  private moveSide = 0;
  private guardTimer = 0;
  private strafeDir = 1;
  private comboQueue = 0;

  public reset() {
    this.decisionTimer = 0.18;
    this.moveFwd = 0;
    this.moveSide = 0;
    this.guardTimer = 0;
    this.comboQueue = 0;
  }

  public update(ctx: AiContext): FighterInput {
    const out: FighterInput = {
      fwd: 0,
      side: 0,
      block: false,
      justLight: false,
      justHeavy: false,
      justSpecial: false,
      justJump: false,
      justDash: false,
      justBlock: false,
    };

    const diff = ctx.boutNumber; // 1 = fair, 2 = firm, 3 = fierce
    const reactChance = diff === 1 ? 0.24 : diff === 2 ? 0.42 : 0.62;
    const aggro = diff === 1 ? 0.46 : diff === 2 ? 0.62 : 0.78;

    // Active combo follow-through
    if (this.comboQueue > 0 && (ctx.selfAction === 'light_1' || ctx.selfAction === 'light_2')) {
      this.comboQueue--;
      out.justLight = true;
      return out;
    }

    if (this.guardTimer > 0) {
      this.guardTimer -= ctx.dt;
      out.block = true;
      out.fwd = -0.2;
      return out;
    }

    // Immediate defensive reaction if opponent swings in close range
    const enemySwinging =
      ctx.enemyAction === 'light_1' ||
      ctx.enemyAction === 'light_2' ||
      ctx.enemyAction === 'light_3' ||
      ctx.enemyAction === 'heavy' ||
      ctx.enemyAction === 'special';

    if (enemySwinging && ctx.distance < 3.4 && ctx.enemyAttackProgress < 0.45 && this.decisionTimer <= 0.12) {
      if (Math.random() < reactChance * 0.45) {
        out.justBlock = true;
        out.block = true;
        this.guardTimer = ctx.enemyAction === 'heavy' || ctx.enemyAction === 'special' ? 0.46 : 0.30;
        this.decisionTimer = 0.28;
        return out;
      }
      if (ctx.enemyAction === 'heavy' && Math.random() < reactChance * 0.32) {
        out.side = this.strafeDir;
        out.justDash = true;
        this.decisionTimer = 0.25;
        return out;
      }
    }

    this.decisionTimer -= ctx.dt;
    if (this.decisionTimer <= 0) {
      this.decisionTimer = Math.max(0.11, (0.34 - diff * 0.06) + Math.random() * 0.16);
      const r = Math.random();

      if (ctx.distance > 4.2) {
        // Close distance briskly
        this.moveFwd = 1;
        this.moveSide = r < 0.3 ? this.strafeDir : 0;
        if (r < 0.28 + diff * 0.08) {
          out.justDash = true;
        }
        if (ctx.selfEnergy >= 50 && ctx.distance < 5.0 && Math.random() < 0.2 + diff * 0.1) {
          out.justSpecial = true;
        }
      } else if (ctx.distance > 2.65) {
        // Mid-range footwork & pokes
        if (r < aggro) {
          this.moveFwd = 1;
          this.moveSide = 0;
          if (Math.random() < 0.34) out.justHeavy = true;
          else if (Math.random() < 0.42 && ctx.selfEnergy >= 50) out.justSpecial = true;
        } else if (r < aggro + 0.22) {
          this.strafeDir = Math.random() < 0.5 ? -1 : 1;
          this.moveFwd = 0.3;
          this.moveSide = this.strafeDir;
        } else {
          this.moveFwd = -0.6;
          this.moveSide = this.strafeDir * 0.5;
        }
      } else {
        // Close quarters exchange!
        if (r < aggro) {
          this.moveFwd = 0.4;
          this.moveSide = 0;
          const atkRoll = Math.random();
          if (ctx.enemyAction === 'stagger' || (ctx.selfEnergy >= 50 && atkRoll < 0.26)) {
            out.justSpecial = true;
          } else if (atkRoll < 0.46) {
            out.justLight = true;
            this.comboQueue = diff >= 2 ? 2 : 1;
          } else if (atkRoll < 0.80) {
            out.justLight = true;
            this.comboQueue = 1;
          } else {
            out.justHeavy = true;
          }
        } else if (r < aggro + 0.2) {
          out.block = true;
          out.justBlock = true;
          this.guardTimer = 0.26 + Math.random() * 0.2;
        } else {
          this.moveFwd = -1;
          this.strafeDir = Math.random() < 0.5 ? -1 : 1;
          this.moveSide = this.strafeDir * 0.7;
          if (Math.random() < 0.28) out.justDash = true;
        }
      }
    }

    out.fwd = this.moveFwd;
    out.side = this.moveSide;
    return out;
  }
}
