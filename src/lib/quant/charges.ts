export type TradeSegment = 'equity_delivery' | 'equity_intraday' | 'futures' | 'options';
export type OrderSide = 'BUY' | 'SELL';

export interface ChargeConfig {
  deliveryBrokerageFlat: number;      // ₹0 for most Indian discount brokers
  intradayBrokeragePct: number;       // 0.0003 (0.03%) capped at ₹20
  intradayBrokerageCap: number;       // ₹20
  fnoBrokerageFlat: number;           // ₹20 per executed order
  gstRate: number;                    // 0.18 (18%)
  sebiTurnoverRate: number;           // ₹10 per crore = 0.000001
  slippageBps: number;                // default 3 bps (0.03%)
}

export const DEFAULT_INDIAN_CHARGES: ChargeConfig = {
  deliveryBrokerageFlat: 0,
  intradayBrokeragePct: 0.0003,
  intradayBrokerageCap: 20,
  fnoBrokerageFlat: 20,
  gstRate: 0.18,
  sebiTurnoverRate: 0.000001,
  slippageBps: 3,
};

export interface OrderChargeBreakdown {
  turnover: number;
  executionPrice: number;
  slippageCost: number;
  brokerage: number;
  stt: number;
  exchangeTxnCharge: number;
  sebiCharge: number;
  stampDuty: number;
  gst: number;
  totalCharges: number;
  netCashImpact: number; // total amount debited on BUY or credited on SELL
}

/**
 * Computes realistic Indian NSE statutory + brokerage charges for simulated orders.
 * Follows current Indian Securities Transaction Tax (STT), NSE transaction fees,
 * SEBI turnover charges, Indian Stamp Act duty, and 18% GST rules.
 */
export function calculateIndianOrderCharges(
  segment: TradeSegment,
  side: OrderSide,
  price: number,
  quantity: number,
  config: ChargeConfig = DEFAULT_INDIAN_CHARGES
): OrderChargeBreakdown {
  const slipFactor = config.slippageBps / 10000;
  const executionPrice = Number(
    (side === 'BUY' ? price * (1 + slipFactor) : price * (1 - slipFactor)).toFixed(2)
  );
  const rawTurnover = price * quantity;
  const turnover = Number((executionPrice * quantity).toFixed(2));
  const slippageCost = Number(Math.abs(turnover - rawTurnover).toFixed(2));

  let brokerage = 0;
  let stt = 0;
  let exchangeTxnCharge = 0;
  let stampDuty = 0;

  if (segment === 'equity_delivery') {
    brokerage = config.deliveryBrokerageFlat;
    stt = turnover * 0.001; // 0.1% on both buy & sell delivery
    exchangeTxnCharge = turnover * 0.0000297; // NSE 0.00297%
    stampDuty = side === 'BUY' ? turnover * 0.00015 : 0; // 0.015% on buy side
  } else if (segment === 'equity_intraday') {
    brokerage = Math.min(config.intradayBrokerageCap, turnover * config.intradayBrokeragePct);
    stt = side === 'SELL' ? turnover * 0.00025 : 0; // 0.025% on sell side
    exchangeTxnCharge = turnover * 0.0000297;
    stampDuty = side === 'BUY' ? turnover * 0.00003 : 0; // 0.003% on buy side
  } else if (segment === 'futures') {
    brokerage = config.fnoBrokerageFlat;
    stt = side === 'SELL' ? turnover * 0.0002 : 0; // 0.02% on sell side
    exchangeTxnCharge = turnover * 0.0000173; // NSE 0.00173%
    stampDuty = side === 'BUY' ? turnover * 0.00002 : 0; // 0.002% on buy side
  } else {
    // options (charged on premium turnover)
    brokerage = config.fnoBrokerageFlat;
    stt = side === 'SELL' ? turnover * 0.001 : 0; // 0.1% on sell premium
    exchangeTxnCharge = turnover * 0.0003503; // NSE 0.03503% on premium
    stampDuty = side === 'BUY' ? turnover * 0.00003 : 0; // 0.003% on buy side
  }

  const sebiCharge = turnover * config.sebiTurnoverRate;
  const gst = (brokerage + exchangeTxnCharge + sebiCharge) * config.gstRate;

  const r = (v: number) => Number(v.toFixed(2));
  const totalCharges = r(brokerage + stt + exchangeTxnCharge + sebiCharge + stampDuty + gst);

  return {
    turnover,
    executionPrice,
    slippageCost,
    brokerage: r(brokerage),
    stt: r(stt),
    exchangeTxnCharge: r(exchangeTxnCharge),
    sebiCharge: r(sebiCharge),
    stampDuty: r(stampDuty),
    gst: r(gst),
    totalCharges,
    netCashImpact: side === 'BUY' ? r(turnover + totalCharges) : r(turnover - totalCharges),
  };
}
