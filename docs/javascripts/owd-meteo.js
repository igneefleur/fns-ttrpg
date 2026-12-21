/*! U+13080 Weather / Wadjet — 5a7bead4a10f4d624f5ee59c4df7adc767c9d20b
MIT License

Copyright (c) 2026 Alas, Poor Ophelia

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/* Produit par scripts/build_meteo.js ; sources : src/meteo/. */
(function(root){"use strict";
const modules={
"vendor/wadjet/core/classify":function(module,exports,__require){
/**
 * Classification (integration API, DESIGN.md §D as revised by R6 and R8):
 * WeatherReport → standard meteorological scales.
 *
 * Pure, deterministic, and unopinionated: every class here is a published
 * scale, cited next to its table. Nothing in this file decides a game
 * consequence, and nothing reads `report.descriptors` (those words are
 * user-editable; classification keys on numbers only).
 */
const { compassPoint: compassPointImpl } = __require("vendor/wadjet/core/report");
// ---------------------------------------------------------------------------
// Beaufort — the WMO Beaufort scale of wind force, km/h equivalents at 10 m
// (as tabulated in the WMO Manual on Marine Meteorological Services,
// WMO-No. 558, and the Guide to Instruments and Methods of Observation,
// WMO-No. 8). Each row is the LOWER bound (inclusive) of the force:
//   0 Calm            < 1        7 Near gale       50–61
//   1 Light air       1–5        8 Gale            62–74
//   2 Light breeze    6–11       9 Strong gale     75–88
//   3 Gentle breeze   12–19     10 Storm           89–102
//   4 Moderate breeze 20–28     11 Violent storm   103–117
//   5 Fresh breeze    29–38     12 Hurricane force ≥ 118
//   6 Strong breeze   39–49
// The published km/h bands are integer ranges; half-open intervals on the
// lower bounds place every real value (5.5 km/h → force 1).
// ---------------------------------------------------------------------------
const BEAUFORT_KPH                    = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
const BEAUFORT_LABELS                    = [
  "Calm",
  "Light air",
  "Light breeze",
  "Gentle breeze",
  "Moderate breeze",
  "Fresh breeze",
  "Strong breeze",
  "Near gale",
  "Gale",
  "Strong gale",
  "Storm",
  "Violent storm",
  "Hurricane force",
];

function beaufort(speedKph        )         {
  if (!(speedKph > 0)) return 0; // NaN, negative and zero are calm
  let force = 0;
  for (const from of BEAUFORT_KPH) if (speedKph >= from) force++;
  return force;
}

/** 16-point compass name for a direction in degrees (0 = N, clockwise). A non-finite direction reads as "N". */
function compassPoint(directionDeg        )         {
  return compassPointImpl(Number.isFinite(directionDeg) ? directionDeg : 0);
}

// ---------------------------------------------------------------------------
// Precipitation — India Meteorological Department, 24-hour rainfall
// categories (IMD "Terminologies and glossary", rainfall intensity for a
// station, mm/day), applied to the report's water-equivalent daily total
// regardless of type:
//   very light  0.1–2.4      heavy           64.5–115.5
//   light       2.5–15.5     very heavy      115.6–204.4
//   moderate    15.6–64.4    extremely heavy ≥ 204.5
// "none" is a day whose precipitation type is none. Lower bounds are
// inclusive (half-open intervals), so every amount lands in one class; a wet
// day with an amount below 0.1 mm, or a NaN amount, reads as very light.
// ---------------------------------------------------------------------------
const PRECIPITATION_MM                                                           = [
  { from: -Infinity, cls: "very-light" },
  { from: 2.5, cls: "light" },
  { from: 15.6, cls: "moderate" },
  { from: 64.5, cls: "heavy" },
  { from: 115.6, cls: "very-heavy" },
  { from: 204.5, cls: "extremely-heavy" },
];

function precipitationClass(report                                      )                     {
  if (report.precipitation.type === "none") return "none";
  let cls                     = "very-light";
  for (const row of PRECIPITATION_MM) if (report.precipitation.amountMm >= row.from) cls = row.cls;
  return cls;
}

// ---------------------------------------------------------------------------
// Visibility — Met Office general-public visibility scale (Met Office
// "Visibility" glossary / shipping forecast guide):
//   very poor < 1 km     good       10–20 km
//   poor      1–4 km     very good  20–40 km
//   moderate  4–10 km    excellent  ≥ 40 km
// Lower bounds inclusive. The stock generator caps visibility at 40 km, so
// "excellent" occurs only at exactly 40 km or through an override. Fog is a
// condition (report.conditions), not a visibility class. NaN reads as
// "moderate", the middle of the scale (±Infinity land at its two ends).
// ---------------------------------------------------------------------------
const VISIBILITY_KM                                                        = [
  { from: -Infinity, cls: "very-poor" },
  { from: 1, cls: "poor" },
  { from: 4, cls: "moderate" },
  { from: 10, cls: "good" },
  { from: 20, cls: "very-good" },
  { from: 40, cls: "excellent" },
];

/** The class for a NaN visibility: the middle of the scale, neither a hazard nor a clear day. */
const VISIBILITY_NAN_CLASS                  = "moderate";

function visibilityClass(km        )                  {
  if (Number.isNaN(km)) return VISIBILITY_NAN_CLASS;
  let cls                  = "very-poor";
  for (const row of VISIBILITY_KM) if (km >= row.from) cls = row.cls;
  return cls;
}

// ---------------------------------------------------------------------------
// Oktas — WMO Manual on Codes (WMO-No. 306), Code table 2700: 0 only for a
// sky completely free of cloud, 8 only for a completely overcast sky; any
// trace of cloud is at least 1 okta and any break is at most 7.
// ---------------------------------------------------------------------------
function oktas(cloudCover        )         {
  if (!(cloudCover > 0)) return 0;
  if (cloudCover >= 1) return 8;
  return Math.min(7, Math.max(1, Math.round(cloudCover * 8)));
}

// ---------------------------------------------------------------------------
// Apparent temperature
// ---------------------------------------------------------------------------
const cToF = (c        ) => (c * 9) / 5 + 32;
const fToC = (f        ) => ((f - 32) * 5) / 9;
const r1 = (x        ) => {
  const v = Math.round(x * 10) / 10;
  return v === 0 ? 0 : v; // no −0
};

/**
 * Wind chill, °C. The joint NWS / Environment Canada index (JAG/TI 2001),
 * metric form: 13.12 + 0.6215 T − 11.37 V^0.16 + 0.3965 T V^0.16, with V the
 * 10 m wind in km/h. Defined for T ≤ 10 °C and V > 4.8 km/h; outside that
 * range this returns T unchanged.
 */
function windChill(tempC        , windKph        )         {
  if (!(tempC <= 10) || !(windKph > 4.8)) return tempC;
  const v16 = Math.pow(windKph, 0.16);
  return 13.12 + 0.6215 * tempC - 11.37 * v16 + 0.3965 * tempC * v16;
}

/**
 * Heat index, °F, the full NWS algorithm (NWS Weather Prediction Center,
 * "The Heat Index Equation", Rothfusz 1990 SR 90-23):
 *   1. Steadman's simple form HI = 0.5 (T + 61 + (T − 68) × 1.2 + RH × 0.094),
 *      averaged with T.
 *   2. If that average is ≥ 80 °F, the Rothfusz regression instead, with
 *      the low-humidity adjustment (RH < 13 % and 80 ≤ T ≤ 112 °F: subtract
 *      ((13 − RH) / 4) × √((17 − |T − 95|) / 17)) and the high-humidity
 *      adjustment (RH > 85 % and 80 ≤ T ≤ 87 °F: add ((RH − 85) / 10) × ((87 − T) / 5)).
 * T in °F, RH in percent (0..100).
 */
function heatIndexF(tempF        , rhPct        )         {
  const T = tempF;
  const RH = rhPct;
  const simple = 0.5 * (T + 61 + (T - 68) * 1.2 + RH * 0.094);
  if ((simple + T) / 2 < 80) return (simple + T) / 2;
  let hi =
    -42.379 +
    2.04901523 * T +
    10.14333127 * RH -
    0.22475541 * T * RH -
    0.00683783 * T * T -
    0.05481717 * RH * RH +
    0.00122874 * T * T * RH +
    0.00085282 * T * RH * RH -
    0.00000199 * T * T * RH * RH;
  if (RH < 13 && T >= 80 && T <= 112) hi -= ((13 - RH) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
  else if (RH > 85 && T >= 80 && T <= 87) hi += ((RH - 85) / 10) * ((87 - T) / 5);
  return hi;
}

/** Heat index applies from 80 °F (≈ 26.7 °C) up, where the NWS table starts. */
const HEAT_INDEX_FROM_F = 80;

/**
 * Apparent temperature, °C (unrounded): wind chill when T ≤ 10 °C and wind
 * > 4.8 km/h; heat index when T ≥ 80 °F; otherwise the air temperature.
 * `humidity` is a fraction 0..1, as in WeatherReport.
 *
 * The heat index switches on in one step at 80 °F, and at low humidity the
 * NWS algorithm reads BELOW the air temperature, so feels-like can drop as
 * the air crosses 80 °F. That is the published algorithm, kept as is.
 *
 * Non-finite inputs never throw: a non-finite temperature is returned as is;
 * a non-finite wind gives no wind chill and a non-finite humidity no heat
 * index (the air temperature instead).
 */
function apparentTemperature(tempC        , humidity        , windKph        )         {
  if (!Number.isFinite(tempC)) return tempC;
  if (tempC <= 10 && Number.isFinite(windKph) && windKph > 4.8) return windChill(tempC, windKph);
  const tF = cToF(tempC);
  if (tF >= HEAT_INDEX_FROM_F && Number.isFinite(humidity)) return fToC(heatIndexF(tF, Math.min(100, Math.max(0, humidity * 100))));
  return tempC;
}

/** Pure: a WeatherReport's standard classifications. Never reads descriptor strings. */
function classify(report               )                 {
  const force = beaufort(report.wind.speedKph);
  const feel = (t        ) => r1(apparentTemperature(t, report.humidity, report.wind.speedKph));
  const current = report.temperature.current;
  return {
    beaufort: force,
    beaufortLabel: BEAUFORT_LABELS[force] ,
    compass: compassPoint(report.wind.directionDeg),
    oktas: oktas(report.cloudCover),
    visibility: visibilityClass(report.visibilityKm),
    precipitation: precipitationClass(report),
    frozenPrecipitation: report.precipitation.type === "sleet" || report.precipitation.type === "snow",
    feelsLike: { mean: feel(report.temperature.mean), ...(current !== undefined ? { current: feel(current) } : {}) },
  };
}

exports.BEAUFORT_KPH=BEAUFORT_KPH;
exports.BEAUFORT_LABELS=BEAUFORT_LABELS;
exports.beaufort=beaufort;
exports.compassPoint=compassPoint;
exports.PRECIPITATION_MM=PRECIPITATION_MM;
exports.precipitationClass=precipitationClass;
exports.VISIBILITY_KM=VISIBILITY_KM;
exports.VISIBILITY_NAN_CLASS=VISIBILITY_NAN_CLASS;
exports.visibilityClass=visibilityClass;
exports.oktas=oktas;
exports.windChill=windChill;
exports.heatIndexF=heatIndexF;
exports.apparentTemperature=apparentTemperature;
exports.classify=classify;
},
"vendor/wadjet/core/curve":function(module,exports,__require){
const { wrap } = __require("vendor/wadjet/seshat/phase");
const TAU = 2 * Math.PI;

/** Wrap a yearPhase into [0, 1) (Seshat's wrap; kept under this name for curve callers). */
const wrapPhase = wrap;

function isHarmonic(c       )                {
  return typeof c === "object" && !Array.isArray(c);
}

function isKeyframes(c       )                  {
  return Array.isArray(c);
}

/**
 * Evaluate a Curve at yearPhase t ∈ [0, 1). Keyframes are interpolated with a
 * periodic monotone cubic (Fritsch–Carlson), so interpolation never overshoots
 * the keyframe values — a probability curve built from probabilities stays a
 * probability.
 */
function evalCurve(c       , t        )         {
  if (typeof c === "number") return c;
  if (isHarmonic(c)) return c.mean + c.amplitude * Math.cos(TAU * (t - c.phase));
  return evalKeyframes(c, t);
}

/** Keyframes sorted by `at`, validated once per array identity (arrays are treated as immutable). */
const sortedCache = new WeakMap                        ();
function sorted(kfs            )             {
  const hit = sortedCache.get(kfs);
  if (hit) return hit;
  if (kfs.length === 0) throw new RangeError("evalCurve: empty keyframe array");
  const s = [...kfs].sort((a, b) => a.at - b.at);
  for (const k of s) {
    if (!(k.at >= 0 && k.at < 1)) throw new RangeError(`keyframe at=${k.at} must be in [0,1)`);
    if (!Number.isFinite(k.value)) throw new RangeError(`keyframe value must be finite`);
  }
  sortedCache.set(kfs, s);
  return s;
}

function evalKeyframes(kfs            , t        )         {
  const s = sorted(kfs);
  const n = s.length;
  if (n === 1) return s[0] .value;
  const x = wrapPhase(t);

  // Periodic extension: segment i runs from s[i] to s[(i+1)%n], with +1 wrap on `at`.
  const at = (i        ) => s[((i % n) + n) % n] .at + Math.floor(i / n);
  const val = (i        ) => s[((i % n) + n) % n] .value;

  // find segment i such that at(i) <= x' < at(i+1), where x' may be x or x+1
  let i = 0;
  let xp = x;
  if (x < s[0] .at) xp = x + 1; // lands in the wrap-around segment from s[n-1] to s[0]+1
  while (!(at(i) <= xp && xp < at(i + 1))) {
    i++;
    if (i > 2 * n) throw new Error("evalKeyframes: segment search failed");
  }

  const h = (k        ) => at(k + 1) - at(k);
  const delta = (k        ) => (val(k + 1) - val(k)) / h(k);

  // Fritsch–Carlson tangents, periodic
  const tangent = (k        )         => {
    const d0 = delta(k - 1);
    const d1 = delta(k);
    if (d0 * d1 <= 0) return 0;
    const w0 = 2 * h(k) + h(k - 1);
    const w1 = h(k) + 2 * h(k - 1);
    return (w0 + w1) / (w0 / d0 + w1 / d1);
  };

  const x0 = at(i);
  const hh = h(i);
  const s01 = (xp - x0) / hh;
  const y0 = val(i);
  const y1 = val(i + 1);
  const m0 = tangent(i) * hh;
  const m1 = tangent(i + 1) * hh;
  const s2 = s01 * s01;
  const s3 = s2 * s01;
  return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s01) * m0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * m1;
}

/** Gregorian month lengths; presets use yearPhase 0 = Jan 1 over a 365-day year. */
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]         ;
const MONTH_START = MONTH_DAYS.reduce          ((a, d, i) => [...a, (a[i - 1] ?? 0) + (i === 0 ? 0 : MONTH_DAYS[i - 1] )], []);
const YEAR_DAYS = 365;

/** yearPhase of the centre of calendar month m (0 = Jan). */
function monthCentrePhase(m        )         {
  return (MONTH_START[m]  + MONTH_DAYS[m]  / 2) / YEAR_DAYS;
}

/** Build 12 keyframes from monthly values at real calendar-month centres (Jan = 0, 365-day year). */
function monthlyKeyframes(values                   )             {
  if (values.length !== 12) throw new RangeError("monthlyKeyframes: need 12 values");
  return values.map((value, m) => ({ at: monthCentrePhase(m), value }));
}

/**
 * Monthly keyframes whose INTERPOLANT has the given calendar-month averages.
 * Placing a month's mean at its centre biases the month average near curve
 * extrema (convex at a minimum → interpolant averages above the keyframe),
 * and by ~0.5 °C per day of misalignment where the curve is steep.
 * A short fixed-point iteration removes the bias: v ← v + (target − monthAvg(v)).
 */
function monthlyKeyframesBinMatched(targets                   , iterations         = 12)             {
  if (targets.length !== 12) throw new RangeError("monthlyKeyframesBinMatched: need 12 values");
  let values = [...targets];
  for (let it = 0; it < iterations; it++) {
    const kf = monthlyKeyframes(values);
    const next = values.slice();
    for (let m = 0; m < 12; m++) {
      let avg = 0;
      for (let d = 0; d < MONTH_DAYS[m] ; d++) avg += evalCurve(kf, (MONTH_START[m]  + d + 0.5) / YEAR_DAYS);
      avg /= MONTH_DAYS[m] ;
      next[m] = values[m]  + (targets[m]  - avg);
    }
    values = next;
  }
  return monthlyKeyframes(values);
}

/** Sample a curve at N evenly spaced phases (used by the Köppen readout, N = 12). */
function sampleCurve(c       , n         = 12)           {
  return Array.from({ length: n }, (_, i) => evalCurve(c, (i + 0.5) / n));
}

/** yearPhase at which the curve is minimal (coarse search, 1/365 resolution). */
function argminPhase(c       )         {
  let best = 0;
  let bestV = Infinity;
  for (let d = 0; d < 365; d++) {
    const t = (d + 0.5) / 365;
    const v = evalCurve(c, t);
    if (v < bestV) {
      bestV = v;
      best = t;
    }
  }
  return best;
}

/** Least-squares single-harmonic fit to a curve (diagnostic / Tier A use). */
function fitHarmonic(c       , n         = 48)           {
  let sum = 0;
  let cs = 0;
  let sn = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const v = evalCurve(c, t);
    sum += v;
    cs += v * Math.cos(TAU * t);
    sn += v * Math.sin(TAU * t);
  }
  const mean = sum / n;
  const a = (2 / n) * cs;
  const b = (2 / n) * sn;
  const amplitude = Math.hypot(a, b);
  const phase = wrapPhase(Math.atan2(b, a) / TAU);
  return { mean, amplitude, phase };
}

exports.wrapPhase=wrapPhase;
exports.isHarmonic=isHarmonic;
exports.isKeyframes=isKeyframes;
exports.evalCurve=evalCurve;
exports.MONTH_DAYS=MONTH_DAYS;
exports.monthCentrePhase=monthCentrePhase;
exports.monthlyKeyframes=monthlyKeyframes;
exports.monthlyKeyframesBinMatched=monthlyKeyframesBinMatched;
exports.sampleCurve=sampleCurve;
exports.argminPhase=argminPhase;
exports.fitHarmonic=fitHarmonic;
},
"vendor/wadjet/core/generator":function(module,exports,__require){
/**
 * The daily generator (DESIGN-v1.md §4–§5).
 *
 * WGEN-family: two-state Markov wet/dry, gamma wet-day amounts, standardized
 * AR(1) temperature residual conditioned on wet/dry, wet/dry-conditioned
 * humidity / cloud / wind, and a slow semi-Markov regime layer that modulates
 * the day's parameters.
 *
 * Determinism is structural, not statistical:
 *  - every random draw is hash(seed, zone, day, name) — see rng.ts;
 *  - day d belongs to block floor(d / BLOCK); computing ANY day in a block
 *    always starts at blockStart − WARMUP from a state hashed from the block
 *    index and replays the identical sequence. generateDay(d) and any range
 *    containing d therefore agree exactly.
 *
 * Output is the raw DailyRecord (full floats). Rounding, descriptors, and
 * overrides are the report layer's job.
 *
 * GENERATOR_VERSION must change if any numeric behaviour here changes.
 *   0.0.2: wet-day temperature offset made mean-preserving (validation found a pi_w*offset bias);
 *          separate high/low residual SDs with Richardson's 0.633 same-day correlation;
 *          wet-day diurnal-range offset (wet days are less extreme).
 */
const { evalCurve } = __require("vendor/wadjet/core/curve");
const { applyDayOps } = __require("vendor/wadjet/core/ops");
const { DrawStream, bernoulli, drawKey, gamma, geometricDuration, normal, weightedIndex } = __require("vendor/wadjet/core/rng");
const BLOCK = 64;
const WARMUP = 90;
const MAX_PERSISTENCE = 0.95;
/** Richardson (1981) same-day Tmax-Tmin residual correlation, M0[0][1]. */
const TMAX_TMIN_CORR = 0.633;

                                                                        

                              
                     
                    
                 
               
                   
                         
                   
                   
                  
                                                 
                       
                   
                     
                       
                           
                
                                                                     
                 
 

                                 
                             
                          
 

                                  
               
                 
                         
                             
                                                                 
                                          
                                                                             
                                                                          
 

/** Thresholds for precipitation typing relative to freezingPoint. */
const DRIZZLE_MM = 1.0;
const SLEET_BAND_C = 2.0;

                      
                      
                          
               
                   
 

function evaluateDayParams(c               , t        )            {
  return {
    "temperature.mean": evalCurve(c.temperature.mean, t),
    "temperature.diurnalRange": evalCurve(c.temperature.diurnalRange, t),
    "temperature.wetDayOffset": evalCurve(c.temperature.wetDayOffset, t),
    "temperature.sd": evalCurve(c.temperature.sd, t),
    "temperature.sdHigh": evalCurve(c.temperature.sdHigh ?? c.temperature.sd, t),
    "temperature.sdLow": evalCurve(c.temperature.sdLow ?? c.temperature.sd, t),
    "temperature.wetDayRangeOffset": evalCurve(c.temperature.wetDayRangeOffset ?? 0, t),
    "precipitation.pww": evalCurve(c.precipitation.pww, t),
    "precipitation.pwd": evalCurve(c.precipitation.pwd, t),
    "precipitation.shape": evalCurve(c.precipitation.shape, t),
    "precipitation.scale": evalCurve(c.precipitation.scale, t),
    "humidity.dry": evalCurve(c.humidity.dry, t),
    "humidity.wet": evalCurve(c.humidity.wet, t),
    "cloud.dry": evalCurve(c.cloud.dry, t),
    "cloud.wet": evalCurve(c.cloud.wet, t),
    "wind.speed": evalCurve(c.wind.speed, t),
    "wind.speedSd": evalCurve(c.wind.speedSd, t),
    "wind.direction": evalCurve(c.wind.direction, t),
    "wind.directionSpread": evalCurve(c.wind.directionSpread, t),
    "wind.calmFraction": evalCurve(c.wind.calmFraction, t),
  };
}

function validate(cfg                 )       {
  const p = cfg.climate.temperature.persistence;
  if (!(p >= 0 && p <= MAX_PERSISTENCE)) throw new RangeError(`temperature.persistence must be in [0, ${MAX_PERSISTENCE}] (got ${p})`);
  if (cfg.regimes.length === 0) throw new RangeError("at least one regime is required");
  for (const r of cfg.regimes) {
    if (!(r.weight >= 0)) throw new RangeError(`regime ${r.id}: weight must be >= 0`);
    if (!(r.meanDurationDays >= 1)) throw new RangeError(`regime ${r.id}: meanDurationDays must be >= 1`);
  }
  if (!cfg.regimes.some((r) => r.weight > 0)) throw new RangeError("at least one regime needs weight > 0");
}

class Generator {
                   blocks = new Map                       ();
                   weights          ;

  constructor(cfg                 ) { this.cfg = cfg;
    validate(cfg);
    this.weights = cfg.regimes.map((r) => r.weight);
  }

  day(dayOrdinal        )              {
    if (!Number.isInteger(dayOrdinal)) throw new RangeError("dayOrdinal must be an integer");
    const b = Math.floor(dayOrdinal / BLOCK);
    const rec = this.block(b)[dayOrdinal - b * BLOCK];
    if (!rec) throw new Error("generator: block lookup failed");
    return rec;
  }

  range(fromDay        , toDay        )                {
    if (!Number.isInteger(fromDay) || !Number.isInteger(toDay)) throw new RangeError("range bounds must be integers");
    if (toDay < fromDay) throw new RangeError("range: toDay < fromDay");
    const out                = [];
    for (let d = fromDay; d <= toDay; d++) out.push(this.day(d));
    return out;
  }

  /** Drop cached blocks (e.g. after a profile change — callers should really make a new Generator). */
  clearCache()       {
    this.blocks.clear();
  }

          block(b        )                {
    const cached = this.blocks.get(b);
    if (cached) return cached;
    const blockStart = b * BLOCK;
    const start = blockStart - WARMUP;
    let state = this.initialState(b, start);
    const out                = [];
    for (let d = start; d < blockStart + BLOCK; d++) {
      const { record, next } = this.step(state, d);
      state = next;
      if (d >= blockStart) out.push(record);
    }
    this.blocks.set(b, out);
    return out;
  }

          stream(day        , name        )             {
    return new DrawStream(drawKey(this.cfg.seed, this.cfg.zoneId, day, name));
  }

  /** Hashed from the block index only — independent of any other block or query. */
          initialState(b        , startDay        )             {
    const s = new DrawStream(drawKey(this.cfg.seed, this.cfg.zoneId, b, "block-init"));
    const regimeIndex = weightedIndex(s, this.weights);
    const regimeRemaining = geometricDuration(s, this.cfg.regimes[regimeIndex] .meanDurationDays);
    const t = this.cfg.timeOf(startDay).yearPhase;
    const pww = evalCurve(this.cfg.climate.precipitation.pww, t);
    const pwd = evalCurve(this.cfg.climate.precipitation.pwd, t);
    const denom = 1 - pww + pwd;
    const piWet = denom <= 0 ? 0 : pwd / denom;
    const wet = bernoulli(s, piWet);
    const residual = normal(s);
    return { regimeIndex, regimeRemaining, wet, residual };
  }

          step(prev            , d        )                                            {
    const cfg = this.cfg;
    const t = cfg.timeOf(d).yearPhase;

    // --- regime layer (semi-Markov) ---
    let regimeIndex = prev.regimeIndex;
    let regimeRemaining = prev.regimeRemaining - 1;
    if (regimeRemaining <= 0) {
      const rs = this.stream(d, "regime");
      regimeIndex = weightedIndex(rs, this.weights);
      regimeRemaining = geometricDuration(rs, cfg.regimes[regimeIndex] .meanDurationDays);
    }
    const regime = cfg.regimes[regimeIndex] ;

    // --- parameters for the day ---
    let params = evaluateDayParams(cfg.climate, t);
    // regime ops bypass the modifier engine, so their per-op power switch is honoured here
    const ops               = (regime.apply ?? []).filter((o) => o.enabled !== false);
    let tags           = [];
    if (cfg.dailyModifiers) {
      const dm = cfg.dailyModifiers(d, regime.id);
      ops.push(...dm.ops);
      tags = [...dm.tags];
    }
    if (ops.length) params = applyDayOps(params, ops);

    // --- precipitation occurrence and amount ---
    const pWet = prev.wet ? params["precipitation.pww"] : params["precipitation.pwd"];
    const wet = bernoulli(this.stream(d, "wet"), pWet);
    const precipMm = wet ? gamma(this.stream(d, "amount"), params["precipitation.shape"], params["precipitation.scale"]) : 0;

    // --- temperature ---
    // One standardized AR(1) residual drives the daily high; the low shares it with
    // Richardson's same-day Tmax-Tmin correlation (M0[0][1] = 0.633, A2-constants.md section 4).
    const rho = cfg.climate.temperature.persistence;
    const residual = rho * prev.residual + Math.sqrt(1 - rho * rho) * normal(this.stream(d, "temp"));
    const residualLow = TMAX_TMIN_CORR * residual + Math.sqrt(1 - TMAX_TMIN_CORR * TMAX_TMIN_CORR) * normal(this.stream(d, "temp-low"));
    // Wet/dry split is mean-preserving: wet days sit +offset*(1-piWet) above the all-day mean,
    // dry days -offset*piWet below it, where piWet is today's stationary wet probability.
    const pwwT = params["precipitation.pww"];
    const pwdT = params["precipitation.pwd"];
    const denomT = 1 - pwwT + pwdT;
    const piWet = denomT <= 0 ? 0 : pwdT / denomT;
    const offset = params["temperature.wetDayOffset"];
    const split = wet ? offset * (1 - piWet) : -offset * piWet;
    const rangeOffset = params["temperature.wetDayRangeOffset"];
    const rangeSplit = wet ? rangeOffset * (1 - piWet) : -rangeOffset * piWet;
    const meanToday = params["temperature.mean"] + split;
    const half = Math.max(0, params["temperature.diurnalRange"] + rangeSplit) / 2;
    let tempHigh = meanToday + half + residual * params["temperature.sdHigh"];
    let tempLow = meanToday - half + residualLow * params["temperature.sdLow"];
    if (tempLow > tempHigh) [tempLow, tempHigh] = [tempHigh, tempLow];
    const tempMean = (tempHigh + tempLow) / 2;

    // --- precipitation type ---
    const fp = cfg.climate.precipitation.freezingPoint;
    let precipType             = "none";
    if (wet) {
      if (tempMean <= fp) precipType = "snow";
      else if (tempMean <= fp + SLEET_BAND_C) precipType = "sleet";
      else precipType = precipMm < DRIZZLE_MM ? "drizzle" : "rain";
    }

    // --- humidity, cloud ---
    const hs = this.stream(d, "humidity");
    const humidity = clamp01((wet ? params["humidity.wet"] : params["humidity.dry"]) + normal(hs) * cfg.climate.humidity.sd);
    const cs = this.stream(d, "cloud");
    const cloudCover = clamp01((wet ? params["cloud.wet"] : params["cloud.dry"]) + normal(cs) * cfg.climate.cloud.sd);

    // --- wind ---
    const ws = this.stream(d, "wind");
    const calm = bernoulli(ws, params["wind.calmFraction"]);
    const speedBase = params["wind.speed"] * (wet ? cfg.climate.wind.wetDayScale : 1);
    const windSpeedKph = calm ? 0 : Math.max(0, speedBase + normal(ws) * params["wind.speedSd"]);
    const windDirectionDeg = wrapDeg(params["wind.direction"] + normal(ws) * params["wind.directionSpread"]);

    const record              = {
      dayOrdinal: d,
      yearPhase: t,
      regime: regime.id,
      wet,
      precipMm,
      precipType,
      tempMean,
      tempHigh,
      tempLow,
      tempResidual: residual,
      humidity,
      cloudCover,
      windSpeedKph,
      windDirectionDeg,
      calm,
      tags,
    };
    return { record, next: { regimeIndex, regimeRemaining, wet, residual } };
  }
}

function clamp01(x        )         {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}
function wrapDeg(x        )         {
  return ((x % 360) + 360) % 360;
}

/** Gregorian-ish time for tests and the internal fallback adapter: day 0 = Jan 1, 365.25-day year. */
function gregorianTime(dayOrdinal        )          {
  const y = 365.25;
  const r = ((dayOrdinal % y) + y) % y;
  return { yearPhase: r / y, dayOfYear: Math.floor(r) };
}

exports.BLOCK=BLOCK;
exports.WARMUP=WARMUP;
exports.MAX_PERSISTENCE=MAX_PERSISTENCE;
exports.TMAX_TMIN_CORR=TMAX_TMIN_CORR;
exports.evaluateDayParams=evaluateDayParams;
exports.Generator=Generator;
exports.gregorianTime=gregorianTime;
},
"vendor/wadjet/core/glyphs":function(module,exports,__require){
/**
 * Weather glyphs (integration API, DESIGN.md §E as revised by R7).
 *
 * A small, closed, hand-authored line-icon family: monochrome (`currentColor`
 * strokes, plus round-cap dots), square viewBox 0 0 24 24, 1.75 stroke with
 * round caps and joins. The SVG strings carry no scripts, no event handlers,
 * no ids and no external references, so they are safe to insert through
 * DOMParser or innerHTML.
 *
 * `glyphKey(report)` is PRESENTATION, not classification: its precedence is
 * non-normative and may be refined. Consumers that prefer their own art map
 * the key to it.
 */
const { beaufort } = __require("vendor/wadjet/core/classify");
const GLYPH_KEYS                      = Object.freeze([
  "clear",
  "partly-cloudy",
  "cloudy",
  "overcast",
  "fog",
  "drizzle",
  "rain",
  "heavy-rain",
  "sleet",
  "snow",
  "heavy-snow",
  "windy",
]         );

/** Precipitation intensity (0..1) at which rain and snow take their heavy glyph. */
const HEAVY_INTENSITY = 0.6;
/** Beaufort force from which a dry, fog-free day shows the windy glyph (6 = strong breeze). */
const WINDY_BEAUFORT = 6;

/**
 * Precedence (non-normative presentation, the same order the codeblock icon
 * has always used, extended):
 *   1. fog condition                 → fog
 *   2. precipitation type            → drizzle | rain | sleet | snow
 *      (rain and snow → heavy-rain / heavy-snow when intensity ≥ 0.6)
 *   3. Beaufort ≥ 6                  → windy
 *   4. cloud ≥ 0.8 → overcast; ≥ 0.6 → cloudy; ≥ 0.4 → partly-cloudy; else clear
 */
function glyphKey(report               )           {
  if (report.conditions.includes("fog")) return "fog";
  const heavy = report.precipitation.intensity >= HEAVY_INTENSITY;
  switch (report.precipitation.type) {
    case "none":
      break;
    case "drizzle":
      return "drizzle";
    case "sleet":
      return "sleet";
    case "snow":
      return heavy ? "heavy-snow" : "snow";
    default:
      return heavy ? "heavy-rain" : "rain"; // rain, and any type an override invents
  }
  if (beaufort(report.wind.speedKph) >= WINDY_BEAUFORT) return "windy";
  if (report.cloudCover >= 0.8) return "overcast";
  if (report.cloudCover >= 0.6) return "cloudy";
  if (report.cloudCover >= 0.4) return "partly-cloudy";
  return "clear";
}

// ---------------------------------------------------------------------------
// Art. Every glyph is a list of path `d` strings drawn with the shared stroke.
// Dots are zero-length segments ("h.01"), which round caps turn into discs.
// ---------------------------------------------------------------------------

/** A full cloud sitting on y = 18.5. */
const CLOUD = "M7 18.5h10.5a3.5 3.5 0 0 0 .4-6.98A5.5 5.5 0 0 0 7.3 10.6A4 4 0 0 0 7 18.5Z";
/** A raised cloud sitting on y = 13.5, leaving room for what falls from it. */
const CLOUD_HIGH = "M7.5 13.5h9.5a3 3 0 0 0 .4-5.97A5 5 0 0 0 7.6 6.6A3.5 3.5 0 0 0 7.5 13.5Z";

/** A six-armed snowflake centred on (x, y), arm length r. */
function flake(x        , y        , r = 2.1)         {
  const n = (v        ) => String(Math.round(v * 100) / 100);
  const dx = r * 0.5;
  const dy = r * 0.866;
  return `M${n(x - r)} ${n(y)}h${n(2 * r)}M${n(x - dx)} ${n(y - dy)}l${n(2 * dx)} ${n(2 * dy)}M${n(x + dx)} ${n(y - dy)}l${n(-2 * dx)} ${n(2 * dy)}`;
}
const dot = (x        , y        ) => `M${x} ${y}h.01`;

const ART                             = {
  clear: [
    "M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8Z",
    "M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.28 5.28l1.42 1.42M17.3 17.3l1.42 1.42M5.28 18.72l1.42-1.42M17.3 6.7l1.42-1.42",
  ],
  "partly-cloudy": [
    // the sun clears the cloud; only the rays that would cross it are left out
    "M7.5 4.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6Z",
    "M7.5 1.5v1.5M1.5 7.5h1.5M12 7.5h1.5M3.26 3.26l1.06 1.06M11.74 3.26l-1.06 1.06M3.26 11.74l1.06-1.06",
    "M9 19.5h9.25a3.25 3.25 0 0 0 .3-6.49A4.75 4.75 0 0 0 9.9 12.1A3.75 3.75 0 0 0 9 19.5Z",
  ],
  cloudy: [CLOUD],
  overcast: [
    // a second cloud behind the first: only its upper right rim shows
    "M10.6 8.2A5 5 0 0 1 19.3 9.8A2.75 2.75 0 0 1 20.3 15",
    "M5.5 20h9.5a3.25 3.25 0 0 0 .3-6.49A4.75 4.75 0 0 0 6.4 12.6A3.5 3.5 0 0 0 5.5 20Z",
  ],
  fog: ["M4 7h16", "M2.5 11h13M18.5 11h3", "M5 15h16", "M3.5 19h6M12.5 19h8"],
  drizzle: [CLOUD_HIGH, dot(8.5, 17), dot(12.5, 17), dot(16.5, 17), dot(10.5, 20.5), dot(14.5, 20.5)],
  rain: [CLOUD_HIGH, "M9 16.5l-1.25 3.5M13 16.5l-1.25 3.5M17 16.5l-1.25 3.5"],
  "heavy-rain": [CLOUD_HIGH, "M8 16l-2 5.5M11.5 16l-2 5.5M15 16l-2 5.5M18.5 16l-2 5.5"],
  sleet: [CLOUD_HIGH, "M9 16.5l-1.25 3.5", flake(15.5, 18.75)],
  snow: [CLOUD_HIGH, flake(8.5, 18.75), flake(15.5, 18.75)],
  "heavy-snow": [CLOUD_HIGH, flake(6.75, 17.75, 1.9), flake(17.25, 17.75, 1.9), flake(12, 20.25, 1.9)],
  windy: ["M3 9h11.5a2.5 2.5 0 1 0-2.5-2.5", "M3 13h15.5a3 3 0 1 1-3 3", "M3 17h8"],
};

function escapeXml(s        )         {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function isGlyphKey(x         )                {
  return typeof x === "string" && (GLYPH_KEYS                     ).includes(x);
}

/**
 * The SVG markup for a glyph key, or for a report's key. `size` sets width and
 * height in px (default 24); `title` adds an accessible <title> (escaped).
 * Unknown keys throw RangeError.
 */
function glyph(keyOrReport                          , options                                           )         {
  const opts = options ?? {}; // null reads like undefined
  let key          ;
  if (typeof keyOrReport === "string") {
    if (!isGlyphKey(keyOrReport)) throw new RangeError(`Unknown glyph key "${String(keyOrReport)}". Known keys: ${GLYPH_KEYS.join(", ")}.`);
    key = keyOrReport;
  } else key = glyphKey(keyOrReport);
  const size = typeof opts.size === "number" && Number.isFinite(opts.size) && opts.size > 0 ? opts.size : 24;
  const title = typeof opts.title === "string" && opts.title !== "" ? opts.title : undefined;
  const a11y = title !== undefined ? ` role="img"` : ` aria-hidden="true"`;
  const paths = ART[key].map((d) => `<path d="${d}"/>`).join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="wadjet-glyph wadjet-glyph-${key}"${a11y}>` +
    (title !== undefined ? `<title>${escapeXml(title)}</title>` : "") +
    paths +
    `</svg>`
  );
}

exports.GLYPH_KEYS=GLYPH_KEYS;
exports.HEAVY_INTENSITY=HEAVY_INTENSITY;
exports.WINDY_BEAUFORT=WINDY_BEAUFORT;
exports.glyphKey=glyphKey;
exports.glyph=glyph;
},
"vendor/wadjet/core/ops":function(module,exports,__require){
/**
 * Daily-stage parameter ops (DESIGN-v1.md §3). These act on already-evaluated
 * scalars for a single day. Climate-stage ops on Curves live elsewhere.
 */
                                          

/** All scalar parameters the generator reads for one day, by dotted path. */
                            
                             
                                     
                                     
                           
                               
                              
                                          
                              
                              
                                
                                
                         
                         
                      
                      
                       
                         
                           
                                 
                              
 

                                           

const PROBABILITY_PATHS                 = ["precipitation.pww", "precipitation.pwd", "humidity.dry", "humidity.wet", "cloud.dry", "cloud.wet", "wind.calmFraction"];
const POSITIVE_PATHS                 = ["precipitation.shape", "precipitation.scale", "temperature.sd", "temperature.sdHigh", "temperature.sdLow", "wind.speedSd", "wind.directionSpread"];
const NONNEGATIVE_PATHS                 = ["temperature.diurnalRange", "wind.speed"];

function isDayParamPath(p        )                    {
  return Object.prototype.hasOwnProperty.call(EMPTY, p);
}

const EMPTY            = {
  "temperature.mean": 0,
  "temperature.diurnalRange": 0,
  "temperature.wetDayOffset": 0,
  "temperature.sd": 0,
  "temperature.sdHigh": 0,
  "temperature.sdLow": 0,
  "temperature.wetDayRangeOffset": 0,
  "precipitation.pww": 0,
  "precipitation.pwd": 0,
  "precipitation.shape": 0,
  "precipitation.scale": 0,
  "humidity.dry": 0,
  "humidity.wet": 0,
  "cloud.dry": 0,
  "cloud.wet": 0,
  "wind.speed": 0,
  "wind.speedSd": 0,
  "wind.direction": 0,
  "wind.directionSpread": 0,
  "wind.calmFraction": 0,
};

/**
 * Apply ops in order, then normalise: probabilities clamped to [0,1],
 * strictly-positive params floored at a tiny epsilon, non-negatives at 0,
 * direction wrapped to [0,360). Unknown paths throw — a typo in a profile is
 * a validation error, not a silent no-op.
 */
function applyDayOps(params           , ops                       )            {
  const out            = { ...params };
  for (const op of ops) {
    if (!isDayParamPath(op.param)) throw new RangeError(`unknown parameter path "${op.param}"`);
    const cur = out[op.param];
    switch (op.op) {
      case "set":
        // a Curve-valued set is climate-stage only; the validator rejects it upstream, so skip it here rather than write a non-number
        if (typeof op.value !== "number") break;
        out[op.param] = op.value;
        break;
      case "offset":
        out[op.param] = cur + op.value;
        break;
      case "scale":
        out[op.param] = cur * op.value;
        break;
      case "clamp": {
        let v = cur;
        if (op.min !== undefined && v < op.min) v = op.min;
        if (op.max !== undefined && v > op.max) v = op.max;
        out[op.param] = v;
        break;
      }
    }
  }
  for (const p of PROBABILITY_PATHS) out[p] = Math.min(1, Math.max(0, out[p]));
  for (const p of POSITIVE_PATHS) out[p] = Math.max(1e-9, out[p]);
  for (const p of NONNEGATIVE_PATHS) out[p] = Math.max(0, out[p]);
  out["wind.direction"] = ((out["wind.direction"] % 360) + 360) % 360;
  return out;
}

exports.isDayParamPath=isDayParamPath;
exports.applyDayOps=applyDayOps;
},
"vendor/wadjet/core/report":function(module,exports,__require){
/**
 * Report layer (DESIGN-v1.md §7–§8): DailyRecord → WeatherReport.
 *
 * Responsibilities, in order:
 *   1. diurnal interpolation (if an hour is given)           — deterministic
 *   2. derived fields: intensity, visibility, fog            — HEURISTIC, stated
 *   3. overrides (deep-merge patch, always win)              — the only persisted state
 *   4. rounding (0.1 °C, 0.1 mm, 0.01 fractions, 1 km/h, 1°) — hides cross-engine ulp noise
 *   5. descriptors from user-editable band tables            — words for humans
 *   6. provenance
 *
 * Numbers are for machines, words for humans; consumers must key on numbers
 * (`precipitation.intensity`) and must never exhaustively switch on the
 * descriptor strings, which are user-configurable.
 */
                                                           
const { DrawStream, drawKey, uniform } = __require("vendor/wadjet/core/rng");
const { RNG_VERSION, SCHEMA_VERSION } = __require("vendor/wadjet/core/version");
// ---------------------------------------------------------------------------
// Descriptor bands — user-editable. A band applies when value >= `from`.
// ---------------------------------------------------------------------------
                       
               
                
 
                                  
                             
                      
                                                                 
                        
             
               
                             
              
 

const DEFAULT_BANDS                  = {
  temperature: [
    { from: -Infinity, label: "bitter" },
    { from: -10, label: "freezing" },
    { from: 0, label: "cold" },
    { from: 8, label: "cool" },
    { from: 15, label: "mild" },
    { from: 22, label: "warm" },
    { from: 29, label: "hot" },
    { from: 35, label: "sweltering" },
  ],
  precipitation: [
    { from: 0, label: "dry" },
    { from: 0.1, label: "drizzle" },
    { from: 1, label: "light" },
    { from: 4, label: "steady" },
    { from: 10, label: "heavy" },
    { from: 25, label: "torrential" },
    { from: 50, label: "flooding" },
  ],
  wind: [
    { from: 0, label: "calm" },
    { from: 2, label: "light air" },
    { from: 12, label: "breezy" },
    { from: 29, label: "windy" },
    { from: 50, label: "gale" },
    { from: 89, label: "storm" },
    { from: 118, label: "hurricane" },
  ],
  sky: [
    { from: 0, label: "clear" },
    { from: 0.2, label: "scattered" },
    { from: 0.5, label: "cloudy" },
    { from: 0.8, label: "overcast" },
  ],
};

function bandLabel(bands        , value        )         {
  let label = bands[0]?.label ?? "";
  for (const b of bands) if (value >= b.from) label = b.label;
  return label;
}

// ---------------------------------------------------------------------------
// HEURISTIC constants — stated, revisit with feedback.
// ---------------------------------------------------------------------------
const HEURISTIC = {
  /** intensity = 1 − exp(−mm / INTENSITY_SCALE_MM): 10 mm → 0.39, 25 → 0.71, 50 → 0.92 */
  intensityScaleMm: 20,
  /** visibility on a clear dry day, km */
  clearVisibilityKm: 40,
  /** cloud reduces visibility by up to this fraction */
  cloudVisibilityLoss: 0.4,
  /** divisor growth per unit intensity, rain vs snow */
  rainVisibilityFactor: 4,
  snowVisibilityFactor: 10,
  /** fog when humidity ≥ this, wind < this, and no more than drizzle */
  fogHumidity: 0.92,
  fogWindKph: 8,
  fogVisibilityKm: 0.4,
  /** diurnal: warmest at 15:00, coldest at 03:00 (cosine) */
  warmestHour: 15,
  /** precipitation window length in hours: base + span × intensity */
  precipWindowBaseH: 2,
  precipWindowSpanH: 12,
}         ;

function intensityFromMm(mm        )         {
  return mm <= 0 ? 0 : 1 - Math.exp(-mm / HEURISTIC.intensityScaleMm);
}

function diurnalTemperature(mean        , range        , hour        )         {
  return mean + (range / 2) * Math.cos((2 * Math.PI * (hour - HEURISTIC.warmestHour)) / 24);
}

/** Deterministic precipitation window for a wet day: [start, start + length) hours, wrapping midnight. */
function precipitationWindow(seed        , zoneId        , day        , intensity        )                                             {
  const startHour = uniform(drawKey(seed, zoneId, day, "precip-window")) * 24;
  const lengthHours = Math.min(24, HEURISTIC.precipWindowBaseH + HEURISTIC.precipWindowSpanH * intensity);
  return { startHour, lengthHours };
}

function inWindow(hour        , start        , length        )          {
  const h = ((hour % 24) + 24) % 24;
  const end = start + length;
  if (end <= 24) return h >= start && h < end;
  return h >= start || h < end - 24;
}

function visibilityKm(precipType            , intensity        , cloud        , humidity        , windKph        )                               {
  const fog = humidity >= HEURISTIC.fogHumidity && windKph < HEURISTIC.fogWindKph && (precipType === "none" || precipType === "drizzle");
  if (fog) return { km: HEURISTIC.fogVisibilityKm, fog: true };
  let km = HEURISTIC.clearVisibilityKm * (1 - HEURISTIC.cloudVisibilityLoss * cloud);
  if (precipType === "snow" || precipType === "sleet") km /= 1 + HEURISTIC.snowVisibilityFactor * intensity;
  else if (precipType !== "none") km /= 1 + HEURISTIC.rainVisibilityFactor * intensity;
  return { km, fog: false };
}

// ---------------------------------------------------------------------------
// Overrides
// ---------------------------------------------------------------------------
                                
                                                      
                                                          
                    
                      
                                        
                        
                                         
                        
                                                           
                                                      
                
 

                           
                 
                     
                       
 

function overrideKey(zoneId        , dayOrdinal        )         {
  return `${zoneId}${String.fromCharCode(0x1f)}${dayOrdinal}`; // U+001F unit separator
}

/** Integer-scaled rounding: avoids 7.800000000000001 from Math.round(x / 0.1) * 0.1. */
const r1 = (x        ) => Math.round(x * 10) / 10;
const r2 = (x        ) => Math.round(x * 100) / 100;
/** A wet day never reports 0 mm: anything under 0.05 mm is shown as a 0.1 mm trace. */
const TRACE_MM = 0.1;

                                      
               
                                                                                                                                        
                           
                                                                                
                          
                                                 
 

/** Pure: DailyRecord (+ optional hour) → WeatherReport. */
function buildReport(rec             , zoneId        , cfg                     , hour         )                {
  const bands = cfg.bands ?? DEFAULT_BANDS;
  const range = rec.tempHigh - rec.tempLow;
  const mean = rec.tempMean;

  // 1. diurnal
  const current = hour === undefined ? undefined : diurnalTemperature(mean, range, hour);
  const intensity = intensityFromMm(rec.precipMm);
  let active                     ;
  if (hour !== undefined) {
    if (!rec.wet) active = false;
    else {
      const w = precipitationWindow(cfg.seed, zoneId, rec.dayOrdinal, intensity);
      active = inWindow(hour, w.startHour, w.lengthHours);
    }
  }

  // 2. derived
  const vis = visibilityKm(rec.precipType, intensity, rec.cloudCover, rec.humidity, rec.windSpeedKph);
  const conditions = [...rec.tags];
  if (vis.fog) conditions.push("fog");

  let report                = {
    schemaVersion: SCHEMA_VERSION,
    zoneId,
    dayOrdinal: rec.dayOrdinal,
    ...(hour !== undefined ? { hour } : {}),
    temperature: { high: rec.tempHigh, low: rec.tempLow, mean, ...(current !== undefined ? { current } : {}) },
    precipitation: { type: rec.precipType, amountMm: rec.precipMm, intensity, ...(active !== undefined ? { active } : {}) },
    humidity: rec.humidity,
    cloudCover: rec.cloudCover,
    wind: { speedKph: rec.windSpeedKph, directionDeg: rec.windDirectionDeg },
    visibilityKm: vis.km,
    regime: rec.regime,
    conditions,
    descriptors: { temperature: "", precipitation: "", wind: "", sky: "" },
    overridden: false,
    provenance: { worldSeed: cfg.seed, generatorVersion: cfg.generatorVersion, rngVersion: RNG_VERSION, ...cfg.provenance },
  };

  // 3. overrides
  const patch = cfg.overrides?.get(overrideKey(zoneId, rec.dayOrdinal));
  let explicitDescriptors                                                   ;
  if (patch) {
    report = applyPatch(report, patch);
    explicitDescriptors = patch.descriptors;
  }

  // 4. rounding
  report.temperature = {
    high: r1(report.temperature.high),
    low: r1(report.temperature.low),
    mean: r1(report.temperature.mean),
    ...(report.temperature.current !== undefined ? { current: r1(report.temperature.current) } : {}),
  };
  const roundedMm = r1(report.precipitation.amountMm);
  report.precipitation = {
    ...report.precipitation,
    amountMm: report.precipitation.type === "none" ? 0 : Math.max(TRACE_MM, roundedMm),
    intensity: r2(report.precipitation.intensity),
  };
  report.humidity = r2(report.humidity);
  report.cloudCover = r2(report.cloudCover);
  report.wind = { speedKph: Math.round(report.wind.speedKph), directionDeg: Math.round(report.wind.directionDeg) % 360 };
  report.visibilityKm = r1(report.visibilityKm);

  // 5. descriptors (after patch + rounding so words match numbers)
  report.descriptors = {
    temperature: explicitDescriptors?.temperature ?? bandLabel(bands.temperature, report.temperature.mean),
    precipitation: explicitDescriptors?.precipitation ?? (report.precipitation.type === "none" ? bands.precipitation[0]?.label ?? "dry" : bandLabel(bands.precipitation, report.precipitation.amountMm)),
    wind: explicitDescriptors?.wind ?? bandLabel(bands.wind, report.wind.speedKph),
    sky: explicitDescriptors?.sky ?? bandLabel(bands.sky, report.cloudCover),
  };
  return report;
}

/** Deep-merge a patch over a report. Unpatched fields stay generated. */
function applyPatch(report               , patch               )                {
  const out                = {
    ...report,
    temperature: { ...report.temperature, ...strip(patch.temperature) },
    precipitation: { ...report.precipitation, ...strip(patch.precipitation) },
    wind: { ...report.wind, ...strip(patch.wind) },
    conditions: [...report.conditions, ...(patch.conditions ?? [])],
    overridden: true,
  };
  if (patch.humidity !== undefined) out.humidity = patch.humidity;
  if (patch.cloudCover !== undefined) out.cloudCover = patch.cloudCover;
  if (patch.visibilityKm !== undefined) out.visibilityKm = patch.visibilityKm;
  // keep precipitation consistent: patched amount with no type → infer; patched type none → zero amount
  if (patch.precipitation) {
    if (patch.precipitation.type === "none") out.precipitation = { ...out.precipitation, type: "none", amountMm: 0, intensity: 0 };
    else if (patch.precipitation.amountMm !== undefined && patch.precipitation.intensity === undefined) out.precipitation.intensity = intensityFromMm(patch.precipitation.amountMm);
    if (out.precipitation.type === "none" && out.precipitation.amountMm > 0) out.precipitation.type = "rain";
  }
  return out;
}

function strip                  (o               )             {
  if (!o) return {};
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))              ;
}

// ---------------------------------------------------------------------------
// Human text
// ---------------------------------------------------------------------------
const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
function compassPoint(deg        )         {
  return COMPASS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16] ;
}

/** Typeset a number/formatted string with a real minus sign (U+2212) instead of a hyphen-minus. */
function withMinus(x                 )         {
  return String(x).replace(/^-/, "−");
}

/**
 * Append `tail` to `head` unless every word of `tail` is already in `head`
 * (case-insensitive, whitespace-delimited): ("steady", "rain") → "steady rain",
 * ("heavy rain", "rain") → "heavy rain", ("drizzle", "drizzle") → "drizzle".
 * Used wherever an intensity word and a precipitation type are joined, since a
 * user-editable band label may already name the type.
 */
function joinDistinctWords(head        , tail        )         {
  const have = new Set(head.toLowerCase().split(/\s+/).filter(Boolean));
  const words = tail.split(/\s+/).filter(Boolean);
  if (words.length > 0 && words.every((w) => have.has(w.toLowerCase()))) return head;
  return `${head} ${tail}`;
}

function describe(r               , style                    = "short")         {
  const d = r.descriptors;
  const precip = r.precipitation.type === "none" ? d.precipitation : joinDistinctWords(d.precipitation, r.precipitation.type);
  const wind = r.wind.speedKph === 0 ? "calm" : `${d.wind} from the ${compassPoint(r.wind.directionDeg)}`;
  const extras = r.conditions.filter((c) => c !== "fog").join(", ");
  if (style === "short") {
    const parts = [cap(d.temperature), precip, wind, d.sky];
    if (r.conditions.includes("fog")) parts.push("fog");
    return `${parts.join(", ")}. ${withMinus(r.temperature.low)} to ${withMinus(r.temperature.high)} °C${extras ? ` [${extras}]` : ""}.`;
  }
  const sky = r.conditions.includes("fog") ? "Fog hangs in the air" : `The sky is ${d.sky}`;
  const p =
    r.precipitation.type === "none"
      ? "and it stays dry"
      : `with ${precip}${r.precipitation.active === true ? " falling now" : r.precipitation.active === false ? " expected at some point" : ""} (${r.precipitation.amountMm} mm)`;
  const w = r.wind.speedKph === 0 ? "The air is still." : `A ${d.wind} wind blows from the ${compassPoint(r.wind.directionDeg)} at ${r.wind.speedKph} km/h.`;
  const t = r.temperature.current !== undefined ? `It is ${withMinus(r.temperature.current)} °C now; ` : "";
  return `${t}A ${d.temperature} day, ${withMinus(r.temperature.low)} to ${withMinus(r.temperature.high)} °C. ${sky}, ${p}. ${w}${extras ? ` Conditions: ${extras}.` : ""}`;
}

function cap(s        )         {
  return s ? s[0] .toUpperCase() + s.slice(1) : s;
}

/** Convenience for the API: a builder bound to a seed/provenance/bands/overrides. */
class ReportBuilder {
  constructor(cfg                     ) { this.cfg = cfg;}
  build(rec             , zoneId        , hour         )                {
    return buildReport(rec, zoneId, this.cfg, hour);
  }
}

/** Exposed for tests: window membership. */
const _internal = { inWindow, DrawStream };

exports.DEFAULT_BANDS=DEFAULT_BANDS;
exports.bandLabel=bandLabel;
exports.HEURISTIC=HEURISTIC;
exports.intensityFromMm=intensityFromMm;
exports.diurnalTemperature=diurnalTemperature;
exports.precipitationWindow=precipitationWindow;
exports.visibilityKm=visibilityKm;
exports.overrideKey=overrideKey;
exports.buildReport=buildReport;
exports.applyPatch=applyPatch;
exports.compassPoint=compassPoint;
exports.withMinus=withMinus;
exports.joinDistinctWords=joinDistinctWords;
exports.describe=describe;
exports.ReportBuilder=ReportBuilder;
exports._internal=_internal;
},
"vendor/wadjet/core/rng":function(module,exports,__require){
/**
 * Wadjet frozen RNG substrate.
 *
 * THIS FILE IS FROZEN. Its behaviour is part of the plugin's public promise
 * ("same seed → same weather, forever, on every machine"). Any change to the
 * numeric output of any exported function is a breaking change to every
 * existing world and MUST be shipped as a new RNG_VERSION with a new file,
 * never as an edit here. The golden-master suite (test/golden/) exists to
 * make accidental drift fail the build.
 *
 * Design (DESIGN-v1.md §5):
 *  - Every random draw is a pure function of a string key. No sequential
 *    stream exists anywhere; "yesterday" never influences today's noise.
 *  - A key is `seed ␟ zoneId ␟ dayOrdinal ␟ drawName`, and a DrawStream
 *    appends a draw index for algorithms that need several uniforms.
 *  - No dependencies. Only integer ops (Math.imul, >>>), which are exact in
 *    every JS engine, feed the hash. Floating point enters only at the final
 *    uniform → sample step.
 *
 * Cross-engine note: Math.log / Math.sqrt / Math.cos may differ in the last
 * ulp between engines. Hash and uniform outputs are integer-exact; sampled
 * values (normal, gamma) are compared in golden tests at 1e-12 relative
 * tolerance, and all user-visible report fields are rounded (0.1 °C, 0.1 mm)
 * so ulp noise cannot surface except at a rounding boundary.
 */

const RNG_VERSION = "wadjet-rng/1"         ;

/** Unit separator — cannot appear in any sane seed/zone id, keeps keys unambiguous. */
const SEP = String.fromCharCode(0x1f); // U+001F unit separator

// ---------------------------------------------------------------------------
// MurmurHash3 x86_32 over UTF-16 code units (two code units per 32-bit block).
// Standard constants; the "body" iterates code units rather than bytes, which
// is a deliberate, documented deviation that keeps us independent of any
// TextEncoder behaviour.
// ---------------------------------------------------------------------------
function hash32(key        , seed         = 0)         {
  let h = seed >>> 0;
  const c1 = 0xcc9e2d51;
  const c2 = 0x1b873593;
  const len = key.length;
  const nblocks = len >>> 1;

  for (let i = 0; i < nblocks; i++) {
    let k = (key.charCodeAt(2 * i) | (key.charCodeAt(2 * i + 1) << 16)) >>> 0;
    k = Math.imul(k, c1);
    k = (k << 15) | (k >>> 17);
    k = Math.imul(k, c2);
    h ^= k;
    h = (h << 13) | (h >>> 19);
    h = (Math.imul(h, 5) + 0xe6546b64) >>> 0;
  }

  if (len & 1) {
    let k = key.charCodeAt(len - 1) >>> 0;
    k = Math.imul(k, c1);
    k = (k << 15) | (k >>> 17);
    k = Math.imul(k, c2);
    h ^= k;
  }

  // length in code units, as the tail mix
  h ^= len;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

const SEED_HI = 0x9e3779b1; // golden-ratio derived, arbitrary but frozen
const SEED_LO = 0x85ebca77;

/** 53-bit integer in [0, 2^53) from two independent 32-bit hashes. Exact in IEEE doubles. */
function hash53(key        )         {
  const hi = hash32(key, SEED_HI) >>> 11; // 21 bits
  const lo = hash32(key, SEED_LO); // 32 bits
  return hi * 4294967296 + lo; // hi * 2^32 + lo  <  2^53
}

const TWO_POW_53 = 9007199254740992;

/** Uniform in [0, 1) with full 53-bit resolution. */
function uniform(key        )         {
  return hash53(key) / TWO_POW_53;
}

/** Build the canonical key for a draw. `day` must be an integer. */
function drawKey(seed        , zoneId        , day        , name        )         {
  if (!Number.isInteger(day)) throw new RangeError(`drawKey: day must be an integer, got ${day}`);
  return `${seed}${SEP}${zoneId}${SEP}${day}${SEP}${name}`;
}

/**
 * An indexed sequence of uniforms under one key. Algorithms that need more
 * than one uniform (Box–Muller, Marsaglia–Tsang rejection) consume from here.
 * Two streams with the same key are identical; index i of one never depends
 * on how many draws happened elsewhere.
 */
class DrawStream {
          i = 0;
  constructor(key        ) { this.key = key;}

  /** Uniform in [0, 1). */
  next()         {
    return uniform(`${this.key}${SEP}${this.i++}`);
  }

  /** Uniform in (0, 1] — safe for log(). */
  nextOpen()         {
    return 1 - this.next();
  }

  /** How many uniforms have been consumed (diagnostics / golden tests). */
  get consumed()         {
    return this.i;
  }
}

// ---------------------------------------------------------------------------
// Samplers. Each is a deterministic function of the stream's key and the
// order of calls. Never reorder draws inside these.
// ---------------------------------------------------------------------------

/** Standard normal via Box–Muller (one output per two uniforms; the second is discarded). */
function normal(s            )         {
  const u1 = s.nextOpen();
  const u2 = s.next();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Gamma(shape, scale) via Marsaglia & Tsang (2000). For shape < 1 uses the
 * standard boost: Gamma(shape+1) · U^(1/shape).
 */
function gamma(s            , shape        , scale         = 1)         {
  if (!(shape > 0) || !(scale > 0)) throw new RangeError(`gamma: shape and scale must be > 0 (got ${shape}, ${scale})`);
  if (shape < 1) {
    const g = gamma(s, shape + 1, 1);
    const u = s.nextOpen();
    return g * Math.pow(u, 1 / shape) * scale;
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x        ;
    let v        ;
    do {
      x = normal(s);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = s.nextOpen();
    const x2 = x * x;
    if (u < 1 - 0.0331 * x2 * x2) return d * v * scale;
    if (Math.log(u) < 0.5 * x2 + d * (1 - v + Math.log(v))) return d * v * scale;
  }
}

/** Bernoulli(p). p is clamped to [0, 1]. */
function bernoulli(s            , p        )          {
  const q = p <= 0 ? 0 : p >= 1 ? 1 : p;
  return s.next() < q;
}

/**
 * Geometric duration in days, ≥ 1, with the given mean (mean ≥ 1).
 * P(k) = (1-p)^(k-1) p with p = 1/mean. Inverse-CDF on one uniform.
 */
function geometricDuration(s            , meanDays        )         {
  if (!(meanDays >= 1)) throw new RangeError(`geometricDuration: mean must be ≥ 1 (got ${meanDays})`);
  if (meanDays === 1) {
    s.next(); // consume for stream-shape stability
    return 1;
  }
  const p = 1 / meanDays;
  const u = s.nextOpen();
  return 1 + Math.floor(Math.log(u) / Math.log(1 - p));
}

/** Pick an index by weight. Weights need not sum to 1; non-positive weights are ignored. */
function weightedIndex(s            , weights                   )         {
  let total = 0;
  for (const w of weights) if (w > 0) total += w;
  if (total <= 0) throw new RangeError("weightedIndex: no positive weights");
  let r = s.next() * total;
  for (let i = 0; i < weights.length; i++) {
    const w = weights[i] ?? 0;
    if (w <= 0) continue;
    if (r < w) return i;
    r -= w;
  }
  // floating-point edge: return last positive index
  for (let i = weights.length - 1; i >= 0; i--) if ((weights[i] ?? 0) > 0) return i;
  return 0;
}

exports.RNG_VERSION=RNG_VERSION;
exports.hash32=hash32;
exports.hash53=hash53;
exports.uniform=uniform;
exports.drawKey=drawKey;
exports.DrawStream=DrawStream;
exports.normal=normal;
exports.gamma=gamma;
exports.bernoulli=bernoulli;
exports.geometricDuration=geometricDuration;
exports.weightedIndex=weightedIndex;
},
"vendor/wadjet/core/types":function(module,exports,__require){
/**
 * Core data contracts (DESIGN-v1.md §2). No Obsidian imports here.
 */

/** A point on the annual cycle. `at` is yearPhase in [0, 1). */
                           
             
                
 

/** Single-harmonic seasonal curve: mean + amplitude * cos(2π (t - phase)). `phase` is REQUIRED. */
                           
               
                    
                
 

/** Every numeric climate parameter is a Curve. */
                                                   

                                    
                      
              
                        
                      
                                                             
                
                                                                      
                      
                                                                        
                      
                                                                             
            
                                                                         
                 
                                                   
                
                                                                                                
                            
 

                                      
                               
             
                               
             
                                              
               
                               
               
                                         
                        
 

                              
             
             
             
 

                             
                  
               
                
                 
                                                            
                   
                                               
                         
                                         
                      
                                    
                      
 

                                
                                 
                                     
                        
                     
                   
 

                          
                                                                                                                               
                                                       
                                                  
                                                 
                                                              
     
                                                                                                      
                    
     
                                                                                   
                                                                      
                                                                          
                                                                             
     
                                     
  

// ---------------------------------------------------------------------------
// Modifier vocabulary (DESIGN-v1.md §3) — a CLOSED set of predicates and ops.
// ---------------------------------------------------------------------------

                       
                        
                        
                      
                                                       
                                   
                                   
                   
                      
                       

                            
                                                                          
                            
                           
                           
 

/**
 * A mod-matrix gate (PLAN §0 D7, §2.4, D19). `source` is always a TAG — never a
 * moon. A gate RESTRICTS the modifier to its source: on a day carrying the tag
 * it contributes ×1, and on every other day it contributes ×(1 − amount). Gates
 * multiply, so a modifier with two gates runs whole only where BOTH tags are on
 * the day; a hard gate outside its source mutes the modifier without silencing
 * its tag.
 *
 * `amount` is the gate's STRENGTH, in [0, 1] (validation rejects the rest), so a
 * gate can only take a device down from the magnitude its author wrote.
 */
                          
                 
                                                                                          
                 
 

                           
             
                                                                                                     
                              
                   
                    
                      
               
                                                                                       
                    
                                                                         
                   
     
                                                                         
                                                                                
                                                                               
                                                                                
                                                                            
                                            
     
                  
 

/** What a time adapter provides per day; the generator and predicates read only this. */
/**
 * A span of the world's history (era timeline, world-level). Years are the
 * calendar's own year numbers; `from` and `to` are both inclusive, `to`
 * omitted means "until the end of time". Every day inside the span carries the
 * tag `era:<name>`; `apply` (daily-stage ops) is applied to every zone on
 * those days.
 */
                      
               
               
              
                       
                                                                                         
                    
 

                          
                    
                     
                                                                                                                            
                
                                                 
                  
 

                         
             
                 
                           
                       
 

                                                         

/** Metadata used by Tier A nearest-preset matching. */
                               
                   
                   
                         
                         
                                                              
                 
 

                               
                  
              
                  
                 
                      
     
                                                                          
                                                                                
                                                                                
                                                                   
     
                
                  
                   
                    
                     
                        
                                                                                                   
                                                                                           
 

                            
                   
                   
                                                                                                                           
                          
                         
 

/** A value that moves over the world's years, applied as a daily-stage op on a curve parameter (PLAN.md §2, D6). */
                                 
             
                                              
                
                         
                                                                                                          
                                  
                                      
                    
 

/** What a worldbuilder authors (DESIGN-v1.md §2). Tier C (`climate`) is the stored state. */
                              
             
               
                   
                        
                                                                           
                         
                    
                        
                                        
                                
                                                                                                                                        
                        
 

/** A shipped preset. Copied into a zone on selection (never referenced at runtime). */
                         
                   
             
               
                    
                      
                                                                                                            
                         
                         
                    
                       
                                                               
                      
 

/** Tag prefix every era day carries (`era:<name>`). Lives here, a leaf, so rule and era modules can both read it without importing each other. */
const ERA_TAG_PREFIX = "era:";

exports.ERA_TAG_PREFIX=ERA_TAG_PREFIX;
},
"vendor/wadjet/core/version":function(module,exports,__require){
/**
 * Version strings that appear in WeatherReport.provenance (DESIGN-v1.md §6).
 *
 * - RNG_VERSION lives in rng.ts and is frozen with it.
 * - GENERATOR_VERSION changes whenever generator *math* changes. A build ships
 *   the current generator plus the one before it (PREVIOUS_GENERATOR_VERSION),
 *   the latter only so a world can be upgraded on its own terms (SESHAT-v0
 *   §17, ruling R1). Each world records the version it last accepted, and a
 *   change is shown to the user until acknowledged, never silent.
 * - SCHEMA_VERSION is the WeatherReport shape. 0 until alpha ships.
 */
exports.RNG_VERSION = __require("vendor/wadjet/core/rng").RNG_VERSION;
const GENERATOR_VERSION = "wadjet-gen/0.0.4"         ;
/** The generator before GENERATOR_VERSION: a world stamped with it keeps running it until upgraded (§17 R2). */
const PREVIOUS_GENERATOR_VERSION = "wadjet-gen/0.0.3"         ;
const SCHEMA_VERSION = 0         ;

/**
 * Which generator a world runs. Per instance (createGenerator, ModifierEngine,
 * InternalCalendar, World, the Studio audition), never a module global: a
 * freeze runs both modes in one process (§17.5 item 4).
 */
                                                   

/** The mode a world stamped `storedVersion` runs: exactly PREVIOUS_GENERATOR_VERSION gives "previous", anything else "current" (§17 R2). */
function modeFor(storedVersion                    )                {
  return storedVersion === PREVIOUS_GENERATOR_VERSION ? "previous" : "current";
}

/** The version string a mode stamps in provenance.generatorVersion. */
function generatorVersionOf(mode               )         {
  return mode === "previous" ? PREVIOUS_GENERATOR_VERSION : GENERATOR_VERSION;
}

exports.GENERATOR_VERSION=GENERATOR_VERSION;
exports.PREVIOUS_GENERATOR_VERSION=PREVIOUS_GENERATOR_VERSION;
exports.SCHEMA_VERSION=SCHEMA_VERSION;
exports.modeFor=modeFor;
exports.generatorVersionOf=generatorVersionOf;
},
"vendor/wadjet/seshat/phase":function(module,exports,__require){
/** Wrap any number into [0, 1). The one wrap (curve.ts and the moon fallback read it; it is the form InternalCalendar always used): 1 − ε rounding up to 1 maps to 0. */
function wrap(x        )         {
  const r = x - Math.floor(x);
  return r === 1 ? 0 : r;
}

exports.wrap=wrap;
},
"profiles":function(module,exports,__require){
/* Profils OWD v2 : réglages de conception pour Aurai, inspirés de Wadjet.
 * Valeurs de fond au centre des quatre saisons ; interpolation annuelle.
 * Les références décrivent le terrain du jeu, pas les chiffres météorologiques.
 * Chaque saison expose aussi sa fréquence humide théorique et son volume moyen.
 * Régime normal : f = pwd / (1 - pww + pwd) ; moyenne humide = shape * scale.
 * Le vent est régional en terrain ouvert : aucun abri local de sous-bois.
 * Les directions Ouest/Sud-Ouest sont une convention commune explicitée.
 * Ces profils fournissent les conditions ; les modificateurs OWD vivent dans phenomena.js. */
'use strict';
module.exports={
  "chersonese": {
    "id": "chersonese",
    "name": "Chersonèse",
    "version": 2,
    "source": {
      "project": "U+13080 Weather",
      "commit": "5a7bead4a10f4d624f5ee59c4df7adc767c9d20b",
      "preset": "atlantic-green",
      "license": "MIT",
      "usage": "Inspiration structurelle seulement ; toutes les valeurs saisonnières ci-dessous sont des réglages OWD, pas les observations de la station terrestre."
    },
    "adaptation": {
      "terrain": "Côte montagneuse",
      "rationale": "Façade côtière et relief montagneux : humidité maritime, vents présents et automne humide. Été moins arrosé sans devenir aride.",
      "references": [
        "https://outward.wiki.gg/wiki/Chersonese"
      ],
      "calibration": "Valeurs de fond aux centres des saisons ; interpolation annuelle continue. Les régimes humide/sec et les tirages font varier les résultats réels.",
      "prevailingWindAssumption": "Flux dominant Ouest/Sud-Ouest commun aux trois régions : convention de conception OWD, pas une donnée canonique mesurée.",
      "temperaturePolicy": "Courbes Monde conservées comme référence ; modificateurs de phénomènes ajoutés par Monde."
    },
    "seasons": [
      {
        "season": "Printemps",
        "at": 0.125,
        "values": {
          "precipitation.pww": 0.62,
          "precipitation.pwd": 0.2751724137931034,
          "precipitation.shape": 0.9,
          "precipitation.scale": 5.555555555555555,
          "humidity.dry": 0.72,
          "humidity.wet": 0.9,
          "cloud.dry": 0.45,
          "cloud.wet": 0.88,
          "wind.speed": 17,
          "wind.speedSd": 7,
          "wind.direction": 250,
          "wind.directionSpread": 70,
          "wind.calmFraction": 0.08
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.42,
          "precipitationMeanMmPerWetDay": 5
        }
      },
      {
        "season": "Été",
        "at": 0.375,
        "values": {
          "precipitation.pww": 0.45,
          "precipitation.pwd": 0.18333333333333335,
          "precipitation.shape": 0.7,
          "precipitation.scale": 5.714285714285714,
          "humidity.dry": 0.62,
          "humidity.wet": 0.85,
          "cloud.dry": 0.25,
          "cloud.wet": 0.78,
          "wind.speed": 13,
          "wind.speedSd": 6,
          "wind.direction": 260,
          "wind.directionSpread": 85,
          "wind.calmFraction": 0.12
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.25,
          "precipitationMeanMmPerWetDay": 4
        }
      },
      {
        "season": "Automne",
        "at": 0.625,
        "values": {
          "precipitation.pww": 0.68,
          "precipitation.pwd": 0.2953846153846153,
          "precipitation.shape": 0.85,
          "precipitation.scale": 8.23529411764706,
          "humidity.dry": 0.76,
          "humidity.wet": 0.93,
          "cloud.dry": 0.53,
          "cloud.wet": 0.92,
          "wind.speed": 18,
          "wind.speedSd": 8,
          "wind.direction": 245,
          "wind.directionSpread": 65,
          "wind.calmFraction": 0.07
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.48,
          "precipitationMeanMmPerWetDay": 7
        }
      },
      {
        "season": "Hiver",
        "at": 0.875,
        "values": {
          "precipitation.pww": 0.68,
          "precipitation.pwd": 0.31999999999999995,
          "precipitation.shape": 1,
          "precipitation.scale": 5.0,
          "humidity.dry": 0.78,
          "humidity.wet": 0.94,
          "cloud.dry": 0.62,
          "cloud.wet": 0.94,
          "wind.speed": 19,
          "wind.speedSd": 8,
          "wind.direction": 250,
          "wind.directionSpread": 65,
          "wind.calmFraction": 0.06
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.5,
          "precipitationMeanMmPerWetDay": 5
        }
      }
    ],
    "humiditySd": 0.08,
    "cloudSd": 0.12,
    "windWetScale": 1.25,
    "hourly": {
      "humidityCycle": 0.07,
      "humidityNoise": 0.035,
      "cloudNoise": 0.08,
      "windNoise": 0.3,
      "windDayIncrease": 0.12,
      "directionNoiseDeg": 18
    },
    "regimes": [
      {
        "id": "normal",
        "weight": 0.7,
        "meanDurationDays": 12
      },
      {
        "id": "wet-spell",
        "weight": 0.15,
        "meanDurationDays": 6,
        "apply": [
          {
            "param": "precipitation.pww",
            "op": "scale",
            "value": 1.25
          },
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 1.6
          }
        ]
      },
      {
        "id": "dry-spell",
        "weight": 0.15,
        "meanDurationDays": 9,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.4
          }
        ]
      }
    ]
  },
  "enmerkar": {
    "id": "enmerkar",
    "name": "Enmerkar",
    "version": 2,
    "source": {
      "project": "U+13080 Weather",
      "commit": "5a7bead4a10f4d624f5ee59c4df7adc767c9d20b",
      "preset": "birch-heartland",
      "license": "MIT",
      "usage": "Inspiration structurelle seulement ; toutes les valeurs saisonnières ci-dessous sont des réglages OWD, pas les observations de la station terrestre."
    },
    "adaptation": {
      "terrain": "Forêt intérieure vallonnée et montagneuse",
      "rationale": "À l’intérieur, à l’est/sud-est de Chersonèse : pluies dans toutes les saisons, été moins humide mais avec des averses plus abondantes. Vent régional modérément réduit ; ni abri total de canopée ni brume ancestrale.",
      "references": [
        "https://outward.wiki.gg/wiki/Enmerkar_Forest"
      ],
      "calibration": "Valeurs de fond aux centres des saisons ; interpolation annuelle continue. Les régimes humide/sec et les tirages font varier les résultats réels.",
      "prevailingWindAssumption": "Flux dominant Ouest/Sud-Ouest commun aux trois régions : convention de conception OWD, pas une donnée canonique mesurée.",
      "temperaturePolicy": "Courbes Monde conservées comme référence ; modificateurs de phénomènes ajoutés par Monde."
    },
    "seasons": [
      {
        "season": "Printemps",
        "at": 0.125,
        "values": {
          "precipitation.pww": 0.58,
          "precipitation.pwd": 0.2574193548387097,
          "precipitation.shape": 0.85,
          "precipitation.scale": 5.294117647058823,
          "humidity.dry": 0.68,
          "humidity.wet": 0.88,
          "cloud.dry": 0.4,
          "cloud.wet": 0.86,
          "wind.speed": 14,
          "wind.speedSd": 6,
          "wind.direction": 250,
          "wind.directionSpread": 85,
          "wind.calmFraction": 0.13
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.38,
          "precipitationMeanMmPerWetDay": 4.5
        }
      },
      {
        "season": "Été",
        "at": 0.375,
        "values": {
          "precipitation.pww": 0.5,
          "precipitation.pwd": 0.2142857142857143,
          "precipitation.shape": 0.65,
          "precipitation.scale": 9.23076923076923,
          "humidity.dry": 0.58,
          "humidity.wet": 0.84,
          "cloud.dry": 0.28,
          "cloud.wet": 0.8,
          "wind.speed": 12,
          "wind.speedSd": 6,
          "wind.direction": 260,
          "wind.directionSpread": 95,
          "wind.calmFraction": 0.17
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.3,
          "precipitationMeanMmPerWetDay": 6
        }
      },
      {
        "season": "Automne",
        "at": 0.625,
        "values": {
          "precipitation.pww": 0.62,
          "precipitation.pwd": 0.2751724137931034,
          "precipitation.shape": 0.85,
          "precipitation.scale": 6.470588235294118,
          "humidity.dry": 0.75,
          "humidity.wet": 0.92,
          "cloud.dry": 0.5,
          "cloud.wet": 0.9,
          "wind.speed": 15,
          "wind.speedSd": 7,
          "wind.direction": 245,
          "wind.directionSpread": 80,
          "wind.calmFraction": 0.12
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.42,
          "precipitationMeanMmPerWetDay": 5.5
        }
      },
      {
        "season": "Hiver",
        "at": 0.875,
        "values": {
          "precipitation.pww": 0.6,
          "precipitation.pwd": 0.2666666666666667,
          "precipitation.shape": 1,
          "precipitation.scale": 3.5,
          "humidity.dry": 0.79,
          "humidity.wet": 0.94,
          "cloud.dry": 0.56,
          "cloud.wet": 0.92,
          "wind.speed": 15,
          "wind.speedSd": 7,
          "wind.direction": 250,
          "wind.directionSpread": 80,
          "wind.calmFraction": 0.12
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.4,
          "precipitationMeanMmPerWetDay": 3.5
        }
      }
    ],
    "humiditySd": 0.08,
    "cloudSd": 0.12,
    "windWetScale": 1.25,
    "hourly": {
      "humidityCycle": 0.1,
      "humidityNoise": 0.04,
      "cloudNoise": 0.09,
      "windNoise": 0.35,
      "windDayIncrease": 0.16,
      "directionNoiseDeg": 22
    },
    "regimes": [
      {
        "id": "normal",
        "weight": 0.7,
        "meanDurationDays": 12
      },
      {
        "id": "wet-spell",
        "weight": 0.15,
        "meanDurationDays": 6,
        "apply": [
          {
            "param": "precipitation.pww",
            "op": "scale",
            "value": 1.25
          },
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 1.6
          }
        ]
      },
      {
        "id": "dry-spell",
        "weight": 0.15,
        "meanDurationDays": 9,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.4
          }
        ]
      }
    ]
  },
  "plateau-antique": {
    "id": "plateau-antique",
    "name": "Plateau antique",
    "version": 2,
    "source": {
      "project": "U+13080 Weather",
      "commit": "5a7bead4a10f4d624f5ee59c4df7adc767c9d20b",
      "preset": "atlantic-green",
      "license": "MIT",
      "usage": "Inspiration structurelle seulement ; toutes les valeurs saisonnières ci-dessous sont des réglages OWD, pas les observations de la station terrestre."
    },
    "adaptation": {
      "terrain": "Plateau tempéré exposé",
      "rationale": "Même famille climatique que Chersonèse ; relief de plateau retenu par le JDR : vent plus soutenu, calmes plus rares, nuages et précipitations fréquents en automne/hiver. Aucune ombre pluviométrique supposée, aucune altitude chiffrée inventée.",
      "references": [
        "https://outward.wiki.gg/wiki/Antique_Plateau"
      ],
      "calibration": "Valeurs de fond aux centres des saisons ; interpolation annuelle continue. Les régimes humide/sec et les tirages font varier les résultats réels.",
      "prevailingWindAssumption": "Flux dominant Ouest/Sud-Ouest commun aux trois régions : convention de conception OWD, pas une donnée canonique mesurée.",
      "temperaturePolicy": "Courbes Monde conservées comme référence ; modificateurs de phénomènes ajoutés par Monde."
    },
    "seasons": [
      {
        "season": "Printemps",
        "at": 0.125,
        "values": {
          "precipitation.pww": 0.65,
          "precipitation.pwd": 0.27499999999999997,
          "precipitation.shape": 0.9,
          "precipitation.scale": 6.111111111111111,
          "humidity.dry": 0.66,
          "humidity.wet": 0.9,
          "cloud.dry": 0.48,
          "cloud.wet": 0.9,
          "wind.speed": 21,
          "wind.speedSd": 8,
          "wind.direction": 250,
          "wind.directionSpread": 65,
          "wind.calmFraction": 0.04
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.44,
          "precipitationMeanMmPerWetDay": 5.5
        }
      },
      {
        "season": "Été",
        "at": 0.375,
        "values": {
          "precipitation.pww": 0.5,
          "precipitation.pwd": 0.19444444444444448,
          "precipitation.shape": 0.7,
          "precipitation.scale": 7.142857142857143,
          "humidity.dry": 0.55,
          "humidity.wet": 0.85,
          "cloud.dry": 0.3,
          "cloud.wet": 0.83,
          "wind.speed": 17,
          "wind.speedSd": 7,
          "wind.direction": 260,
          "wind.directionSpread": 80,
          "wind.calmFraction": 0.06
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.28,
          "precipitationMeanMmPerWetDay": 5
        }
      },
      {
        "season": "Automne",
        "at": 0.625,
        "values": {
          "precipitation.pww": 0.7,
          "precipitation.pwd": 0.30000000000000004,
          "precipitation.shape": 0.9,
          "precipitation.scale": 7.777777777777778,
          "humidity.dry": 0.73,
          "humidity.wet": 0.94,
          "cloud.dry": 0.58,
          "cloud.wet": 0.95,
          "wind.speed": 23,
          "wind.speedSd": 9,
          "wind.direction": 245,
          "wind.directionSpread": 60,
          "wind.calmFraction": 0.03
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.5,
          "precipitationMeanMmPerWetDay": 7
        }
      },
      {
        "season": "Hiver",
        "at": 0.875,
        "values": {
          "precipitation.pww": 0.7,
          "precipitation.pwd": 0.32500000000000007,
          "precipitation.shape": 1,
          "precipitation.scale": 5.0,
          "humidity.dry": 0.76,
          "humidity.wet": 0.95,
          "cloud.dry": 0.66,
          "cloud.wet": 0.96,
          "wind.speed": 24,
          "wind.speedSd": 9,
          "wind.direction": 250,
          "wind.directionSpread": 60,
          "wind.calmFraction": 0.03
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.52,
          "precipitationMeanMmPerWetDay": 5
        }
      }
    ],
    "humiditySd": 0.08,
    "cloudSd": 0.12,
    "windWetScale": 1.25,
    "hourly": {
      "humidityCycle": 0.09,
      "humidityNoise": 0.04,
      "cloudNoise": 0.1,
      "windNoise": 0.35,
      "windDayIncrease": 0.14,
      "directionNoiseDeg": 20
    },
    "regimes": [
      {
        "id": "normal",
        "weight": 0.7,
        "meanDurationDays": 12
      },
      {
        "id": "wet-spell",
        "weight": 0.15,
        "meanDurationDays": 6,
        "apply": [
          {
            "param": "precipitation.pww",
            "op": "scale",
            "value": 1.25
          },
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 1.6
          }
        ]
      },
      {
        "id": "dry-spell",
        "weight": 0.15,
        "meanDurationDays": 9,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.4
          }
        ]
      }
    ]
  },
  "abrassar": {
    "id": "abrassar",
    "name": "Abrassar",
    "version": 2,
    "source": {
      "project": "U+13080 Weather",
      "commit": "5a7bead4a10f4d624f5ee59c4df7adc767c9d20b",
      "preset": "owd-desert",
      "license": "MIT",
      "usage": "Réglages propres à OWD, selon les mêmes paramètres que les autres régions."
    },
    "adaptation": {
      "terrain": "Désert aride",
      "rationale": "Pluie rare, sécheresse persistante, amplitudes thermiques importantes et épisodes de vent fort.",
      "references": [
        "https://outward.wiki.gg/wiki/Abrassar"
      ],
      "calibration": "Valeurs de fond validées aux centres des saisons. Les épisodes de rafales permettent les tempêtes violentes sans changer les moyennes de référence.",
      "prevailingWindAssumption": "Ouest/Sud-Ouest, convention OWD.",
      "temperaturePolicy": "Courbes spécifiques à Abrassar dans Monde ; modificateurs météo communs."
    },
    "seasons": [
      {
        "season": "Printemps",
        "at": 0.125,
        "values": {
          "precipitation.pww": 0.16,
          "precipitation.pwd": 0.025979381443298966,
          "precipitation.shape": 0.75,
          "precipitation.scale": 5.333333333333333,
          "humidity.dry": 0.18,
          "humidity.wet": 0.55,
          "cloud.dry": 0.1,
          "cloud.wet": 0.8,
          "wind.speed": 24,
          "wind.speedSd": 10,
          "wind.direction": 250,
          "wind.directionSpread": 75,
          "wind.calmFraction": 0.08
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.03,
          "precipitationMeanMmPerWetDay": 4
        }
      },
      {
        "season": "Été",
        "at": 0.375,
        "values": {
          "precipitation.pww": 0.09,
          "precipitation.pwd": 0.009191919191919192,
          "precipitation.shape": 0.65,
          "precipitation.scale": 10.769230769230768,
          "humidity.dry": 0.12,
          "humidity.wet": 0.48,
          "cloud.dry": 0.05,
          "cloud.wet": 0.75,
          "wind.speed": 20,
          "wind.speedSd": 9,
          "wind.direction": 250,
          "wind.directionSpread": 75,
          "wind.calmFraction": 0.1
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.01,
          "precipitationMeanMmPerWetDay": 7
        }
      },
      {
        "season": "Automne",
        "at": 0.625,
        "values": {
          "precipitation.pww": 0.2,
          "precipitation.pwd": 0.03333333333333333,
          "precipitation.shape": 0.75,
          "precipitation.scale": 6.666666666666667,
          "humidity.dry": 0.2,
          "humidity.wet": 0.6,
          "cloud.dry": 0.12,
          "cloud.wet": 0.82,
          "wind.speed": 18,
          "wind.speedSd": 8,
          "wind.direction": 250,
          "wind.directionSpread": 75,
          "wind.calmFraction": 0.12
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.04,
          "precipitationMeanMmPerWetDay": 5
        }
      },
      {
        "season": "Hiver",
        "at": 0.875,
        "values": {
          "precipitation.pww": 0.25,
          "precipitation.pwd": 0.05645161290322582,
          "precipitation.shape": 0.85,
          "precipitation.scale": 3.5294117647058822,
          "humidity.dry": 0.27,
          "humidity.wet": 0.68,
          "cloud.dry": 0.15,
          "cloud.wet": 0.83,
          "wind.speed": 15,
          "wind.speedSd": 7,
          "wind.direction": 250,
          "wind.directionSpread": 75,
          "wind.calmFraction": 0.14
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.07,
          "precipitationMeanMmPerWetDay": 3
        }
      }
    ],
    "humiditySd": 0.045,
    "cloudSd": 0.07,
    "windWetScale": 1.15,
    "hourly": {
      "humidityCycle": 0.045,
      "humidityNoise": 0.025,
      "cloudNoise": 0.045,
      "windNoise": 0.35,
      "windDayIncrease": 0.16,
      "directionNoiseDeg": 18
    },
    "regimes": [
      {
        "id": "normal",
        "weight": 0.73,
        "meanDurationDays": 10
      },
      {
        "id": "wet-spell",
        "weight": 0.08,
        "meanDurationDays": 3,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 1.8
          },
          {
            "param": "precipitation.pww",
            "op": "scale",
            "value": 1.2
          }
        ]
      },
      {
        "id": "dry-spell",
        "weight": 0.15,
        "meanDurationDays": 12,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.35
          }
        ]
      },
      {
        "id": "dry-gale",
        "weight": 0.04,
        "meanDurationDays": 3,
        "apply": [
          {
            "param": "wind.speed",
            "op": "scale",
            "value": 2.8
          },
          {
            "param": "wind.speedSd",
            "op": "scale",
            "value": 1.5
          },
          {
            "param": "wind.calmFraction",
            "op": "set",
            "value": 0
          },
          {
            "param": "humidity.dry",
            "op": "scale",
            "value": 0.75
          },
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.25
          }
        ]
      }
    ]
  }
};


},
"regional":function(module,exports,__require){
/* Adaptation OWD : totaux journaliers Wadjet, évolution horaire reproductible.
 * Aucune température n'est générée ou modifiée par cette couche : le paramètre
 * de température reçoit la valeur calculée par Monde pour le créneau demandé. */
'use strict';
const {Generator,BLOCK}=__require("vendor/wadjet/core/generator");
const {evalCurve}=__require("vendor/wadjet/core/curve");
const {DrawStream,drawKey,uniform,normal}=__require("vendor/wadjet/core/rng");
const {visibilityKm,intensityFromMm}=__require("vendor/wadjet/core/report");
const profiles=__require("profiles");
const VERSION='owd-hourly/1';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const wrap=(v,n)=>((v%n)+n)%n;
const smooth=v=>v*v*(3-2*v);
function boundedSet(map,key,value,max){if(map.size>=max&&!map.has(key))map.delete(map.keys().next().value);map.set(key,value);return value;}
function buildClimate(profile){
  const climate={precipitation:{freezingPoint:0},humidity:{sd:profile.humiditySd},cloud:{sd:profile.cloudSd},wind:{wetDayScale:profile.windWetScale}};
  for(const param of Object.keys(profile.seasons[0].values)){
    const [family,key]=param.split('.');
    climate[family][key]=profile.seasons.map(s=>({at:s.at,value:s.values[param]}));
  }
  // Contrat technique du générateur amont. Ces valeurs neutres sont jetées ;
  // seuls précipitations, humidité, nuages et vent alimentent le résultat OWD.
  climate.temperature={mean:0,diurnalRange:0,phase:0,wetDayOffset:0,persistence:0,sd:0,sdHigh:0,sdLow:0,wetDayRangeOffset:0};
  return climate;
}
function createRegionalEngine({regionId,seed,timeOf}){
  const profile=profiles[regionId];if(!profile)throw new RangeError('Région météo inconnue');
  if(typeof seed!=='string'||!seed.trim()||seed.length>80)throw new RangeError('Graine météo invalide');
  const climate=buildClimate(profile),gen=new Generator({seed,zoneId:regionId,climate,regimes:profile.regimes,timeOf});
  const blocks=new Set(),packets=new Map(),hours=new Map();
  function key(index,name){return drawKey(seed,regionId,index,VERSION+'/'+name);}
  function raw(day){
    const block=Math.floor(day/BLOCK);
    if(!blocks.has(block)){if(blocks.size>=4){gen.clearCache();blocks.clear();}blocks.add(block);}
    return gen.day(day);
  }
  function noise(t,name){
    const i=Math.floor(t/3),k=smooth(wrap(t,3)/3);
    const n=j=>clamp(normal(new DrawStream(key(j,name))),-2.5,2.5);
    return n(i)*(1-k)+n(i+1)*k;
  }
  function packet(day){
    if(packets.has(day))return packets.get(day);
    const mm=raw(day).precipMm;
    const duration=2+12*intensityFromMm(mm);
    return boundedSet(packets,day,{start:day*24+24*uniform(key(day,'start')),duration,mm},16);
  }
  // Intégrale d'une averse à montée/descente cosinus. L'aire est exactement mm.
  // Une averse commencée la veille continue après minuit, sans nouveau tirage.
  function integral(p,t){
    const u=clamp((t-p.start)/p.duration);
    return p.mm*(u-Math.sin(2*Math.PI*u)/(2*Math.PI));
  }
  function amountAt(day,hour){
    let mm=0;
    for(const d of [day-1,day]){const p=packet(d);if(p.mm>0)mm+=Math.max(0,integral(p,day*24+hour+1)-integral(p,day*24+hour));}
    return mm;
  }
  function hourlyBase(day,hour){
    const t=day*24+hour+0.5;if(hours.has(t))return hours.get(t);
    // Interpoler les références de midi à midi assure aussi la continuité à minuit.
    const d=Math.floor((t-12)/24),k=smooth((t-(d*24+12))/24),a=raw(d),b=raw(d+1);
    const mix=field=>a[field]*(1-k)+b[field]*k;
    const mm=amountAt(day,hour),wet=1-Math.exp(-mm/2);
    const humidity=mix('humidity')+noise(t,'humidity')*profile.hourly.humidityNoise;
    const cloud=mix('cloudCover')+noise(t,'cloud')*profile.hourly.cloudNoise;
    const phase=timeOf(day).yearPhase;
    const windSd=evalCurve(climate.wind.speedSd,phase);
    const speed=Math.max(0,mix('windSpeedKph')+noise(t,'wind')*windSd*profile.hourly.windNoise);
    // Direction circulaire : 359° -> 1° ne traverse pas le sud.
    const delta=wrap(b.windDirectionDeg-a.windDirectionDeg+180,360)-180;
    const direction=wrap(a.windDirectionDeg+delta*k+noise(t,'direction')*profile.hourly.directionNoiseDeg,360);
    return boundedSet(hours,t,{mm,wet,humidity,cloud,speed,direction,regime:raw(day).regime},192);
  }
  function getHourly(day,hour,temperature,sun={lever:8,coucher:20}){
    if(!Number.isSafeInteger(day)||Math.abs(day)>1e12||!Number.isInteger(hour)||hour<0||hour>23)throw new RangeError('Créneau météo invalide');
    if(temperature!==null&&!Number.isFinite(temperature))throw new RangeError('Température de référence invalide');
    const v=hourlyBase(day,hour),cold=sun.lever-1;
    // Humidité plus haute à l'heure froide, plus basse à 16 h ; inverse pour le vent.
    const cycle=hour>=cold&&hour<=16?Math.cos(Math.PI*(hour-cold)/(16-cold)):-Math.cos(Math.PI*wrap(hour-16,24)/(24+cold-16));
    const humidity=clamp(v.humidity+profile.hourly.humidityCycle*cycle+v.wet*0.08);
    // Des précipitations imposent des nuages ; un ciel couvert peut rester sec.
    const cloud=clamp(Math.max(v.cloud,v.mm>1e-9?0.65+0.30*v.wet:0));
    const speed=Math.max(0,v.speed*(1-profile.hourly.windDayIncrease*cycle));
    const active=v.mm>1e-9;
    const type=!active?'none':temperature===null?'unknown':temperature<=0?'snow':temperature<=2?'sleet':v.mm<0.2?'drizzle':'rain';
    const visibility=visibilityKm(type,v.wet,cloud,humidity,speed);
    return {regionId,dayOrdinal:day,hour,temperature,regime:v.regime,
      precipitation:{type,active,amountMm:active?v.mm:0,rateMmH:active?v.mm:0,intensity:v.wet},
      humidity,cloudCover:cloud,wind:{speedKph:speed,directionDeg:v.direction},visibilityKm:visibility.km,conditions:visibility.fog?['fog']:[],
      provenance:{seed,generatorVersion:VERSION,profileVersion:profile.version,sourcePreset:profile.source.preset}};
  }
  return Object.freeze({getHourly,cacheInfo(){return {blocks:blocks.size,maxBlocks:4,packets:packets.size,maxPackets:16,hours:hours.size,maxHours:192};}});
}
module.exports={createRegionalEngine,VERSION};


},
"icons":function(module,exports,__require){
/* Weather Icons — Erik Flowers / Lukas Bischoff, SIL OFL 1.1.
 * Sélection SVG intégrée : aucun téléchargement dans Roll20.
 * Voir src/meteo/vendor/weather-icons/LICENSE.txt. */
'use strict';
module.exports={
  "day-sunny": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M4.37,14.62c0-0.24,0.08-0.45,0.25-0.62c0.17-0.16,0.38-0.24,0.6-0.24h2.04c0.23,0,0.42,0.08,0.58,0.25\n\tc0.15,0.17,0.23,0.37,0.23,0.61S8,15.06,7.85,15.23c-0.15,0.17-0.35,0.25-0.58,0.25H5.23c-0.23,0-0.43-0.08-0.6-0.25\n\tC4.46,15.06,4.37,14.86,4.37,14.62z M7.23,21.55c0-0.23,0.08-0.43,0.23-0.61l1.47-1.43c0.15-0.16,0.35-0.23,0.59-0.23\n\tc0.24,0,0.44,0.08,0.6,0.23s0.24,0.34,0.24,0.57c0,0.24-0.08,0.46-0.24,0.64L8.7,22.14c-0.41,0.32-0.82,0.32-1.23,0\n\tC7.31,21.98,7.23,21.78,7.23,21.55z M7.23,7.71c0-0.23,0.08-0.43,0.23-0.61C7.66,6.93,7.87,6.85,8.1,6.85\n\tc0.22,0,0.42,0.08,0.59,0.24l1.43,1.47c0.16,0.15,0.24,0.35,0.24,0.59c0,0.24-0.08,0.44-0.24,0.6s-0.36,0.24-0.6,0.24\n\tc-0.24,0-0.44-0.08-0.59-0.24L7.47,8.32C7.31,8.16,7.23,7.95,7.23,7.71z M9.78,14.62c0-0.93,0.23-1.8,0.7-2.6s1.1-1.44,1.91-1.91\n\ts1.67-0.7,2.6-0.7c0.7,0,1.37,0.14,2.02,0.42c0.64,0.28,1.2,0.65,1.66,1.12c0.47,0.47,0.84,1.02,1.11,1.66\n\tc0.27,0.64,0.41,1.32,0.41,2.02c0,0.94-0.23,1.81-0.7,2.61c-0.47,0.8-1.1,1.43-1.9,1.9c-0.8,0.47-1.67,0.7-2.61,0.7\n\ts-1.81-0.23-2.61-0.7c-0.8-0.47-1.43-1.1-1.9-1.9C10.02,16.43,9.78,15.56,9.78,14.62z M11.48,14.62c0,0.98,0.34,1.81,1.03,2.5\n\tc0.68,0.69,1.51,1.04,2.49,1.04s1.81-0.35,2.5-1.04s1.04-1.52,1.04-2.5c0-0.96-0.35-1.78-1.04-2.47c-0.69-0.68-1.52-1.02-2.5-1.02\n\tc-0.97,0-1.8,0.34-2.48,1.02C11.82,12.84,11.48,13.66,11.48,14.62z M14.14,22.4c0-0.24,0.08-0.44,0.25-0.6s0.37-0.24,0.6-0.24\n\tc0.24,0,0.45,0.08,0.61,0.24s0.24,0.36,0.24,0.6v1.99c0,0.24-0.08,0.45-0.25,0.62c-0.17,0.17-0.37,0.25-0.6,0.25\n\ts-0.44-0.08-0.6-0.25c-0.17-0.17-0.25-0.38-0.25-0.62V22.4z M14.14,6.9V4.86c0-0.23,0.08-0.43,0.25-0.6C14.56,4.09,14.76,4,15,4\n\ts0.43,0.08,0.6,0.25c0.17,0.17,0.25,0.37,0.25,0.6V6.9c0,0.23-0.08,0.42-0.25,0.58S15.23,7.71,15,7.71s-0.44-0.08-0.6-0.23\n\tS14.14,7.13,14.14,6.9z M19.66,20.08c0-0.23,0.08-0.42,0.23-0.56c0.15-0.16,0.34-0.23,0.56-0.23c0.24,0,0.44,0.08,0.6,0.23\n\tl1.46,1.43c0.16,0.17,0.24,0.38,0.24,0.61c0,0.23-0.08,0.43-0.24,0.59c-0.4,0.31-0.8,0.31-1.2,0l-1.42-1.42\n\tC19.74,20.55,19.66,20.34,19.66,20.08z M19.66,9.16c0-0.25,0.08-0.45,0.23-0.59l1.42-1.47c0.17-0.16,0.37-0.24,0.59-0.24\n\tc0.24,0,0.44,0.08,0.6,0.25c0.17,0.17,0.25,0.37,0.25,0.6c0,0.25-0.08,0.46-0.24,0.62l-1.46,1.43c-0.18,0.16-0.38,0.24-0.6,0.24\n\tc-0.23,0-0.41-0.08-0.56-0.24S19.66,9.4,19.66,9.16z M21.92,14.62c0-0.24,0.08-0.44,0.24-0.62c0.16-0.16,0.35-0.24,0.57-0.24h2.02\n\tc0.23,0,0.43,0.09,0.6,0.26c0.17,0.17,0.26,0.37,0.26,0.6s-0.09,0.43-0.26,0.6c-0.17,0.17-0.37,0.25-0.6,0.25h-2.02\n\tc-0.23,0-0.43-0.08-0.58-0.25S21.92,14.86,21.92,14.62z\"/>\n</svg>",
  "night-clear": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M7.91,14.48c0-0.96,0.19-1.87,0.56-2.75s0.88-1.63,1.51-2.26c0.63-0.63,1.39-1.14,2.27-1.52c0.88-0.38,1.8-0.57,2.75-0.57\n\th1.14c0.16,0.04,0.23,0.14,0.23,0.28l0.05,0.88c0.04,1.27,0.49,2.35,1.37,3.24c0.88,0.89,1.94,1.37,3.19,1.42l0.82,0.07\n\tc0.16,0,0.24,0.08,0.24,0.23v0.98c0.01,1.28-0.3,2.47-0.93,3.56c-0.63,1.09-1.48,1.95-2.57,2.59c-1.08,0.63-2.27,0.95-3.55,0.95\n\tc-0.97,0-1.9-0.19-2.78-0.56s-1.63-0.88-2.26-1.51c-0.63-0.63-1.13-1.39-1.5-2.26C8.1,16.37,7.91,15.45,7.91,14.48z M9.74,14.48\n\tc0,0.76,0.15,1.48,0.45,2.16c0.3,0.67,0.7,1.24,1.19,1.7c0.49,0.46,1.05,0.82,1.69,1.08c0.63,0.27,1.28,0.4,1.94,0.4\n\tc0.58,0,1.17-0.11,1.76-0.34c0.59-0.23,1.14-0.55,1.65-0.96c0.51-0.41,0.94-0.93,1.31-1.57c0.37-0.64,0.6-1.33,0.71-2.09\n\tc-1.63-0.34-2.94-1.04-3.92-2.1s-1.55-2.3-1.7-3.74C13.86,9.08,13,9.37,12.21,9.9c-0.78,0.53-1.39,1.2-1.82,2.02\n\tC9.96,12.74,9.74,13.59,9.74,14.48z\"/>\n</svg>",
  "day-cloudy": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M1.56,16.9c0,0.9,0.22,1.73,0.66,2.49s1.04,1.36,1.8,1.8c0.76,0.44,1.58,0.66,2.47,0.66h10.83c0.89,0,1.72-0.22,2.48-0.66\n\tc0.76-0.44,1.37-1.04,1.81-1.8c0.44-0.76,0.67-1.59,0.67-2.49c0-0.66-0.14-1.33-0.42-2C22.62,13.98,23,12.87,23,11.6\n\tc0-0.71-0.14-1.39-0.41-2.04c-0.27-0.65-0.65-1.2-1.12-1.67C21,7.42,20.45,7.04,19.8,6.77c-0.65-0.28-1.33-0.41-2.04-0.41\n\tc-1.48,0-2.77,0.58-3.88,1.74c-0.77-0.44-1.67-0.66-2.7-0.66c-1.41,0-2.65,0.44-3.73,1.31c-1.08,0.87-1.78,1.99-2.08,3.35\n\tc-1.12,0.26-2.03,0.83-2.74,1.73S1.56,15.75,1.56,16.9z M3.27,16.9c0-0.84,0.28-1.56,0.84-2.17c0.56-0.61,1.26-0.96,2.1-1.06\n\tl0.5-0.03c0.12,0,0.19-0.06,0.19-0.18l0.07-0.54c0.14-1.08,0.61-1.99,1.41-2.71c0.8-0.73,1.74-1.09,2.81-1.09\n\tc1.1,0,2.06,0.37,2.87,1.1c0.82,0.73,1.27,1.63,1.37,2.71l0.07,0.58c0.02,0.11,0.09,0.17,0.21,0.17h1.61c0.88,0,1.64,0.32,2.28,0.96\n\tc0.64,0.64,0.96,1.39,0.96,2.27c0,0.91-0.32,1.68-0.95,2.32c-0.63,0.64-1.4,0.96-2.28,0.96H6.49c-0.88,0-1.63-0.32-2.27-0.97\n\tC3.59,18.57,3.27,17.8,3.27,16.9z M9.97,4.63c0,0.24,0.08,0.45,0.24,0.63l0.66,0.64c0.25,0.19,0.46,0.27,0.64,0.25\n\tc0.21,0,0.39-0.09,0.55-0.26s0.24-0.38,0.24-0.62c0-0.24-0.09-0.44-0.26-0.59l-0.59-0.66c-0.18-0.16-0.38-0.24-0.61-0.24\n\tc-0.24,0-0.45,0.08-0.62,0.25C10.05,4.19,9.97,4.39,9.97,4.63z M15.31,9.06c0.69-0.67,1.51-1,2.45-1c0.99,0,1.83,0.34,2.52,1.03\n\tc0.69,0.69,1.04,1.52,1.04,2.51c0,0.62-0.17,1.24-0.51,1.84C19.84,12.48,18.68,12,17.32,12H17C16.75,10.91,16.19,9.93,15.31,9.06z\n\t M16.94,3.78c0,0.26,0.08,0.46,0.23,0.62s0.35,0.23,0.59,0.23c0.26,0,0.46-0.08,0.62-0.23c0.16-0.16,0.23-0.36,0.23-0.62V1.73\n\tc0-0.24-0.08-0.43-0.24-0.59s-0.36-0.23-0.61-0.23c-0.24,0-0.43,0.08-0.59,0.23s-0.23,0.35-0.23,0.59V3.78z M22.46,6.07\n\tc0,0.26,0.07,0.46,0.22,0.62c0.21,0.16,0.42,0.24,0.62,0.24c0.18,0,0.38-0.08,0.59-0.24l1.43-1.43c0.16-0.18,0.24-0.39,0.24-0.64\n\tc0-0.24-0.08-0.44-0.24-0.6c-0.16-0.16-0.36-0.24-0.59-0.24c-0.24,0-0.43,0.08-0.58,0.24l-1.47,1.43\n\tC22.53,5.64,22.46,5.84,22.46,6.07z M23.25,17.91c0,0.24,0.08,0.45,0.25,0.63l0.65,0.63c0.15,0.16,0.34,0.24,0.58,0.24\n\ts0.44-0.08,0.6-0.25c0.16-0.17,0.24-0.37,0.24-0.62c0-0.22-0.08-0.42-0.24-0.58l-0.65-0.65c-0.16-0.16-0.35-0.24-0.57-0.24\n\tc-0.24,0-0.44,0.08-0.6,0.24C23.34,17.47,23.25,17.67,23.25,17.91z M24.72,11.6c0,0.23,0.09,0.42,0.26,0.58\n\tc0.16,0.16,0.37,0.24,0.61,0.24h2.04c0.23,0,0.42-0.08,0.58-0.23s0.23-0.35,0.23-0.59c0-0.24-0.08-0.44-0.23-0.6\n\ts-0.35-0.25-0.58-0.25h-2.04c-0.24,0-0.44,0.08-0.61,0.25C24.8,11.17,24.72,11.37,24.72,11.6z\"/>\n</svg>",
  "night-partly-cloudy": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M6.77,19.61c0,0.97,0.35,1.81,1.06,2.52c0.71,0.71,1.55,1.06,2.52,1.06h6.85c0.97,0,1.8-0.35,2.49-1.05\n\tc0.69-0.7,1.04-1.54,1.04-2.53c0-0.48-0.07-0.89-0.21-1.23c0.83-0.53,1.49-1.24,1.97-2.12c0.48-0.88,0.73-1.83,0.73-2.84\n\tc0-0.81-0.16-1.59-0.47-2.33c-0.32-0.74-0.74-1.38-1.28-1.91S20.3,8.22,19.56,7.9c-0.74-0.32-1.51-0.48-2.32-0.48\n\tc-1.09,0-2.1,0.27-3.02,0.81s-1.65,1.27-2.18,2.18c-0.53,0.92-0.79,1.92-0.79,3.01v0.34c-1.01,0.57-1.67,1.41-1.99,2.49\n\tc-0.76,0.24-1.36,0.66-1.81,1.27C7,18.13,6.77,18.83,6.77,19.61z M8.75,19.61c0-0.42,0.13-0.78,0.4-1.08\n\tc0.27-0.3,0.61-0.47,1.02-0.51l0.63-0.08c0.12,0,0.19-0.08,0.19-0.23l0.1-0.56c0.07-0.58,0.31-1.06,0.73-1.44\n\tc0.42-0.39,0.91-0.58,1.48-0.58c0.58,0,1.09,0.19,1.51,0.58c0.43,0.39,0.68,0.87,0.75,1.44l0.08,0.65c0.06,0.15,0.15,0.23,0.25,0.23\n\th1.31c0.43,0,0.8,0.16,1.12,0.47c0.32,0.31,0.47,0.68,0.47,1.12c0,0.45-0.16,0.83-0.47,1.15s-0.69,0.48-1.12,0.48h-6.85\n\tc-0.45,0-0.83-0.16-1.14-0.48S8.75,20.06,8.75,19.61z M13.18,13.22c0.07-1.09,0.49-2.01,1.27-2.76c0.78-0.74,1.71-1.12,2.8-1.12\n\tc1.11,0,2.06,0.4,2.84,1.19c0.78,0.79,1.17,1.76,1.17,2.89c0,0.7-0.17,1.35-0.51,1.95c-0.34,0.6-0.8,1.08-1.38,1.45\n\tc-0.59-0.49-1.27-0.73-2.03-0.73c-0.29-0.88-0.81-1.57-1.54-2.09c-0.73-0.52-1.56-0.78-2.49-0.78H13.18z\"/>\n</svg>",
  "cloudy": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M3.89,17.6c0-0.99,0.31-1.88,0.93-2.65s1.41-1.27,2.38-1.49c0.26-1.17,0.85-2.14,1.78-2.88c0.93-0.75,2-1.12,3.22-1.12\n\tc1.18,0,2.24,0.36,3.16,1.09c0.93,0.73,1.53,1.66,1.8,2.8h0.27c1.18,0,2.18,0.41,3.01,1.24s1.25,1.83,1.25,3\n\tc0,1.18-0.42,2.18-1.25,3.01s-1.83,1.25-3.01,1.25H8.16c-0.58,0-1.13-0.11-1.65-0.34S5.52,21,5.14,20.62\n\tc-0.38-0.38-0.68-0.84-0.91-1.36S3.89,18.17,3.89,17.6z M5.34,17.6c0,0.76,0.28,1.42,0.82,1.96s1.21,0.82,1.99,0.82h9.28\n\tc0.77,0,1.44-0.27,1.99-0.82c0.55-0.55,0.83-1.2,0.83-1.96c0-0.76-0.27-1.42-0.83-1.96c-0.55-0.54-1.21-0.82-1.99-0.82h-1.39\n\tc-0.1,0-0.15-0.05-0.15-0.15l-0.07-0.49c-0.1-0.94-0.5-1.73-1.19-2.35s-1.51-0.93-2.45-0.93c-0.94,0-1.76,0.31-2.46,0.94\n\tc-0.7,0.62-1.09,1.41-1.18,2.34l-0.07,0.42c0,0.1-0.05,0.15-0.16,0.15l-0.45,0.07c-0.72,0.06-1.32,0.36-1.81,0.89\n\tC5.59,16.24,5.34,16.87,5.34,17.6z M14.19,8.88c-0.1,0.09-0.08,0.16,0.07,0.21c0.43,0.19,0.79,0.37,1.08,0.55\n\tc0.11,0.03,0.19,0.02,0.22-0.03c0.61-0.57,1.31-0.86,2.12-0.86c0.81,0,1.5,0.27,2.1,0.81c0.59,0.54,0.92,1.21,0.99,2l0.09,0.64h1.42\n\tc0.65,0,1.21,0.23,1.68,0.7c0.47,0.47,0.7,1.02,0.7,1.66c0,0.6-0.21,1.12-0.62,1.57s-0.92,0.7-1.53,0.77c-0.1,0-0.15,0.05-0.15,0.16\n\tv1.13c0,0.11,0.05,0.16,0.15,0.16c1.01-0.06,1.86-0.46,2.55-1.19s1.04-1.6,1.04-2.6c0-1.06-0.37-1.96-1.12-2.7\n\tc-0.75-0.75-1.65-1.12-2.7-1.12h-0.15c-0.26-1-0.81-1.82-1.65-2.47c-0.83-0.65-1.77-0.97-2.8-0.97C16.28,7.29,15.11,7.82,14.19,8.88\n\tz\"/>\n</svg>",
  "windy": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M4.65,15.5c0-0.22,0.08-0.41,0.23-0.56c0.16-0.15,0.35-0.22,0.57-0.22h12.08c0.22,0,0.4,0.07,0.54,0.22\n\tc0.14,0.15,0.22,0.34,0.22,0.57c0,0.22-0.07,0.4-0.22,0.54c-0.14,0.14-0.32,0.22-0.54,0.22H5.45c-0.22,0-0.42-0.07-0.57-0.22\n\tC4.72,15.9,4.65,15.72,4.65,15.5z M7.06,12.6c0-0.22,0.08-0.4,0.23-0.55c0.15-0.15,0.34-0.23,0.56-0.23h12.09\n\tc0.21,0,0.39,0.08,0.54,0.23c0.15,0.15,0.22,0.33,0.22,0.55c0,0.22-0.07,0.4-0.22,0.56c-0.15,0.15-0.33,0.23-0.54,0.23H7.86\n\tc-0.22,0-0.41-0.08-0.56-0.23S7.06,12.82,7.06,12.6z M8.68,18.34c0-0.21,0.08-0.39,0.24-0.54c0.14-0.14,0.32-0.22,0.54-0.22h12.1\n\tc0.22,0,0.41,0.07,0.56,0.22c0.15,0.14,0.22,0.32,0.22,0.54s-0.08,0.41-0.23,0.56s-0.34,0.23-0.56,0.23H9.46\n\tc-0.22,0-0.4-0.08-0.56-0.23S8.68,18.56,8.68,18.34z M19.26,15.5c0-0.23,0.07-0.42,0.22-0.57c0.15-0.15,0.34-0.22,0.57-0.22h4.52\n\tc0.23,0,0.42,0.07,0.57,0.22c0.15,0.15,0.22,0.34,0.22,0.56c0,0.22-0.07,0.4-0.22,0.54c-0.15,0.14-0.34,0.22-0.56,0.22h-4.52\n\tc-0.23,0-0.42-0.07-0.57-0.22C19.33,15.9,19.26,15.72,19.26,15.5z\"/>\n</svg>",
  "strong-wind": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M3.1,16.97c0,0.24,0.09,0.45,0.28,0.62c0.16,0.19,0.37,0.28,0.63,0.28H18.7c0.29,0,0.53,0.1,0.73,0.3\n\tc0.2,0.2,0.3,0.45,0.3,0.74c0,0.29-0.1,0.53-0.3,0.72c-0.2,0.19-0.44,0.29-0.74,0.29c-0.29,0-0.54-0.1-0.73-0.29\n\tc-0.16-0.18-0.36-0.26-0.6-0.26c-0.25,0-0.46,0.09-0.64,0.26s-0.27,0.38-0.27,0.61c0,0.25,0.09,0.46,0.28,0.63\n\tc0.56,0.55,1.22,0.83,1.96,0.83c0.78,0,1.45-0.27,2.01-0.81c0.56-0.54,0.83-1.19,0.83-1.97s-0.28-1.44-0.84-2\n\tc-0.56-0.56-1.23-0.84-2-0.84H4.01c-0.25,0-0.46,0.09-0.64,0.26C3.19,16.51,3.1,16.72,3.1,16.97z M3.1,13.69\n\tc0,0.23,0.09,0.43,0.28,0.61c0.17,0.18,0.38,0.26,0.63,0.26h20.04c0.78,0,1.45-0.27,2.01-0.82c0.56-0.54,0.84-1.2,0.84-1.97\n\tc0-0.77-0.28-1.44-0.84-1.99s-1.23-0.83-2.01-0.83c-0.77,0-1.42,0.27-1.95,0.8c-0.18,0.16-0.27,0.38-0.27,0.67\n\tc0,0.26,0.09,0.47,0.26,0.63c0.17,0.16,0.38,0.24,0.63,0.24c0.24,0,0.45-0.08,0.63-0.24c0.19-0.21,0.42-0.31,0.7-0.31\n\tc0.29,0,0.53,0.1,0.73,0.3c0.2,0.2,0.3,0.44,0.3,0.73c0,0.29-0.1,0.53-0.3,0.72c-0.2,0.19-0.44,0.29-0.73,0.29H4.01\n\tc-0.25,0-0.46,0.09-0.64,0.26C3.19,13.23,3.1,13.44,3.1,13.69z\"/>\n</svg>",
  "day-fog": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M0.32,21.06c0,0.23,0.08,0.43,0.25,0.59c0.17,0.16,0.38,0.24,0.63,0.24h18.71c0.24,0,0.44-0.08,0.61-0.24\n\tc0.17-0.16,0.25-0.35,0.25-0.59c0-0.24-0.08-0.44-0.25-0.6c-0.17-0.17-0.37-0.25-0.61-0.25H1.2c-0.25,0-0.46,0.08-0.63,0.25\n\tS0.32,20.82,0.32,21.06z M2.94,17.92c0,0.23,0.08,0.43,0.25,0.58c0.17,0.18,0.37,0.27,0.6,0.27h18.72c0.23,0,0.43-0.08,0.59-0.25\n\tc0.16-0.17,0.24-0.37,0.24-0.6c0-0.23-0.08-0.43-0.23-0.59c-0.16-0.16-0.35-0.24-0.59-0.24H3.8c-0.24,0-0.44,0.08-0.6,0.24\n\tC3.03,17.5,2.94,17.69,2.94,17.92z M3.07,15.52c0,0.09,0.05,0.13,0.16,0.13h1.43c0.07,0,0.14-0.05,0.21-0.16\n\tc0.24-0.52,0.59-0.94,1.06-1.27c0.47-0.33,0.99-0.52,1.56-0.56l0.54-0.07c0.11,0,0.17-0.06,0.17-0.18l0.07-0.51\n\tc0.11-1.08,0.56-1.98,1.37-2.71C10.45,9.47,11.4,9.1,12.5,9.1c1.08,0,2.03,0.36,2.84,1.08c0.81,0.72,1.27,1.61,1.38,2.68l0.07,0.58\n\tc0,0.11,0.06,0.17,0.19,0.17h1.61c0.64,0,1.23,0.17,1.76,0.52c0.53,0.34,0.92,0.8,1.18,1.37c0.07,0.11,0.13,0.16,0.2,0.16h1.44\n\tc0.13,0,0.18-0.07,0.13-0.23l-0.2-0.55c0.76-0.94,1.13-2.04,1.13-3.31c0-0.71-0.14-1.38-0.41-2.03s-0.64-1.2-1.11-1.67\n\tc-0.46-0.47-1.02-0.84-1.67-1.12S19.72,6.35,19,6.35c-1.54,0-2.82,0.56-3.82,1.68C14.33,7.61,13.44,7.4,12.5,7.4\n\tc-1.4,0-2.65,0.44-3.74,1.32s-1.79,2-2.1,3.37c-1.78,0.47-2.98,1.58-3.58,3.35C3.07,15.45,3.07,15.48,3.07,15.52z M4.69,24.13\n\tc0,0.24,0.09,0.44,0.27,0.6c0.16,0.17,0.35,0.26,0.59,0.26h18.74c0.23,0,0.43-0.08,0.6-0.25c0.17-0.17,0.25-0.37,0.25-0.61\n\tc0-0.23-0.08-0.42-0.25-0.58c-0.17-0.15-0.37-0.23-0.6-0.23H5.55c-0.24,0-0.44,0.08-0.61,0.23C4.77,23.71,4.69,23.9,4.69,24.13z\n\t M11.26,4.66c0,0.24,0.08,0.43,0.23,0.59l0.65,0.64c0.17,0.18,0.36,0.27,0.58,0.27c0.22,0,0.42-0.08,0.6-0.25\n\tc0.17-0.17,0.26-0.37,0.26-0.61c0-0.24-0.08-0.45-0.25-0.63l-0.64-0.61c-0.16-0.17-0.36-0.26-0.6-0.26c-0.24,0-0.44,0.08-0.6,0.25\n\tC11.34,4.21,11.26,4.42,11.26,4.66z M16.58,9.04c0.67-0.68,1.48-1.01,2.43-1.01c0.98,0,1.82,0.35,2.51,1.04\n\tc0.69,0.69,1.04,1.53,1.04,2.5c0,0.65-0.16,1.25-0.49,1.8c-0.95-0.95-2.11-1.42-3.47-1.42h-0.34C17.97,10.77,17.41,9.8,16.58,9.04z\n\t M18.18,3.81c0,0.23,0.08,0.43,0.24,0.59c0.16,0.16,0.35,0.24,0.59,0.24c0.25,0,0.46-0.08,0.63-0.24c0.17-0.16,0.25-0.35,0.25-0.59\n\tV1.76c0-0.23-0.09-0.43-0.26-0.6C19.45,0.99,19.24,0.91,19,0.91c-0.23,0-0.43,0.08-0.59,0.25c-0.16,0.17-0.24,0.37-0.24,0.6V3.81z\n\t M23.67,6.08c0,0.22,0.08,0.43,0.24,0.6c0.37,0.36,0.78,0.36,1.23,0l1.43-1.43c0.16-0.18,0.24-0.39,0.24-0.64\n\tc0-0.23-0.08-0.43-0.24-0.59c-0.16-0.16-0.36-0.24-0.59-0.24c-0.24,0-0.44,0.08-0.6,0.24l-1.46,1.47\n\tC23.75,5.67,23.67,5.87,23.67,6.08z M24.48,17.88c0,0.24,0.09,0.44,0.26,0.6l0.64,0.65c0.16,0.16,0.36,0.24,0.58,0.24\n\tc0.21,0,0.41-0.08,0.61-0.24c0.16-0.17,0.24-0.39,0.24-0.64c0-0.22-0.08-0.41-0.24-0.56l-0.65-0.66c-0.18-0.16-0.38-0.24-0.6-0.24\n\tc-0.24,0-0.44,0.08-0.6,0.25C24.56,17.44,24.48,17.64,24.48,17.88z M25.96,11.57c0,0.24,0.09,0.44,0.26,0.6\n\tc0.15,0.17,0.35,0.25,0.59,0.25h2.05c0.23,0,0.43-0.08,0.59-0.25c0.16-0.17,0.24-0.37,0.24-0.6c0-0.24-0.08-0.44-0.24-0.6\n\tc-0.16-0.16-0.35-0.24-0.59-0.24h-2.05c-0.24,0-0.44,0.08-0.6,0.25C26.04,11.14,25.96,11.34,25.96,11.57z\"/>\n</svg>",
  "day-lightning": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M1.56,16.9c0,1.33,0.46,2.47,1.39,3.43c0.93,0.96,2.06,1.47,3.4,1.53c0.11,0,0.17-0.06,0.17-0.17v-1.37\n\tc0-0.12-0.06-0.18-0.17-0.18c-0.87-0.07-1.6-0.41-2.19-1.04c-0.59-0.62-0.89-1.36-0.89-2.21c0-0.84,0.28-1.57,0.85-2.19\n\ts1.26-0.97,2.1-1.04l0.52-0.08c0.13,0,0.2-0.06,0.2-0.17l0.06-0.51c0.11-1.08,0.56-1.99,1.37-2.71c0.81-0.73,1.76-1.09,2.86-1.09\n\tc1.09,0,2.04,0.36,2.85,1.09c0.81,0.72,1.27,1.63,1.39,2.72l0.07,0.58c0,0.11,0.06,0.17,0.19,0.17h1.6c0.91,0,1.68,0.32,2.32,0.95\n\tc0.64,0.63,0.96,1.39,0.96,2.28c0,0.85-0.3,1.59-0.89,2.21c-0.59,0.62-1.32,0.97-2.19,1.04c-0.13,0-0.2,0.06-0.2,0.18v1.37\n\tc0,0.11,0.07,0.17,0.2,0.17c1.33-0.04,2.46-0.55,3.38-1.51s1.38-2.11,1.38-3.45c0-0.68-0.16-1.37-0.47-2.07\n\tC22.6,13.89,23,12.8,23,11.56c0-0.71-0.14-1.39-0.42-2.04c-0.28-0.65-0.65-1.2-1.12-1.67s-1.03-0.84-1.67-1.12\n\tc-0.65-0.27-1.32-0.41-2.03-0.41c-1.54,0-2.84,0.58-3.88,1.73c-0.86-0.41-1.74-0.62-2.65-0.62c-1.42,0-2.67,0.43-3.76,1.3\n\ts-1.79,1.99-2.1,3.37c-1.1,0.26-2.01,0.83-2.73,1.73S1.56,15.75,1.56,16.9z M9.06,28.17h0.3l5.32-7.85\n\tc0.04-0.04,0.05-0.09,0.02-0.14s-0.07-0.07-0.14-0.07h-2.18l2.3-4.21c0.07-0.14,0.03-0.22-0.14-0.22h-2.94\n\tc-0.08,0-0.15,0.05-0.22,0.14l-2.16,5.72c-0.02,0.14,0.02,0.21,0.14,0.21h2.17L9.06,28.17z M9.94,4.59c0,0.25,0.08,0.46,0.24,0.62\n\tl0.66,0.65c0.42,0.32,0.82,0.32,1.21,0c0.16-0.18,0.24-0.39,0.24-0.64c0-0.23-0.08-0.43-0.24-0.59l-0.64-0.65\n\tc-0.19-0.17-0.39-0.25-0.62-0.25c-0.23,0-0.43,0.08-0.6,0.25C10.02,4.15,9.94,4.36,9.94,4.59z M15.28,9.02\n\tC15.96,8.34,16.79,8,17.76,8c0.98,0,1.81,0.35,2.49,1.04c0.69,0.69,1.03,1.53,1.03,2.52c0,0.61-0.17,1.21-0.51,1.81\n\tc-0.98-0.94-2.13-1.41-3.46-1.41h-0.31C16.74,10.82,16.16,9.84,15.28,9.02z M16.9,3.73c0,0.25,0.08,0.46,0.24,0.62\n\tc0.16,0.16,0.36,0.24,0.61,0.24c0.24,0,0.43-0.08,0.59-0.24c0.16-0.16,0.23-0.37,0.23-0.62V1.69c0-0.24-0.08-0.43-0.23-0.59\n\tc-0.16-0.16-0.35-0.23-0.59-0.23c-0.24,0-0.44,0.08-0.6,0.23S16.9,1.45,16.9,1.69V3.73z M22.42,6.05c0,0.23,0.09,0.43,0.27,0.6\n\tc0.18,0.17,0.37,0.25,0.55,0.25c0.16,0,0.37-0.08,0.62-0.25l1.44-1.43c0.17-0.18,0.25-0.39,0.25-0.63c0-0.24-0.08-0.45-0.25-0.61\n\tc-0.17-0.16-0.37-0.24-0.6-0.24c-0.22,0-0.41,0.08-0.58,0.25l-1.43,1.43C22.51,5.61,22.42,5.82,22.42,6.05z M23.23,17.87\n\tc0,0.23,0.08,0.43,0.24,0.61l0.65,0.66c0.16,0.16,0.36,0.24,0.58,0.24c0.24,0,0.44-0.08,0.6-0.25c0.17-0.17,0.25-0.38,0.25-0.63\n\tc0-0.23-0.08-0.42-0.25-0.57l-0.62-0.66c-0.19-0.16-0.39-0.23-0.62-0.23c-0.23,0-0.43,0.08-0.59,0.24\n\tC23.31,17.44,23.23,17.64,23.23,17.87z M24.68,11.56c0,0.22,0.09,0.41,0.26,0.57c0.17,0.17,0.37,0.25,0.6,0.25h2.04\n\tc0.24,0,0.44-0.08,0.61-0.24c0.17-0.16,0.25-0.35,0.25-0.59c0-0.24-0.09-0.44-0.26-0.61s-0.37-0.25-0.6-0.25h-2.04\n\tc-0.23,0-0.43,0.08-0.6,0.25C24.77,11.12,24.68,11.32,24.68,11.56z\"/>\n</svg>",
  "day-sprinkle": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M1.58,16.89c0,0.87,0.21,1.68,0.64,2.42c0.42,0.75,1,1.35,1.73,1.8c0.73,0.45,1.53,0.69,2.4,0.73\n\tc0.12,0,0.18-0.06,0.18-0.17v-1.33c0-0.12-0.06-0.19-0.18-0.19c-0.85-0.04-1.58-0.38-2.18-1.02s-0.9-1.38-0.9-2.25\n\tc0-0.82,0.28-1.54,0.84-2.15s1.26-0.96,2.09-1.06l0.52-0.03c0.12,0,0.19-0.06,0.19-0.18l0.08-0.54c0.11-1.08,0.56-1.98,1.36-2.71\n\tc0.8-0.73,1.75-1.09,2.85-1.09c1.07,0,2.02,0.36,2.84,1.09c0.82,0.73,1.28,1.63,1.4,2.7l0.07,0.58c0,0.11,0.06,0.17,0.17,0.17h1.62\n\tc0.88,0,1.65,0.32,2.29,0.96c0.65,0.64,0.97,1.39,0.97,2.26c0,0.86-0.3,1.61-0.9,2.25c-0.6,0.63-1.33,0.97-2.18,1.02\n\tc-0.12,0-0.18,0.06-0.18,0.19v1.33c0,0.11,0.06,0.17,0.18,0.17c0.87-0.02,1.67-0.26,2.4-0.72s1.31-1.05,1.73-1.8\n\ts0.63-1.56,0.63-2.43c0-0.74-0.14-1.4-0.41-2c0.78-0.95,1.16-2.05,1.16-3.3c0-0.94-0.23-1.82-0.7-2.62s-1.1-1.44-1.9-1.9\n\tc-0.8-0.47-1.67-0.7-2.61-0.7c-1.55,0-2.84,0.58-3.87,1.73c-0.82-0.44-1.72-0.66-2.69-0.66c-1.41,0-2.65,0.44-3.74,1.31\n\ts-1.78,1.99-2.09,3.34c-1.1,0.26-2.01,0.84-2.72,1.73C1.93,14.73,1.58,15.75,1.58,16.89z M7.48,17.77c0,0.38,0.14,0.71,0.42,0.98\n\ts0.62,0.4,1.01,0.4c0.4,0,0.73-0.13,1-0.4c0.27-0.27,0.4-0.59,0.4-0.98c0-0.24-0.12-0.58-0.35-1c-0.23-0.43-0.45-0.76-0.65-0.99\n\tc-0.21-0.22-0.35-0.37-0.4-0.42l-0.36,0.4c-0.27,0.29-0.52,0.63-0.74,1.03S7.48,17.52,7.48,17.77z M9.97,4.66\n\tc0,0.26,0.08,0.46,0.24,0.61l0.65,0.66c0.42,0.31,0.82,0.31,1.21,0c0.16-0.19,0.24-0.41,0.24-0.64c0-0.23-0.08-0.43-0.24-0.59\n\tl-0.64-0.65c-0.19-0.17-0.39-0.25-0.61-0.25c-0.24,0-0.45,0.08-0.61,0.25C10.05,4.22,9.97,4.42,9.97,4.66z M10.45,21.73\n\tc0,0.66,0.23,1.21,0.68,1.65s1,0.67,1.65,0.67c0.65,0,1.2-0.23,1.66-0.68c0.46-0.46,0.68-1,0.68-1.64c0-0.54-0.27-1.19-0.81-1.97\n\tc-0.46-0.61-0.89-1.1-1.28-1.49c-0.08-0.06-0.17-0.13-0.26-0.23l-0.23,0.23c-0.36,0.32-0.78,0.82-1.27,1.47\n\tC10.73,20.5,10.45,21.16,10.45,21.73z M11.93,15.11c0,0.25,0.1,0.47,0.29,0.65c0.19,0.18,0.42,0.27,0.69,0.27\n\tc0.26,0,0.48-0.09,0.66-0.27c0.18-0.18,0.27-0.4,0.27-0.65c0-0.41-0.31-0.95-0.93-1.6l-0.24,0.25c-0.18,0.2-0.35,0.43-0.5,0.7\n\tC12,14.73,11.93,14.94,11.93,15.11z M15.3,9.06c0.66-0.66,1.48-0.99,2.47-0.99c0.98,0,1.8,0.34,2.49,1.03\n\tc0.68,0.69,1.03,1.52,1.03,2.5c0,0.59-0.17,1.2-0.52,1.84C19.8,12.48,18.64,12,17.3,12h-0.33C16.68,10.84,16.12,9.86,15.3,9.06z\n\t M16.9,3.8c0,0.24,0.09,0.44,0.26,0.61c0.17,0.17,0.37,0.25,0.6,0.25s0.43-0.08,0.58-0.25c0.16-0.17,0.23-0.37,0.23-0.61V1.76\n\tc0-0.24-0.08-0.43-0.23-0.59S18,0.94,17.77,0.94s-0.44,0.08-0.61,0.23S16.9,1.52,16.9,1.76V3.8z M22.42,6.11\n\tc0,0.24,0.08,0.44,0.25,0.59c0.17,0.16,0.36,0.24,0.56,0.24c0.17,0,0.38-0.08,0.61-0.24l1.43-1.43c0.18-0.18,0.27-0.39,0.27-0.62\n\tc0-0.24-0.08-0.45-0.25-0.61c-0.17-0.16-0.37-0.24-0.61-0.24c-0.22,0-0.41,0.08-0.58,0.25l-1.43,1.43\n\tC22.5,5.65,22.42,5.86,22.42,6.11z M23.22,17.89c0,0.25,0.08,0.46,0.23,0.64l0.65,0.58c0.14,0.18,0.34,0.27,0.59,0.27\n\tc0.24,0,0.44-0.09,0.58-0.27c0.18-0.16,0.27-0.36,0.27-0.58c0-0.22-0.09-0.41-0.27-0.58l-0.61-0.65c-0.18-0.16-0.38-0.24-0.61-0.24\n\tc-0.24,0-0.44,0.08-0.6,0.24S23.22,17.66,23.22,17.89z M24.67,11.6c0,0.22,0.08,0.42,0.25,0.58c0.17,0.16,0.38,0.24,0.63,0.24h2.02\n\tc0.24,0,0.44-0.08,0.6-0.24c0.17-0.16,0.25-0.35,0.25-0.59c0-0.24-0.08-0.44-0.25-0.6s-0.37-0.25-0.6-0.25h-2.02\n\tc-0.24,0-0.44,0.08-0.62,0.25S24.67,11.37,24.67,11.6z\"/>\n</svg>",
  "day-rain": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M1.51,16.89c0,1.33,0.46,2.48,1.39,3.44s2.06,1.47,3.41,1.53c0.11,0,0.17-0.06,0.17-0.17v-1.34c0-0.11-0.06-0.17-0.17-0.17\n\tc-0.86-0.04-1.59-0.39-2.19-1.03s-0.9-1.4-0.9-2.26c0-0.82,0.28-1.54,0.85-2.16s1.27-0.97,2.1-1.07l0.53-0.05\n\tc0.13,0,0.2-0.06,0.2-0.17l0.07-0.54c0.11-1.08,0.56-1.99,1.37-2.72s1.76-1.1,2.85-1.1c1.09,0,2.04,0.37,2.86,1.1\n\ts1.28,1.64,1.4,2.72l0.07,0.57c0,0.12,0.06,0.19,0.17,0.19h1.62c0.89,0,1.65,0.32,2.3,0.96c0.65,0.64,0.97,1.39,0.97,2.27\n\tc0,0.87-0.3,1.62-0.9,2.26c-0.6,0.64-1.33,0.98-2.18,1.03c-0.12,0-0.19,0.06-0.19,0.17v1.34c0,0.11,0.06,0.17,0.19,0.17\n\tc1.33-0.04,2.46-0.55,3.39-1.51c0.93-0.97,1.39-2.12,1.39-3.45c0-0.72-0.14-1.39-0.42-2.01c0.78-0.97,1.17-2.07,1.17-3.31\n\tc0-0.95-0.24-1.83-0.71-2.64c-0.47-0.81-1.11-1.45-1.92-1.92s-1.68-0.7-2.62-0.7c-1.56,0-2.85,0.58-3.88,1.74\n\tc-0.82-0.44-1.72-0.66-2.71-0.66c-1.41,0-2.67,0.44-3.76,1.32s-1.79,2-2.1,3.36c-1.11,0.26-2.02,0.84-2.74,1.74\n\tS1.51,15.74,1.51,16.89z M6.91,23.75c0,0.17,0.05,0.33,0.16,0.49c0.11,0.16,0.27,0.27,0.49,0.33c0.11,0.02,0.2,0.04,0.27,0.04\n\tc0.39,0,0.65-0.21,0.77-0.64l1.58-5.88c0.07-0.24,0.04-0.46-0.08-0.67c-0.12-0.21-0.3-0.33-0.53-0.38\n\tc-0.22-0.07-0.43-0.05-0.63,0.07c-0.2,0.11-0.34,0.28-0.41,0.51l-1.58,5.91C6.93,23.66,6.91,23.73,6.91,23.75z M9.52,26.83\n\tc0,0.19,0.05,0.36,0.15,0.52c0.1,0.16,0.27,0.26,0.52,0.3c0.11,0.02,0.2,0.04,0.26,0.04c0.16,0,0.31-0.06,0.45-0.17\n\tc0.14-0.12,0.23-0.28,0.27-0.48l2.4-8.93c0.06-0.23,0.04-0.45-0.07-0.64s-0.28-0.33-0.5-0.4c-0.23-0.07-0.45-0.05-0.65,0.07\n\tc-0.2,0.11-0.34,0.28-0.4,0.51l-2.4,8.93C9.53,26.73,9.52,26.82,9.52,26.83z M9.94,4.6c0,0.24,0.08,0.44,0.25,0.61l0.65,0.66\n\tc0.19,0.15,0.4,0.22,0.62,0.22c0.21,0,0.41-0.08,0.58-0.23c0.17-0.16,0.26-0.35,0.26-0.59c0-0.24-0.08-0.46-0.24-0.64l-0.64-0.65\n\tc-0.18-0.17-0.38-0.25-0.6-0.25c-0.24,0-0.45,0.09-0.62,0.26C10.03,4.16,9.94,4.37,9.94,4.6z M13.67,23.77\n\tc0,0.16,0.05,0.32,0.15,0.47s0.26,0.26,0.46,0.32c0.11,0.02,0.2,0.04,0.25,0.04c0.17,0,0.34-0.05,0.49-0.15\n\tc0.15-0.1,0.25-0.26,0.3-0.49l1.58-5.88c0.06-0.23,0.04-0.45-0.07-0.64c-0.11-0.2-0.28-0.33-0.5-0.4c-0.24-0.07-0.45-0.05-0.65,0.07\n\tc-0.2,0.11-0.33,0.28-0.39,0.51l-1.58,5.91C13.69,23.68,13.67,23.76,13.67,23.77z M15.3,9.03c0.71-0.67,1.53-1,2.48-1\n\tc0.98,0,1.82,0.35,2.5,1.04c0.69,0.69,1.03,1.53,1.03,2.52c0,0.62-0.17,1.24-0.52,1.85c-0.97-0.97-2.13-1.45-3.49-1.45h-0.33\n\tC16.7,10.81,16.14,9.83,15.3,9.03z M16.92,3.78c0,0.23,0.08,0.43,0.25,0.59c0.17,0.16,0.37,0.24,0.61,0.24\n\tc0.23,0,0.43-0.08,0.59-0.23c0.16-0.16,0.24-0.35,0.24-0.59V1.73c0-0.26-0.08-0.47-0.23-0.63c-0.16-0.16-0.35-0.24-0.59-0.24\n\tc-0.25,0-0.46,0.08-0.62,0.25s-0.24,0.37-0.24,0.62V3.78z M22.45,6.06c0,0.24,0.09,0.44,0.27,0.59c0.14,0.16,0.32,0.24,0.55,0.26\n\tc0.23,0.02,0.44-0.07,0.62-0.26l1.44-1.43c0.18-0.17,0.26-0.38,0.26-0.63c0-0.24-0.08-0.45-0.25-0.61\n\tc-0.17-0.16-0.37-0.24-0.61-0.24c-0.21,0-0.4,0.08-0.58,0.25l-1.43,1.44C22.54,5.6,22.45,5.81,22.45,6.06z M23.26,17.91\n\tc0,0.24,0.08,0.45,0.24,0.63l0.65,0.63c0.18,0.14,0.38,0.21,0.6,0.21l0.02,0.02c0.23,0,0.42-0.08,0.58-0.24\n\tc0.16-0.16,0.24-0.37,0.24-0.61c0-0.24-0.09-0.43-0.26-0.58l-0.62-0.66c-0.18-0.16-0.39-0.24-0.62-0.24s-0.43,0.08-0.59,0.25\n\tS23.26,17.67,23.26,17.91z M24.72,11.58c0,0.24,0.09,0.43,0.26,0.59c0.18,0.18,0.38,0.26,0.62,0.26h2.03c0.24,0,0.44-0.08,0.61-0.25\n\tc0.17-0.17,0.25-0.37,0.25-0.6c0-0.24-0.08-0.44-0.25-0.61s-0.37-0.26-0.61-0.26H25.6c-0.24,0-0.44,0.09-0.62,0.26\n\tC24.8,11.14,24.72,11.34,24.72,11.58z\"/>\n</svg>",
  "day-snow": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M1.58,16.93c0,0.86,0.21,1.67,0.64,2.41c0.42,0.74,1,1.34,1.74,1.79c0.73,0.45,1.54,0.69,2.4,0.71\n\tc0.11,0,0.17-0.06,0.17-0.17v-1.33c0-0.12-0.06-0.19-0.17-0.19c-0.85-0.04-1.58-0.38-2.18-1.02s-0.9-1.37-0.9-2.21\n\tc0-0.82,0.28-1.54,0.85-2.16c0.57-0.61,1.26-0.97,2.1-1.07l0.53-0.06c0.12,0,0.18-0.06,0.18-0.19l0.08-0.51\n\tc0.11-1.09,0.56-2,1.36-2.73c0.8-0.73,1.75-1.09,2.85-1.09c1.09,0,2.04,0.36,2.85,1.09c0.82,0.73,1.28,1.63,1.38,2.7l0.07,0.58\n\tc0,0.11,0.06,0.17,0.17,0.17h1.61c0.9,0,1.67,0.32,2.31,0.96c0.64,0.64,0.96,1.4,0.96,2.29c0,0.84-0.3,1.57-0.9,2.21\n\tc-0.6,0.63-1.33,0.97-2.17,1.02c-0.12,0-0.19,0.06-0.19,0.19v1.33c0,0.11,0.06,0.17,0.19,0.17c1.33-0.04,2.45-0.54,3.38-1.5\n\tc0.93-0.96,1.39-2.09,1.39-3.41c0-0.76-0.14-1.43-0.43-2.03C22.6,13.95,23,12.85,23,11.6c0-0.94-0.23-1.81-0.7-2.61\n\tc-0.47-0.8-1.11-1.44-1.91-1.91s-1.68-0.7-2.62-0.7c-1.54,0-2.83,0.58-3.87,1.73c-0.81-0.44-1.71-0.66-2.69-0.66\n\tc-1.41,0-2.65,0.44-3.74,1.31s-1.78,1.99-2.09,3.34c-1.12,0.28-2.03,0.86-2.74,1.75C1.93,14.75,1.58,15.77,1.58,16.93z M7.92,20.98\n\tc0,0.24,0.08,0.44,0.24,0.61c0.16,0.17,0.35,0.25,0.59,0.25c0.23,0,0.43-0.08,0.59-0.25c0.16-0.17,0.24-0.37,0.24-0.61\n\tc0-0.23-0.08-0.42-0.24-0.58s-0.35-0.24-0.59-0.24c-0.23,0-0.43,0.08-0.59,0.24S7.92,20.76,7.92,20.98z M7.92,24.61\n\tc0,0.21,0.08,0.4,0.24,0.57c0.18,0.16,0.37,0.24,0.58,0.24c0.24,0,0.43-0.08,0.59-0.23c0.16-0.16,0.23-0.35,0.23-0.58\n\tc0-0.24-0.08-0.43-0.24-0.59c-0.16-0.16-0.35-0.23-0.59-0.23c-0.23,0-0.43,0.08-0.59,0.23C8,24.17,7.92,24.37,7.92,24.61z\n\t M9.97,4.68c0,0.24,0.08,0.44,0.24,0.59l0.66,0.66c0.16,0.16,0.34,0.25,0.53,0.25c0.21,0.03,0.41-0.04,0.61-0.22\n\tc0.2-0.18,0.3-0.39,0.3-0.63c0-0.24-0.08-0.46-0.24-0.64l-0.64-0.61c-0.15-0.17-0.34-0.25-0.58-0.25c-0.25,0-0.46,0.08-0.63,0.25\n\tC10.05,4.24,9.97,4.44,9.97,4.68z M11.1,22.9c0,0.22,0.08,0.42,0.24,0.6c0.16,0.16,0.36,0.24,0.58,0.24c0.24,0,0.44-0.08,0.6-0.24\n\ts0.25-0.36,0.25-0.6c0-0.23-0.08-0.43-0.25-0.6s-0.37-0.25-0.6-0.25c-0.23,0-0.42,0.08-0.58,0.25S11.1,22.67,11.1,22.9z M11.1,19.3\n\tc0,0.23,0.08,0.42,0.24,0.58s0.36,0.24,0.58,0.24c0.24,0,0.44-0.08,0.6-0.24c0.17-0.16,0.25-0.35,0.25-0.59\n\tc0-0.23-0.08-0.43-0.25-0.59s-0.37-0.24-0.6-0.24c-0.23,0-0.42,0.08-0.58,0.24S11.1,19.07,11.1,19.3z M11.1,26.56\n\tc0,0.22,0.08,0.41,0.24,0.57c0.17,0.17,0.36,0.25,0.58,0.25c0.24,0,0.44-0.08,0.6-0.23c0.17-0.16,0.25-0.35,0.25-0.59\n\ts-0.08-0.44-0.25-0.6c-0.17-0.17-0.37-0.25-0.6-0.25c-0.22,0-0.41,0.08-0.58,0.25C11.18,26.13,11.1,26.33,11.1,26.56z M14.32,20.98\n\tc0,0.24,0.08,0.44,0.24,0.61c0.16,0.17,0.36,0.25,0.59,0.25s0.43-0.08,0.59-0.25c0.16-0.17,0.24-0.37,0.24-0.61\n\tc0-0.23-0.08-0.42-0.24-0.58s-0.35-0.24-0.59-0.24s-0.43,0.08-0.59,0.24S14.32,20.76,14.32,20.98z M14.32,24.61\n\tc0,0.21,0.08,0.4,0.23,0.57c0.18,0.16,0.38,0.24,0.6,0.24c0.24,0,0.43-0.08,0.59-0.23c0.16-0.16,0.23-0.35,0.23-0.58\n\tc0-0.24-0.08-0.43-0.24-0.59c-0.16-0.16-0.35-0.23-0.59-0.23c-0.24,0-0.44,0.08-0.6,0.24C14.4,24.18,14.32,24.38,14.32,24.61z\n\t M15.3,9.06c0.69-0.66,1.51-0.99,2.47-0.99c0.97,0,1.8,0.35,2.48,1.04c0.69,0.69,1.03,1.53,1.03,2.49c0,0.62-0.17,1.24-0.51,1.84\n\tC19.82,12.48,18.66,12,17.3,12h-0.32C16.68,10.83,16.12,9.85,15.3,9.06z M16.9,3.84c0,0.23,0.08,0.43,0.25,0.58s0.37,0.23,0.61,0.23\n\ts0.43-0.08,0.59-0.23c0.16-0.16,0.23-0.35,0.23-0.58V1.8c0-0.24-0.08-0.44-0.24-0.61S18,0.94,17.77,0.94s-0.43,0.09-0.6,0.26\n\tc-0.17,0.17-0.26,0.37-0.26,0.6V3.84z M22.42,6.11c0,0.23,0.08,0.43,0.25,0.59c0.15,0.16,0.34,0.24,0.56,0.26s0.43-0.07,0.62-0.26\n\tl1.43-1.43c0.18-0.18,0.26-0.38,0.26-0.61c0-0.24-0.09-0.44-0.26-0.61c-0.17-0.17-0.37-0.25-0.6-0.25c-0.22,0-0.41,0.08-0.58,0.25\n\tl-1.43,1.46C22.5,5.67,22.42,5.87,22.42,6.11z M23.22,17.91c0,0.25,0.08,0.46,0.24,0.62l0.64,0.63c0.24,0.16,0.46,0.24,0.64,0.24\n\tc0.21,0,0.39-0.09,0.56-0.26c0.17-0.17,0.25-0.38,0.25-0.61c0-0.23-0.09-0.42-0.26-0.58l-0.62-0.65c-0.18-0.16-0.38-0.24-0.61-0.24\n\ts-0.43,0.08-0.59,0.25C23.3,17.47,23.22,17.67,23.22,17.91z M24.67,11.6c0,0.24,0.09,0.43,0.26,0.59c0.17,0.18,0.38,0.27,0.62,0.27\n\th2.02c0.23,0,0.43-0.08,0.6-0.25s0.25-0.37,0.25-0.61c0-0.24-0.08-0.44-0.25-0.6s-0.37-0.25-0.6-0.25h-2.02\n\tc-0.24,0-0.44,0.08-0.62,0.25S24.67,11.37,24.67,11.6z\"/>\n</svg>",
  "day-hail": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M1.48,16.88c0,1.34,0.47,2.49,1.4,3.45s2.07,1.47,3.4,1.53c0.12,0,0.18-0.06,0.18-0.17v-1.34c0-0.12-0.06-0.18-0.18-0.18\n\tc-0.86-0.04-1.59-0.39-2.19-1.03s-0.9-1.4-0.9-2.26c0-0.83,0.28-1.55,0.85-2.17s1.27-0.97,2.1-1.07l0.53-0.04\n\tc0.13,0,0.2-0.06,0.2-0.18l0.07-0.55c0.11-1.08,0.56-1.99,1.37-2.71c0.81-0.73,1.76-1.09,2.86-1.09c1.09,0,2.04,0.36,2.86,1.09\n\tc0.82,0.73,1.29,1.63,1.4,2.71l0.07,0.58c0,0.12,0.06,0.19,0.17,0.19h1.62c0.89,0,1.67,0.32,2.32,0.96c0.65,0.64,0.98,1.4,0.98,2.27\n\tc0,0.87-0.3,1.62-0.91,2.26c-0.61,0.64-1.34,0.98-2.19,1.03c-0.13,0-0.2,0.06-0.2,0.18v1.34c0,0.11,0.07,0.17,0.2,0.17\n\tc1.34-0.04,2.47-0.55,3.39-1.51c0.93-0.97,1.39-2.12,1.39-3.46c0-0.74-0.14-1.41-0.41-2.01c0.79-0.96,1.18-2.07,1.18-3.33\n\tc0-0.94-0.24-1.82-0.71-2.63c-0.48-0.81-1.12-1.45-1.93-1.93c-0.81-0.47-1.69-0.71-2.63-0.71c-1.56,0-2.86,0.58-3.9,1.75\n\tc-0.8-0.44-1.7-0.66-2.71-0.66c-1.41,0-2.67,0.44-3.76,1.31s-1.8,2-2.11,3.37c-1.11,0.26-2.02,0.84-2.74,1.74\n\tC1.84,14.7,1.48,15.73,1.48,16.88z M6.82,23.94c0.1,0.22,0.25,0.37,0.46,0.45c0.2,0.1,0.41,0.11,0.63,0.02\n\tc0.22-0.08,0.37-0.23,0.45-0.45c0.1-0.22,0.11-0.43,0.02-0.65c-0.08-0.21-0.23-0.36-0.45-0.44c-0.2-0.11-0.41-0.12-0.62-0.03\n\tc-0.22,0.09-0.37,0.24-0.47,0.47C6.74,23.49,6.73,23.7,6.82,23.94z M7.46,21.1c0,0.14,0.03,0.27,0.09,0.38\n\tc0.19,0.31,0.49,0.46,0.89,0.46c0.32,0,0.55-0.22,0.69-0.65l1.04-3.22c0.08-0.24,0.06-0.47-0.07-0.67s-0.31-0.33-0.55-0.37\n\tC9.34,16.98,9.13,17,8.93,17.1c-0.2,0.11-0.34,0.28-0.41,0.5l-1.03,3.22C7.47,20.92,7.46,21.02,7.46,21.1z M9.33,26.72\n\tc0,0.13,0.02,0.23,0.05,0.29c0.09,0.22,0.24,0.37,0.45,0.45c0.09,0.05,0.21,0.07,0.35,0.07c0.06,0,0.16-0.02,0.3-0.06\n\tc0.22-0.08,0.38-0.23,0.47-0.45s0.1-0.44,0-0.66c-0.1-0.22-0.25-0.37-0.45-0.45s-0.41-0.08-0.62,0c-0.19,0.07-0.33,0.19-0.42,0.35\n\tC9.37,26.42,9.33,26.58,9.33,26.72z M9.94,4.57c0,0.25,0.08,0.45,0.24,0.6l0.65,0.65c0.16,0.16,0.34,0.25,0.54,0.27\n\tc0.21,0.03,0.41-0.05,0.61-0.23c0.2-0.18,0.3-0.4,0.3-0.64c0-0.24-0.08-0.44-0.24-0.6l-0.64-0.64c-0.19-0.17-0.39-0.25-0.62-0.25\n\tc-0.24,0-0.45,0.08-0.61,0.24C10.02,4.14,9.94,4.34,9.94,4.57z M10.06,24.03c0,0.16,0.05,0.32,0.16,0.48s0.27,0.27,0.48,0.33\n\tc0.11,0.02,0.19,0.04,0.24,0.04c0.15,0,0.28-0.03,0.38-0.08c0.2-0.08,0.34-0.27,0.43-0.57l1.8-6.14c0.07-0.24,0.05-0.45-0.06-0.65\n\tc-0.11-0.2-0.27-0.33-0.5-0.39c-0.24-0.07-0.46-0.05-0.66,0.06c-0.2,0.11-0.34,0.27-0.41,0.51l-1.84,6.19\n\tC10.07,23.92,10.06,24,10.06,24.03z M13.51,23.64c0,0.13,0.02,0.23,0.07,0.31c0.09,0.21,0.24,0.35,0.45,0.44\n\tc0.11,0.05,0.22,0.08,0.35,0.08c0.06,0,0.16-0.02,0.3-0.06c0.23-0.09,0.38-0.23,0.46-0.44c0.08-0.22,0.08-0.43,0-0.63\n\tc-0.08-0.2-0.22-0.35-0.42-0.45c-0.23-0.11-0.44-0.12-0.66-0.03c-0.21,0.09-0.37,0.24-0.48,0.47\n\tC13.53,23.41,13.51,23.51,13.51,23.64z M14.23,21.08c0,0.16,0.05,0.31,0.15,0.45c0.1,0.15,0.26,0.25,0.46,0.31\n\tc0.09,0.02,0.17,0.03,0.25,0.03c0.39,0,0.65-0.2,0.79-0.61l1.03-3.18c0.08-0.23,0.05-0.45-0.07-0.65s-0.29-0.33-0.52-0.39\n\tc-0.24-0.07-0.45-0.05-0.64,0.06s-0.32,0.27-0.4,0.51l-1.02,3.2C14.25,20.94,14.23,21.03,14.23,21.08z M15.3,9\n\tc0.67-0.64,1.5-0.97,2.48-0.97c0.98,0,1.81,0.34,2.5,1.03c0.69,0.68,1.04,1.51,1.04,2.49c0,0.62-0.17,1.24-0.52,1.85\n\tc-0.96-0.96-2.12-1.44-3.51-1.44H17C16.7,10.8,16.14,9.81,15.3,9z M16.92,3.73c0,0.24,0.08,0.44,0.25,0.61\n\tc0.17,0.17,0.37,0.25,0.61,0.25c0.23,0,0.43-0.08,0.59-0.25c0.16-0.17,0.24-0.37,0.24-0.61V1.67c0-0.24-0.08-0.44-0.24-0.61\n\tc-0.16-0.17-0.35-0.25-0.59-0.25c-0.24,0-0.44,0.08-0.61,0.25c-0.17,0.17-0.25,0.37-0.25,0.61V3.73z M22.47,6.02\n\tc0,0.24,0.08,0.44,0.25,0.6c0.15,0.17,0.34,0.26,0.58,0.26c0.23,0,0.44-0.09,0.6-0.26l1.44-1.44c0.18-0.15,0.27-0.35,0.27-0.6\n\tc0-0.24-0.09-0.44-0.26-0.61c-0.17-0.17-0.38-0.25-0.61-0.25c-0.22,0-0.41,0.09-0.57,0.27l-1.45,1.43\n\tC22.56,5.57,22.47,5.78,22.47,6.02z M23.28,17.92c0,0.23,0.08,0.43,0.24,0.6l0.66,0.63c0.14,0.18,0.34,0.27,0.6,0.27\n\tc0.24,0,0.43-0.09,0.57-0.27c0.18-0.16,0.27-0.36,0.27-0.6c0-0.24-0.09-0.44-0.27-0.61l-0.65-0.62c-0.16-0.18-0.35-0.26-0.58-0.26\n\ts-0.43,0.08-0.6,0.25C23.36,17.48,23.28,17.69,23.28,17.92z M24.74,11.55c0,0.24,0.09,0.44,0.26,0.6c0.18,0.18,0.38,0.26,0.62,0.26\n\th2.03c0.24,0,0.44-0.08,0.61-0.25c0.17-0.17,0.26-0.37,0.26-0.61c0-0.23-0.08-0.43-0.25-0.59c-0.17-0.16-0.38-0.24-0.62-0.24h-2.03\n\tc-0.25,0-0.46,0.08-0.63,0.24C24.83,11.12,24.74,11.32,24.74,11.55z\"/>\n</svg>",
  "night-fog": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M2.66,20.92c0,0.23,0.08,0.42,0.25,0.57c0.17,0.16,0.38,0.23,0.62,0.23h18.61c0.24,0,0.44-0.08,0.6-0.23\n\tc0.17-0.16,0.25-0.35,0.25-0.57c0-0.24-0.08-0.45-0.24-0.61c-0.16-0.17-0.37-0.25-0.61-0.25H3.53c-0.24,0-0.44,0.08-0.61,0.25\n\tC2.75,20.48,2.66,20.69,2.66,20.92z M5.27,17.81c0,0.24,0.09,0.43,0.26,0.59c0.14,0.18,0.33,0.27,0.59,0.27h18.61\n\tc0.23,0,0.42-0.08,0.58-0.25s0.23-0.37,0.23-0.61c0-0.23-0.08-0.43-0.23-0.58C25.16,17.08,24.96,17,24.73,17H6.12\n\tc-0.24,0-0.44,0.08-0.6,0.23C5.35,17.39,5.27,17.58,5.27,17.81z M5.42,15.39v-0.05c-0.04,0.15,0,0.22,0.12,0.22h1.44\n\tc0.06,0,0.12-0.05,0.19-0.15c0.24-0.52,0.59-0.94,1.06-1.27c0.47-0.33,0.99-0.52,1.55-0.56l0.53-0.08c0.12,0,0.19-0.06,0.19-0.18\n\tl0.06-0.5c0.11-1.08,0.56-1.97,1.36-2.7c0.8-0.72,1.75-1.08,2.84-1.08c1.07,0,2.02,0.36,2.82,1.07s1.27,1.6,1.38,2.67l0.07,0.57\n\tc0,0.12,0.07,0.18,0.21,0.18h1.58c0.64,0,1.23,0.17,1.75,0.52c0.52,0.34,0.92,0.8,1.17,1.36c0.07,0.1,0.14,0.15,0.22,0.15h1.42\n\tc0.12,0,0.17-0.07,0.15-0.22c-0.22-0.56-0.37-0.91-0.46-1.06c0.72-0.65,1.23-1.51,1.5-2.57l0.17-0.66c0.03-0.06,0.02-0.12-0.01-0.16\n\tc-0.03-0.04-0.07-0.07-0.12-0.07l-0.62-0.22c-0.89-0.26-1.57-0.78-2.04-1.58c-0.47-0.8-0.59-1.65-0.37-2.56l0.13-0.58\n\tc0.05-0.09,0.01-0.17-0.13-0.23l-0.84-0.23c-1.09-0.27-2.17-0.18-3.22,0.26c-1.05,0.44-1.87,1.15-2.47,2.12\n\tc-0.79-0.31-1.56-0.46-2.29-0.46c-1.39,0-2.62,0.44-3.71,1.31s-1.78,1.99-2.1,3.35c-0.84,0.2-1.58,0.6-2.22,1.21\n\tS5.67,14.55,5.42,15.39z M7,23.97c0,0.24,0.09,0.43,0.26,0.59c0.17,0.18,0.37,0.27,0.59,0.27H26.5c0.23,0,0.43-0.08,0.59-0.25\n\tc0.16-0.17,0.24-0.37,0.24-0.61c0-0.23-0.08-0.42-0.24-0.58s-0.36-0.23-0.59-0.23H7.86c-0.24,0-0.44,0.08-0.6,0.23\n\tC7.09,23.55,7,23.74,7,23.97z M18.51,8.7c0.35-0.57,0.82-1.02,1.41-1.33c0.59-0.31,1.21-0.44,1.87-0.38\n\tc-0.07,1.04,0.17,2.02,0.7,2.93c0.54,0.91,1.28,1.58,2.22,2.02c-0.15,0.35-0.4,0.71-0.75,1.07c-0.92-0.76-1.97-1.13-3.14-1.13H20.5\n\tC20.18,10.57,19.52,9.51,18.51,8.7z\"/>\n</svg>",
  "night-lightning": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M4.29,16.93c0,0.66,0.12,1.28,0.38,1.88s0.59,1.11,1.02,1.55s0.94,0.79,1.52,1.05s1.21,0.42,1.87,0.45\n\tc0.12,0,0.18-0.06,0.18-0.17v-1.34c0-0.11-0.06-0.17-0.18-0.17c-0.87-0.06-1.6-0.41-2.19-1.03c-0.59-0.62-0.89-1.37-0.89-2.22\n\tc0-0.84,0.28-1.57,0.85-2.18c0.57-0.62,1.26-0.97,2.1-1.04l0.52-0.06c0.12,0,0.19-0.06,0.19-0.18l0.08-0.52\n\tc0.07-0.71,0.3-1.36,0.69-1.94s0.9-1.04,1.52-1.36s1.29-0.49,2.02-0.49c1.09,0,2.04,0.36,2.85,1.08c0.81,0.72,1.27,1.62,1.39,2.69\n\tl0.07,0.58c0,0.11,0.06,0.17,0.19,0.17h1.6c0.9,0,1.67,0.32,2.32,0.96c0.64,0.64,0.97,1.4,0.97,2.29c0,0.86-0.3,1.6-0.89,2.22\n\tc-0.59,0.62-1.33,0.97-2.19,1.03c-0.13,0-0.2,0.06-0.2,0.17v1.34c0,0.11,0.07,0.17,0.2,0.17c1.34-0.06,2.47-0.57,3.38-1.51\n\tC24.54,19.4,25,18.26,25,16.93c0-0.64-0.16-1.32-0.47-2.06c0.79-0.99,1.19-2.08,1.19-3.27c0-0.95-0.24-1.83-0.71-2.63\n\tc-0.47-0.81-1.11-1.44-1.91-1.91s-1.68-0.7-2.62-0.7c-1.59,0-2.88,0.58-3.87,1.73c-0.81-0.43-1.7-0.64-2.66-0.64\n\tc-1.41,0-2.66,0.44-3.75,1.32s-1.79,2-2.1,3.37c-1.12,0.26-2.03,0.83-2.74,1.72C4.64,14.75,4.29,15.77,4.29,16.93z M11.94,21.55\n\tc-0.02,0.14,0.02,0.21,0.14,0.21h2.17l-1.32,4.17h0.29l4.18-5.58c0.04-0.04,0.05-0.09,0.02-0.14s-0.07-0.07-0.14-0.07H15.1l2.3-4.24\n\tc0.07-0.14,0.03-0.22-0.14-0.22h-2.94c-0.08,0-0.14,0.05-0.21,0.14L11.94,21.55z M18,9.05c0.67-0.66,1.49-0.99,2.47-0.99\n\tc0.98,0,1.81,0.34,2.5,1.03C23.66,9.77,24,10.61,24,11.6c0,0.59-0.17,1.19-0.52,1.8c-0.97-0.93-2.12-1.4-3.45-1.4h-0.31\n\tC19.44,10.81,18.86,9.83,18,9.05z\"/>\n</svg>",
  "night-sprinkle": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M4.22,16.89c0,1.33,0.46,2.48,1.39,3.44s2.06,1.47,3.41,1.53c0.11,0,0.17-0.06,0.17-0.17v-1.37c0-0.13-0.06-0.19-0.17-0.19\n\tc-0.88-0.06-1.61-0.41-2.21-1.03c-0.6-0.62-0.9-1.36-0.9-2.21c0-0.84,0.28-1.58,0.85-2.2c0.57-0.62,1.27-0.97,2.11-1.04l0.52-0.07\n\tc0.12,0,0.19-0.06,0.19-0.19l0.07-0.5c0.11-1.08,0.57-1.99,1.38-2.72s1.77-1.1,2.87-1.1c1.09,0,2.05,0.36,2.86,1.09\n\tc0.81,0.73,1.28,1.64,1.4,2.72l0.06,0.57c0,0.12,0.06,0.18,0.19,0.18h1.6c0.91,0,1.68,0.32,2.32,0.95c0.64,0.63,0.97,1.4,0.97,2.28\n\tc0,0.85-0.3,1.59-0.89,2.21c-0.59,0.62-1.33,0.97-2.19,1.03c-0.14,0-0.21,0.06-0.21,0.19v1.37c0,0.11,0.07,0.17,0.21,0.17\n\tc1.33-0.04,2.46-0.55,3.39-1.51c0.93-0.97,1.39-2.12,1.39-3.45c0-0.74-0.14-1.41-0.43-2.01c0.79-0.96,1.18-2.07,1.18-3.36\n\tc0-0.94-0.24-1.82-0.71-2.63s-1.11-1.45-1.92-1.92c-0.81-0.47-1.68-0.71-2.62-0.71c-1.52,0-2.83,0.58-3.93,1.75\n\tC15.74,7.61,14.85,7.4,13.9,7.4c-1.41,0-2.67,0.44-3.76,1.31s-1.8,2-2.1,3.37c-1.11,0.26-2.02,0.84-2.74,1.74\n\tC4.58,14.71,4.22,15.74,4.22,16.89z M10.15,17.77c0,0.38,0.14,0.7,0.43,0.98c0.28,0.27,0.62,0.41,1.02,0.41s0.73-0.13,1-0.4\n\tc0.27-0.27,0.41-0.6,0.41-0.98c0-0.26-0.12-0.6-0.35-1.02c-0.23-0.42-0.45-0.76-0.66-1c-0.02-0.02-0.08-0.09-0.18-0.2\n\tc-0.1-0.11-0.17-0.19-0.21-0.24l-0.36,0.4c-0.28,0.3-0.53,0.65-0.75,1.05C10.27,17.17,10.15,17.51,10.15,17.77z M13.14,21.76\n\tc0,0.63,0.23,1.18,0.69,1.64c0.46,0.46,1.01,0.69,1.65,0.69c0.64,0,1.2-0.23,1.66-0.69c0.46-0.46,0.69-1.01,0.69-1.64\n\tc0-0.27-0.08-0.59-0.23-0.97c-0.16-0.38-0.34-0.72-0.56-1.04c-0.46-0.59-0.89-1.09-1.29-1.49c-0.06-0.04-0.14-0.13-0.26-0.24\n\tL14.9,18.6c-0.44,0.42-0.85,0.95-1.21,1.56C13.32,20.78,13.14,21.31,13.14,21.76z M14.62,15.06c0,0.27,0.09,0.49,0.28,0.67\n\ts0.43,0.27,0.71,0.27c0.26,0,0.48-0.09,0.66-0.27s0.27-0.4,0.27-0.67c0-0.41-0.31-0.94-0.93-1.61l-0.25,0.26\n\tc-0.19,0.2-0.36,0.43-0.51,0.7C14.69,14.67,14.62,14.89,14.62,15.06z M18.01,9.02c0.67-0.66,1.5-0.99,2.48-0.99\n\tc0.98,0,1.81,0.34,2.49,1.02s1.03,1.51,1.03,2.48c0,0.63-0.17,1.25-0.51,1.85c-1-0.96-2.17-1.44-3.51-1.44H19.7\n\tC19.42,10.76,18.85,9.79,18.01,9.02z\"/>\n</svg>",
  "night-rain": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M4.26,16.93c0,0.66,0.12,1.28,0.38,1.88s0.59,1.11,1.02,1.55c0.43,0.43,0.94,0.79,1.53,1.05s1.21,0.42,1.87,0.45\n\tc0.11,0,0.17-0.06,0.17-0.17v-1.34c0-0.11-0.06-0.17-0.17-0.17c-0.87-0.06-1.6-0.41-2.19-1.03c-0.59-0.62-0.89-1.37-0.89-2.22\n\tc0-0.84,0.28-1.57,0.85-2.19c0.57-0.62,1.26-0.97,2.1-1.04l0.53-0.06c0.13,0,0.2-0.06,0.2-0.19l0.06-0.51\n\tc0.11-1.09,0.56-1.99,1.37-2.71s1.76-1.08,2.86-1.08c1.09,0,2.05,0.36,2.85,1.07c0.81,0.72,1.27,1.61,1.38,2.69l0.07,0.58\n\tc0,0.12,0.06,0.18,0.19,0.18h1.6c0.9,0,1.67,0.32,2.32,0.96s0.97,1.4,0.97,2.29c0,0.86-0.3,1.6-0.89,2.22\n\tc-0.59,0.62-1.33,0.97-2.19,1.03c-0.13,0-0.2,0.06-0.2,0.17v1.34c0,0.11,0.07,0.17,0.2,0.17c1.34-0.06,2.47-0.57,3.39-1.51\n\tc0.92-0.95,1.38-2.09,1.38-3.42c0-0.72-0.14-1.38-0.42-1.99c0.78-0.94,1.17-2.06,1.17-3.36c0-0.94-0.23-1.81-0.7-2.62\n\tc-0.47-0.81-1.11-1.45-1.91-1.92s-1.68-0.71-2.62-0.71c-1.56,0-2.85,0.58-3.88,1.73c-0.88-0.43-1.78-0.65-2.7-0.65\n\tc-1.41,0-2.66,0.44-3.75,1.32s-1.79,2-2.1,3.38c-1.1,0.26-2.01,0.83-2.73,1.73C4.62,14.76,4.26,15.78,4.26,16.93z M9.75,23.61\n\tc0,0.4,0.22,0.66,0.65,0.78c0.21,0.07,0.42,0.05,0.63-0.06c0.21-0.11,0.35-0.28,0.41-0.5l1.5-5.73c0.06-0.22,0.03-0.43-0.09-0.63\n\tc-0.12-0.2-0.3-0.33-0.54-0.4c-0.22-0.07-0.43-0.05-0.63,0.07s-0.33,0.29-0.39,0.52l-1.5,5.7C9.76,23.47,9.75,23.55,9.75,23.61z\n\t M12.34,26.66c0,0.12,0.03,0.24,0.08,0.37c0.1,0.21,0.27,0.35,0.51,0.43c0.02,0,0.06,0,0.1,0.01s0.08,0.01,0.11,0.01s0.06,0,0.09,0\n\tc0.43,0,0.68-0.22,0.76-0.66l2.3-8.74c0.07-0.22,0.05-0.43-0.06-0.63c-0.11-0.2-0.28-0.33-0.5-0.4c-0.24-0.07-0.47-0.05-0.68,0.07\n\ts-0.33,0.29-0.38,0.52l-2.31,8.75C12.35,26.49,12.34,26.58,12.34,26.66z M16.5,23.6c0,0.16,0.05,0.31,0.16,0.47\n\tc0.11,0.16,0.26,0.26,0.45,0.32c0.06,0.02,0.14,0.03,0.23,0.03c0.17,0,0.33-0.05,0.49-0.14c0.16-0.09,0.26-0.24,0.32-0.45l1.5-5.73\n\tc0.08-0.21,0.05-0.41-0.07-0.62c-0.12-0.21-0.29-0.34-0.52-0.41c-0.24-0.07-0.46-0.05-0.66,0.07c-0.2,0.12-0.32,0.29-0.36,0.52\n\tl-1.5,5.7C16.51,23.47,16.5,23.55,16.5,23.6z M18.03,9.08c0.67-0.67,1.49-1,2.48-1c0.98,0,1.81,0.34,2.49,1.02\n\tc0.69,0.68,1.03,1.51,1.03,2.48c0,0.63-0.17,1.24-0.52,1.85C22.56,12.48,21.4,12,20.02,12h-0.31C19.43,10.83,18.87,9.86,18.03,9.08z\n\t\"/>\n</svg>",
  "night-snow": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M4.23,16.89c0,1.33,0.47,2.48,1.4,3.44s2.07,1.47,3.4,1.53c0.12,0,0.18-0.06,0.18-0.17v-1.34c0-0.11-0.06-0.17-0.18-0.17\n\tc-0.86-0.05-1.59-0.39-2.19-1.03c-0.6-0.64-0.9-1.39-0.9-2.26c0-0.83,0.28-1.55,0.85-2.17c0.57-0.61,1.27-0.97,2.1-1.07l0.53-0.04\n\tc0.13,0,0.2-0.06,0.2-0.18l0.07-0.54c0.11-1.08,0.56-1.99,1.37-2.72c0.81-0.73,1.76-1.1,2.85-1.1c1.09,0,2.04,0.37,2.86,1.1\n\tc0.82,0.73,1.28,1.64,1.4,2.72l0.08,0.57c0,0.12,0.06,0.19,0.17,0.19h1.62c0.91,0,1.68,0.32,2.33,0.95c0.64,0.63,0.97,1.4,0.97,2.28\n\tc0,0.86-0.3,1.61-0.91,2.25c-0.61,0.64-1.34,0.99-2.19,1.04c-0.12,0-0.19,0.06-0.19,0.17v1.34c0,0.11,0.06,0.17,0.19,0.17\n\tc1.34-0.04,2.47-0.55,3.4-1.51c0.93-0.97,1.39-2.12,1.39-3.45c0-0.71-0.14-1.38-0.43-2.01c0.79-0.96,1.18-2.07,1.18-3.32\n\tc0-0.95-0.24-1.83-0.71-2.64s-1.11-1.45-1.92-1.92s-1.68-0.7-2.62-0.7c-1.55,0-2.85,0.58-3.89,1.73c-0.81-0.43-1.71-0.65-2.71-0.65\n\tc-1.41,0-2.67,0.44-3.76,1.32s-1.8,2-2.11,3.36c-1.11,0.26-2.02,0.84-2.74,1.74C4.59,14.71,4.23,15.74,4.23,16.89z M10.62,21.01\n\tc0,0.22,0.08,0.41,0.24,0.57c0.17,0.17,0.36,0.25,0.58,0.25c0.23,0,0.43-0.08,0.59-0.23s0.24-0.35,0.24-0.59\n\tc0-0.24-0.08-0.43-0.23-0.59c-0.16-0.16-0.35-0.23-0.59-0.23c-0.24,0-0.43,0.08-0.59,0.23C10.7,20.57,10.62,20.77,10.62,21.01z\n\t M10.62,24.64c0,0.24,0.08,0.43,0.24,0.58c0.16,0.16,0.36,0.24,0.58,0.24c0.24,0,0.43-0.08,0.59-0.23c0.16-0.16,0.23-0.35,0.23-0.59\n\tc0-0.24-0.08-0.44-0.24-0.6s-0.35-0.25-0.59-0.25c-0.23,0-0.43,0.08-0.59,0.25S10.62,24.4,10.62,24.64z M13.81,22.9\n\tc0,0.23,0.08,0.44,0.25,0.61s0.36,0.27,0.58,0.27c0.23,0,0.43-0.09,0.6-0.26c0.17-0.17,0.25-0.38,0.25-0.62\n\tc0-0.22-0.08-0.41-0.25-0.58c-0.17-0.17-0.37-0.25-0.6-0.25c-0.22,0-0.41,0.08-0.58,0.25S13.81,22.68,13.81,22.9z M13.81,19.31\n\tc0,0.23,0.08,0.42,0.24,0.58s0.36,0.24,0.59,0.24c0.24,0,0.44-0.08,0.6-0.24s0.25-0.35,0.25-0.59s-0.08-0.43-0.25-0.6\n\ts-0.37-0.25-0.6-0.25c-0.23,0-0.42,0.08-0.59,0.25S13.81,19.08,13.81,19.31z M13.81,26.58c0,0.23,0.08,0.43,0.25,0.6\n\tc0.17,0.17,0.36,0.25,0.59,0.25c0.23,0,0.43-0.08,0.6-0.25c0.17-0.17,0.25-0.37,0.25-0.6c0-0.22-0.08-0.41-0.25-0.58\n\tc-0.17-0.17-0.37-0.25-0.6-0.25c-0.22,0-0.41,0.08-0.58,0.25C13.9,26.17,13.81,26.36,13.81,26.58z M17.05,21.01\n\tc0,0.21,0.08,0.4,0.24,0.57c0.17,0.17,0.37,0.25,0.6,0.25c0.23,0,0.43-0.08,0.59-0.23c0.16-0.16,0.24-0.35,0.24-0.59\n\tc0-0.24-0.08-0.43-0.23-0.59c-0.16-0.16-0.35-0.23-0.59-0.23c-0.24,0-0.44,0.08-0.6,0.23C17.13,20.57,17.05,20.77,17.05,21.01z\n\t M17.05,24.64c0,0.22,0.08,0.42,0.24,0.58s0.36,0.24,0.6,0.24c0.24,0,0.43-0.08,0.59-0.23c0.16-0.16,0.23-0.35,0.23-0.59\n\tc0-0.24-0.08-0.44-0.24-0.6c-0.16-0.17-0.35-0.25-0.59-0.25c-0.23,0-0.43,0.08-0.6,0.25S17.05,24.4,17.05,24.64z M18.03,9.02\n\tc0.68-0.68,1.5-1.01,2.48-1.01c0.98,0,1.81,0.35,2.5,1.04s1.03,1.53,1.03,2.52c0,0.59-0.17,1.2-0.51,1.84\n\tc-0.96-0.96-2.13-1.44-3.5-1.44h-0.31C19.44,10.8,18.87,9.82,18.03,9.02z\"/>\n</svg>",
  "night-hail": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M4.25,16.89c0,1.33,0.46,2.48,1.39,3.43c0.93,0.96,2.06,1.47,3.4,1.54c0.12,0,0.18-0.06,0.18-0.18v-1.33\n\tc0-0.12-0.06-0.18-0.18-0.18c-0.86-0.04-1.58-0.38-2.18-1.02c-0.6-0.64-0.9-1.39-0.9-2.26c0-0.83,0.28-1.55,0.84-2.17\n\tc0.56-0.61,1.26-0.97,2.1-1.07l0.52-0.07c0.13,0,0.2-0.06,0.2-0.18l0.08-0.51c0.11-1.08,0.56-1.99,1.37-2.71\n\tc0.81-0.73,1.76-1.09,2.85-1.09c1.09,0,2.04,0.37,2.86,1.1s1.28,1.63,1.4,2.71l0.07,0.58c0,0.12,0.06,0.18,0.18,0.18h1.62\n\tc0.91,0,1.68,0.32,2.32,0.95c0.64,0.63,0.96,1.39,0.96,2.29c0,0.87-0.3,1.62-0.9,2.26c-0.6,0.64-1.33,0.98-2.18,1.02\n\tc-0.13,0-0.19,0.06-0.19,0.18v1.33c0,0.12,0.06,0.18,0.19,0.18c0.88-0.03,1.68-0.27,2.41-0.72c0.73-0.45,1.31-1.05,1.73-1.8\n\ts0.63-1.57,0.63-2.44c0-0.74-0.14-1.41-0.43-2.01c0.79-0.96,1.18-2.06,1.18-3.32c0-0.94-0.24-1.82-0.71-2.62\n\tc-0.47-0.81-1.11-1.45-1.92-1.92c-0.81-0.47-1.68-0.71-2.62-0.71c-1.56,0-2.85,0.58-3.88,1.73c-0.82-0.44-1.72-0.66-2.71-0.66\n\tc-1.41,0-2.67,0.44-3.76,1.32s-1.8,2-2.11,3.36c-1.1,0.26-2.01,0.84-2.73,1.74C4.61,14.71,4.25,15.74,4.25,16.89z M9.62,23.87\n\tc0.09,0.22,0.24,0.37,0.46,0.46c0.2,0.1,0.41,0.11,0.62,0.02c0.22-0.08,0.36-0.23,0.45-0.45c0.09-0.22,0.09-0.44,0.01-0.65\n\tc-0.08-0.22-0.23-0.37-0.44-0.47c-0.2-0.08-0.4-0.08-0.61,0.01c-0.21,0.09-0.36,0.23-0.46,0.43C9.54,23.39,9.53,23.61,9.62,23.87z\n\t M10.25,21.04c0,0.16,0.05,0.31,0.15,0.46c0.1,0.15,0.26,0.25,0.46,0.31c0.22,0.07,0.44,0.05,0.65-0.06s0.35-0.29,0.43-0.55\n\tl0.98-3.11c0.07-0.24,0.05-0.47-0.08-0.67c-0.12-0.2-0.31-0.33-0.55-0.38c-0.22-0.07-0.43-0.05-0.62,0.06\n\tc-0.2,0.11-0.33,0.28-0.4,0.5l-1,3.18L10.25,21.04z M12.11,26.64c0,0.07,0.02,0.17,0.06,0.29c0.09,0.22,0.25,0.38,0.46,0.45\n\tc0.08,0.05,0.19,0.08,0.33,0.08c0.06,0,0.16-0.02,0.3-0.06c0.22-0.08,0.38-0.23,0.47-0.45c0.1-0.22,0.1-0.44,0-0.66\n\tc-0.1-0.22-0.25-0.37-0.45-0.46s-0.41-0.09-0.62-0.01c-0.19,0.08-0.33,0.2-0.42,0.36C12.15,26.34,12.11,26.49,12.11,26.64z\n\t M12.85,23.97c0,0.18,0.05,0.33,0.15,0.48c0.1,0.14,0.26,0.24,0.48,0.28c0.02,0,0.06,0.01,0.11,0.02s0.1,0.02,0.13,0.02\n\tc0.43-0.03,0.7-0.24,0.81-0.62l1.76-6.07c0.07-0.24,0.05-0.46-0.06-0.65c-0.11-0.19-0.28-0.32-0.5-0.39\n\tc-0.23-0.07-0.45-0.05-0.65,0.06c-0.2,0.11-0.33,0.28-0.4,0.5l-1.8,6.07c0,0.02,0,0.06-0.01,0.1c-0.01,0.04-0.01,0.08-0.01,0.11\n\tC12.85,23.92,12.85,23.95,12.85,23.97z M16.29,23.57c0,0.1,0.02,0.21,0.05,0.32c0.08,0.21,0.23,0.36,0.46,0.44\n\tc0.09,0.04,0.21,0.07,0.36,0.07c0.12,0,0.22-0.02,0.29-0.06c0.23-0.09,0.38-0.23,0.46-0.43c0.08-0.22,0.08-0.43,0-0.65\n\tc-0.08-0.21-0.22-0.37-0.42-0.48c-0.22-0.08-0.44-0.08-0.65,0.01c-0.22,0.09-0.37,0.23-0.47,0.43\n\tC16.32,23.33,16.29,23.44,16.29,23.57z M17.01,21.03c0,0.36,0.21,0.61,0.62,0.75c0.14,0.04,0.24,0.06,0.3,0.06\n\tc0.12,0,0.23-0.03,0.34-0.08c0.17-0.09,0.31-0.27,0.4-0.55l0.98-3.11c0.08-0.23,0.05-0.45-0.06-0.64c-0.12-0.2-0.29-0.33-0.51-0.4\n\tc-0.23-0.07-0.44-0.05-0.64,0.06c-0.19,0.11-0.33,0.28-0.4,0.5l-0.98,3.13C17.02,20.91,17.01,21.01,17.01,21.03z M18.04,9.02\n\tc0.69-0.66,1.51-0.99,2.48-0.99c0.97,0,1.81,0.35,2.5,1.04c0.69,0.69,1.04,1.53,1.04,2.5c0,0.62-0.17,1.23-0.52,1.84\n\tc-0.98-0.98-2.14-1.47-3.49-1.47h-0.33C19.41,10.78,18.85,9.81,18.04,9.02z\"/>\n</svg>",
  "refresh": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M9.77,15.53c0,0.94,0.24,1.82,0.71,2.62c0.47,0.8,1.11,1.44,1.91,1.9c0.8,0.47,1.67,0.7,2.61,0.7\n\tc0.96,0,1.83-0.23,2.63-0.69c0.8-0.46,1.43-1.09,1.89-1.89c0.46-0.8,0.69-1.68,0.69-2.63c0-0.24-0.08-0.44-0.24-0.61\n\tc-0.16-0.17-0.35-0.25-0.59-0.25c-0.23,0-0.43,0.08-0.6,0.25c-0.17,0.17-0.25,0.37-0.25,0.61c0,0.98-0.35,1.82-1.04,2.51\n\tc-0.69,0.69-1.53,1.04-2.51,1.04c-0.97,0-1.79-0.35-2.47-1.04c-0.68-0.69-1.02-1.53-1.02-2.51c0-0.85,0.26-1.62,0.79-2.31\n\ts1.14-1.06,1.84-1.1l-0.38,0.37c-0.16,0.18-0.24,0.37-0.24,0.58c0,0.22,0.08,0.42,0.24,0.6c0.36,0.35,0.77,0.35,1.21,0l1.84-1.82\n\tc0.16-0.12,0.24-0.33,0.24-0.62c0-0.26-0.08-0.45-0.24-0.57L14.97,8.8c-0.18-0.16-0.37-0.24-0.57-0.24c-0.25,0-0.46,0.08-0.63,0.25\n\tc-0.17,0.17-0.25,0.37-0.25,0.6c0,0.24,0.08,0.45,0.24,0.61l0.38,0.36c-1.25,0.22-2.29,0.82-3.12,1.8S9.77,14.27,9.77,15.53z\"/>\n</svg>",
  "na": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M6.87,18.23h1.94v-3.64h0.02l2.05,3.64h1.99v-6.66h-1.94v3.55h-0.02l-1.94-3.55h-2.1V18.23z M13.39,18.38h1.43l2.61-6.97\n\th-1.42L13.39,18.38z M16.26,18.23h2.07l0.29-0.95h2.12l0.28,0.95h2.13l-2.43-6.66h-2.01L16.26,18.23z M19.07,15.84l0.64-2.04h0.03\n\tl0.6,2.04H19.07z\"/>\n</svg>",
  "wind-beaufort-0": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M5.01,13.5c0,0.18,0.06,0.31,0.17,0.4c0.12,0.11,0.26,0.17,0.42,0.17H16c0.17,0,0.33,0.06,0.46,0.19\n\tc0.13,0.12,0.2,0.28,0.2,0.46s-0.07,0.34-0.2,0.47c-0.13,0.13-0.28,0.2-0.46,0.2c-0.18,0-0.34-0.07-0.47-0.21\n\tc-0.13-0.11-0.26-0.16-0.4-0.16c-0.16,0-0.3,0.05-0.41,0.16c-0.11,0.11-0.16,0.24-0.16,0.39c0,0.16,0.06,0.3,0.17,0.41\n\tc0.36,0.36,0.78,0.53,1.28,0.53s0.91-0.17,1.26-0.52c0.35-0.35,0.52-0.77,0.52-1.27c0-0.49-0.17-0.92-0.52-1.27\n\tc-0.35-0.35-0.77-0.53-1.26-0.53H5.6c-0.16,0-0.3,0.06-0.42,0.17C5.07,13.21,5.01,13.34,5.01,13.5z M5.01,11.48\n\tc0,0.17,0.06,0.3,0.17,0.39c0.12,0.11,0.26,0.16,0.42,0.16h13.81c0.49,0,0.92-0.18,1.27-0.52c0.35-0.35,0.52-0.77,0.52-1.27\n\tc0-0.49-0.17-0.91-0.52-1.26s-0.77-0.52-1.27-0.52c-0.49,0-0.91,0.17-1.27,0.51c-0.11,0.12-0.16,0.27-0.16,0.42\n\tc0,0.16,0.05,0.3,0.16,0.4c0.11,0.1,0.24,0.15,0.4,0.15c0.15,0,0.29-0.05,0.41-0.16c0.12-0.12,0.27-0.18,0.45-0.18\n\tc0.17,0,0.33,0.06,0.46,0.18c0.13,0.12,0.2,0.27,0.2,0.45c0,0.18-0.07,0.34-0.2,0.47c-0.13,0.13-0.28,0.2-0.46,0.2H5.6\n\tc-0.16,0-0.3,0.06-0.42,0.17C5.07,11.18,5.01,11.32,5.01,11.48z M18.27,18.9c0,0.52,0.08,0.98,0.24,1.37s0.38,0.71,0.66,0.94\n\tc0.28,0.23,0.58,0.4,0.91,0.52c0.33,0.11,0.68,0.17,1.05,0.17c0.51,0,0.98-0.09,1.41-0.26c0.43-0.17,0.77-0.4,1.05-0.69\n\tc0.27-0.29,0.51-0.61,0.71-0.95c0.2-0.34,0.35-0.7,0.45-1.08s0.18-0.72,0.23-1.03s0.07-0.6,0.07-0.86c0-0.97-0.27-1.72-0.8-2.25\n\ts-1.24-0.8-2.12-0.8c-0.49,0-0.97,0.12-1.43,0.35s-0.87,0.56-1.23,0.98c-0.36,0.42-0.65,0.94-0.86,1.56\n\tC18.38,17.49,18.27,18.17,18.27,18.9z M20.32,18.96c0-0.15,0.01-0.34,0.04-0.58c0.03-0.23,0.08-0.51,0.16-0.83\n\tc0.08-0.32,0.18-0.62,0.3-0.89c0.12-0.27,0.29-0.5,0.52-0.69c0.22-0.19,0.47-0.29,0.75-0.29c0.27,0,0.49,0.09,0.65,0.26\n\tc0.16,0.17,0.23,0.44,0.23,0.79c0,0.96-0.17,1.78-0.5,2.45s-0.74,1.01-1.23,1.01C20.63,20.19,20.32,19.78,20.32,18.96z\"/>\n</svg>",
  "humidity": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M7.56,17.19c0-0.88,0.24-1.89,0.72-3.03s1.1-2.25,1.86-3.31c1.56-2.06,2.92-3.62,4.06-4.67l0.75-0.72\n\tc0.25,0.26,0.53,0.5,0.83,0.72c0.41,0.42,1.04,1.11,1.88,2.09s1.57,1.85,2.17,2.65c0.71,1.01,1.32,2.1,1.81,3.25\n\ts0.74,2.16,0.74,3.03c0,1-0.19,1.95-0.58,2.86c-0.39,0.91-0.91,1.7-1.57,2.36c-0.66,0.66-1.45,1.19-2.37,1.58\n\tc-0.92,0.39-1.89,0.59-2.91,0.59c-1,0-1.95-0.19-2.86-0.57c-0.91-0.38-1.7-0.89-2.36-1.55c-0.66-0.65-1.19-1.44-1.58-2.35\n\tS7.56,18.23,7.56,17.19z M9.82,14.26c0,0.83,0.17,1.49,0.52,1.99c0.35,0.49,0.88,0.74,1.59,0.74c0.72,0,1.25-0.25,1.61-0.74\n\tc0.35-0.49,0.53-1.15,0.54-1.99c-0.01-0.84-0.19-1.5-0.54-2c-0.35-0.49-0.89-0.74-1.61-0.74c-0.71,0-1.24,0.25-1.59,0.74\n\tC9.99,12.76,9.82,13.42,9.82,14.26z M11.39,14.26c0-0.15,0-0.27,0-0.35s0.01-0.19,0.02-0.33c0.01-0.14,0.02-0.25,0.05-0.32\n\ts0.05-0.16,0.09-0.24c0.04-0.08,0.09-0.15,0.15-0.18c0.07-0.04,0.14-0.06,0.23-0.06c0.14,0,0.25,0.04,0.33,0.12s0.14,0.21,0.17,0.38\n\tc0.03,0.18,0.05,0.32,0.06,0.45s0.01,0.3,0.01,0.52c0,0.23,0,0.4-0.01,0.52c-0.01,0.12-0.03,0.27-0.06,0.45\n\tc-0.03,0.17-0.09,0.3-0.17,0.38s-0.19,0.12-0.33,0.12c-0.09,0-0.16-0.02-0.23-0.06c-0.07-0.04-0.12-0.1-0.15-0.18\n\tc-0.04-0.08-0.07-0.17-0.09-0.24c-0.02-0.08-0.04-0.19-0.05-0.32c-0.01-0.14-0.02-0.25-0.02-0.32S11.39,14.41,11.39,14.26z\n\t M11.98,22.01h1.32l4.99-10.74h-1.35L11.98,22.01z M16.28,19.02c0.01,0.84,0.2,1.5,0.55,2c0.35,0.49,0.89,0.74,1.6,0.74\n\tc0.72,0,1.25-0.25,1.6-0.74c0.35-0.49,0.52-1.16,0.53-2c-0.01-0.84-0.18-1.5-0.53-1.99c-0.35-0.49-0.88-0.74-1.6-0.74\n\tc-0.71,0-1.25,0.25-1.6,0.74C16.47,17.52,16.29,18.18,16.28,19.02z M17.85,19.02c0-0.23,0-0.4,0.01-0.52\n\tc0.01-0.12,0.03-0.27,0.06-0.45s0.09-0.3,0.17-0.38s0.19-0.12,0.33-0.12c0.09,0,0.17,0.02,0.24,0.06c0.07,0.04,0.12,0.1,0.16,0.19\n\tc0.04,0.09,0.07,0.17,0.1,0.24s0.04,0.18,0.05,0.32l0.01,0.32l0,0.34c0,0.16,0,0.28,0,0.35l-0.01,0.32l-0.05,0.32l-0.1,0.24\n\tl-0.16,0.19l-0.24,0.06c-0.14,0-0.25-0.04-0.33-0.12s-0.14-0.21-0.17-0.38c-0.03-0.18-0.05-0.33-0.06-0.45S17.85,19.25,17.85,19.02z\n\t\"/>\n</svg>",
  "cloud-refresh": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M4.63,16.91c0,0.66,0.12,1.28,0.38,1.88c0.25,0.6,0.59,1.11,1.02,1.55c0.43,0.43,0.94,0.79,1.53,1.05\n\tc0.59,0.27,1.21,0.42,1.87,0.45c0.11,0,0.17-0.06,0.17-0.17v-1.33c0-0.12-0.06-0.19-0.17-0.19c-0.87-0.06-1.6-0.41-2.19-1.03\n\ts-0.89-1.36-0.89-2.21c0-0.84,0.28-1.57,0.85-2.19c0.57-0.62,1.26-0.97,2.1-1.04l0.52-0.07c0.13,0,0.2-0.06,0.2-0.17l0.07-0.52\n\tc0.07-0.71,0.3-1.36,0.69-1.95c0.39-0.58,0.9-1.04,1.52-1.37s1.29-0.49,2.01-0.49c1.09,0,2.05,0.36,2.86,1.08\n\tc0.82,0.72,1.28,1.62,1.39,2.7l0.06,0.57c0,0.12,0.06,0.18,0.19,0.18h1.61c0.9,0,1.67,0.32,2.32,0.97c0.64,0.64,0.97,1.41,0.97,2.3\n\tc0,0.85-0.3,1.59-0.89,2.21c-0.59,0.62-1.32,0.97-2.19,1.03c-0.13,0-0.2,0.06-0.2,0.19v1.33c0,0.11,0.07,0.17,0.2,0.17\n\tc1.34-0.06,2.47-0.57,3.39-1.51s1.38-2.09,1.38-3.42c0-0.89-0.22-1.72-0.67-2.48c-0.45-0.76-1.05-1.36-1.81-1.8\n\tc-0.76-0.44-1.59-0.67-2.48-0.67h-0.32c-0.33-1.33-1.04-2.42-2.11-3.28C16.9,7.82,15.67,7.4,14.3,7.4c-1.41,0-2.66,0.44-3.75,1.33\n\ts-1.8,2.01-2.11,3.38c-1.11,0.26-2.02,0.84-2.73,1.74C4.99,14.74,4.63,15.76,4.63,16.91z M10.86,18.18c0,0.74,0.19,1.43,0.56,2.07\n\ts0.88,1.14,1.51,1.51c0.63,0.38,1.32,0.56,2.06,0.56c1.15,0,2.13-0.41,2.95-1.22c0.82-0.82,1.23-1.79,1.23-2.92\n\tc0-0.23-0.08-0.43-0.25-0.6c-0.17-0.17-0.37-0.25-0.61-0.25c-0.24,0-0.44,0.08-0.61,0.25s-0.26,0.37-0.26,0.6\n\tc0,0.67-0.24,1.24-0.72,1.73c-0.48,0.48-1.05,0.72-1.73,0.72c-0.66,0-1.23-0.24-1.71-0.72c-0.48-0.48-0.72-1.06-0.72-1.73\n\tc0-0.6,0.18-1.13,0.53-1.6c0.36-0.47,0.79-0.73,1.31-0.77l-0.41,0.39c-0.15,0.15-0.23,0.34-0.23,0.57c0,0.25,0.07,0.47,0.23,0.66\n\tc0.14,0.15,0.31,0.23,0.53,0.23c0.22,0.01,0.45-0.07,0.7-0.23l1.82-1.87c0.17-0.17,0.25-0.36,0.25-0.58c0-0.25-0.08-0.45-0.25-0.61\n\tl-1.82-1.83c-0.19-0.18-0.39-0.26-0.62-0.26c-0.23,0-0.43,0.08-0.59,0.25c-0.16,0.17-0.24,0.37-0.24,0.61\n\tc0,0.24,0.07,0.43,0.23,0.58l0.35,0.36c-1,0.17-1.83,0.63-2.49,1.4C11.19,16.24,10.86,17.14,10.86,18.18z\"/>\n</svg>",
  "thermometer": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M9.91,19.56c0-0.85,0.2-1.64,0.59-2.38s0.94-1.35,1.65-1.84V5.42c0-0.8,0.27-1.48,0.82-2.03S14.2,2.55,15,2.55\n\tc0.81,0,1.49,0.28,2.04,0.83c0.55,0.56,0.83,1.23,0.83,2.03v9.92c0.71,0.49,1.25,1.11,1.64,1.84s0.58,1.53,0.58,2.38\n\tc0,0.92-0.23,1.78-0.68,2.56s-1.07,1.4-1.85,1.85s-1.63,0.68-2.56,0.68c-0.92,0-1.77-0.23-2.55-0.68s-1.4-1.07-1.86-1.85\n\tS9.91,20.48,9.91,19.56z M11.67,19.56c0,0.93,0.33,1.73,0.98,2.39c0.65,0.66,1.44,0.99,2.36,0.99c0.93,0,1.73-0.33,2.4-1\n\ts1.01-1.46,1.01-2.37c0-0.62-0.16-1.2-0.48-1.73c-0.32-0.53-0.76-0.94-1.32-1.23l-0.28-0.14c-0.1-0.04-0.15-0.14-0.15-0.29V5.42\n\tc0-0.32-0.11-0.59-0.34-0.81C15.62,4.4,15.34,4.29,15,4.29c-0.32,0-0.6,0.11-0.83,0.32c-0.23,0.21-0.34,0.48-0.34,0.81v10.74\n\tc0,0.15-0.05,0.25-0.14,0.29l-0.27,0.14c-0.55,0.29-0.98,0.7-1.29,1.23C11.82,18.35,11.67,18.92,11.67,19.56z M12.45,19.56\n\tc0,0.71,0.24,1.32,0.73,1.82s1.07,0.75,1.76,0.75s1.28-0.25,1.79-0.75c0.51-0.5,0.76-1.11,0.76-1.81c0-0.63-0.22-1.19-0.65-1.67\n\tc-0.43-0.48-0.96-0.77-1.58-0.85V9.69c0-0.06-0.03-0.13-0.1-0.19c-0.07-0.07-0.14-0.1-0.22-0.1c-0.09,0-0.16,0.03-0.21,0.08\n\tc-0.05,0.06-0.08,0.12-0.08,0.21v7.34c-0.61,0.09-1.13,0.37-1.56,0.85C12.66,18.37,12.45,18.92,12.45,19.56z\"/>\n</svg>",
  "barometer": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M7.69,13.2c0-0.99,0.19-1.94,0.58-2.85c0.39-0.91,0.91-1.68,1.57-2.33s1.44-1.17,2.34-1.56c0.9-0.39,1.85-0.58,2.84-0.58\n\tc0.99,0,1.94,0.19,2.85,0.58c0.9,0.39,1.68,0.91,2.33,1.56c0.65,0.65,1.17,1.43,1.56,2.33s0.58,1.85,0.58,2.85\n\tc0,1.62-0.48,3.06-1.44,4.34c-0.96,1.27-2.2,2.14-3.71,2.61v3.29h-4.24v-3.25c-1.54-0.45-2.81-1.32-3.79-2.61S7.69,14.83,7.69,13.2z\n\t M9.3,13.2c0,1.55,0.56,2.88,1.69,3.99c1.11,1.12,2.45,1.68,4.02,1.68c1.03,0,1.99-0.25,2.86-0.76c0.88-0.51,1.57-1.2,2.09-2.07\n\tc0.51-0.87,0.77-1.82,0.77-2.85c0-0.77-0.15-1.5-0.45-2.21s-0.71-1.31-1.22-1.82c-0.51-0.51-1.12-0.92-1.83-1.22\n\tc-0.71-0.3-1.44-0.45-2.21-0.45c-0.77,0-1.5,0.15-2.21,0.45s-1.31,0.71-1.82,1.22c-0.51,0.51-0.92,1.12-1.22,1.82\n\tC9.45,11.7,9.3,12.43,9.3,13.2z M9.88,13.56v-0.72h2.17v0.72H9.88z M10.97,10.02l0.52-0.52l1.52,1.52l-0.52,0.53L10.97,10.02z\n\t M13.5,14.95c0-0.42,0.15-0.78,0.44-1.09c0.29-0.31,0.65-0.47,1.06-0.48l2.73-4.49l0.66,0.35l-2.02,4.83\n\tc0.18,0.25,0.26,0.54,0.26,0.88c0,0.44-0.15,0.81-0.46,1.11c-0.31,0.3-0.68,0.45-1.12,0.45c-0.43,0-0.8-0.15-1.1-0.45\n\tC13.65,15.76,13.5,15.39,13.5,14.95z M14.81,10.28V8.12h0.69v2.17H14.81z M17.75,13.55v-0.74h2.17v0.74H17.75z\"/>\n</svg>",
  "degrees": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M13.19,9.21c0-0.5,0.18-0.93,0.53-1.28c0.36-0.36,0.78-0.53,1.28-0.53c0.49,0,0.92,0.18,1.27,0.53\n\tc0.35,0.36,0.53,0.78,0.53,1.28s-0.18,0.93-0.53,1.29c-0.35,0.36-0.78,0.54-1.27,0.54c-0.49,0-0.92-0.18-1.28-0.54\n\tS13.19,9.71,13.19,9.21z M14.07,9.21c0,0.26,0.09,0.48,0.27,0.67c0.19,0.19,0.41,0.28,0.67,0.28c0.26,0,0.48-0.09,0.67-0.28\n\ts0.28-0.41,0.28-0.67c0-0.26-0.09-0.48-0.28-0.66c-0.19-0.18-0.41-0.28-0.67-0.28c-0.26,0-0.48,0.09-0.67,0.27\n\tC14.16,8.72,14.07,8.94,14.07,9.21z\"/>\n</svg>",
  "time-1": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M3.74,14.47c0-2.04,0.51-3.93,1.52-5.66s2.38-3.1,4.11-4.11s3.61-1.51,5.64-1.51c1.52,0,2.98,0.3,4.37,0.89\n\ts2.58,1.4,3.59,2.4s1.81,2.2,2.4,3.6s0.89,2.85,0.89,4.39c0,1.52-0.3,2.98-0.89,4.37s-1.4,2.59-2.4,3.59s-2.2,1.8-3.59,2.39\n\ts-2.84,0.89-4.37,0.89c-1.53,0-3-0.3-4.39-0.89s-2.59-1.4-3.6-2.4s-1.8-2.2-2.4-3.58S3.74,16,3.74,14.47z M6.22,14.47\n\tc0,2.37,0.86,4.43,2.59,6.18c1.73,1.73,3.79,2.59,6.2,2.59c1.58,0,3.05-0.39,4.39-1.18s2.42-1.85,3.21-3.2s1.19-2.81,1.19-4.39\n\ts-0.4-3.05-1.19-4.4s-1.86-2.42-3.21-3.21s-2.81-1.18-4.39-1.18s-3.05,0.39-4.39,1.18S8.2,8.72,7.4,10.07S6.22,12.89,6.22,14.47z\n\t M14.14,14.47V7.81c0-0.23,0.08-0.43,0.24-0.59s0.36-0.24,0.59-0.24c0.22,0,0.42,0.08,0.59,0.24s0.25,0.36,0.25,0.59v3.53l0.75-1.3\n\tc0.12-0.2,0.29-0.32,0.52-0.38s0.44-0.03,0.64,0.09c0.2,0.11,0.32,0.27,0.39,0.5s0.04,0.43-0.08,0.63l-2.29,3.91\n\tc-0.13,0.35-0.38,0.53-0.76,0.53c-0.23,0-0.43-0.08-0.59-0.24S14.14,14.71,14.14,14.47z\"/>\n</svg>",
  "raindrop": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M9.81,15.25c0,0.92,0.23,1.78,0.7,2.57s1.1,1.43,1.9,1.9c0.8,0.47,1.66,0.71,2.59,0.71c0.93,0,1.8-0.24,2.61-0.71\n\tc0.81-0.47,1.45-1.11,1.92-1.9c0.47-0.8,0.71-1.65,0.71-2.57c0-0.6-0.17-1.31-0.52-2.14c-0.35-0.83-0.77-1.6-1.26-2.3\n\tc-0.44-0.57-0.96-1.2-1.56-1.88c-0.6-0.68-1.65-1.73-1.89-1.97l-1.28,1.29c-0.62,0.6-1.22,1.29-1.79,2.08\n\tc-0.57,0.79-1.07,1.64-1.49,2.55C10.01,13.79,9.81,14.58,9.81,15.25z\"/>\n</svg>",
  "snowflake-cold": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M7.46,14.41c0-0.19,0.07-0.36,0.2-0.5c0.13-0.14,0.29-0.21,0.48-0.21c0.19,0,0.36,0.07,0.49,0.21c0.13,0.14,0.2,0.3,0.2,0.5\n\tc0,0.19-0.07,0.35-0.2,0.48c-0.13,0.13-0.3,0.2-0.48,0.2s-0.35-0.07-0.48-0.2C7.52,14.75,7.46,14.59,7.46,14.41z M9.44,14.41\n\tc0-0.19,0.07-0.36,0.2-0.5c0.13-0.14,0.29-0.21,0.48-0.21h3.23l-2.28-2.28c-0.14-0.12-0.21-0.28-0.21-0.47\n\tc0-0.19,0.07-0.35,0.21-0.49c0.14-0.14,0.3-0.21,0.49-0.21s0.35,0.07,0.49,0.21l2.27,2.27V9.52c0-0.19,0.07-0.36,0.21-0.5\n\ts0.3-0.21,0.5-0.21c0.19,0,0.35,0.07,0.48,0.21c0.13,0.14,0.2,0.3,0.2,0.5v3.23l2.29-2.3c0.14-0.14,0.3-0.21,0.48-0.21\n\tc0.18,0,0.35,0.07,0.49,0.21c0.12,0.14,0.18,0.3,0.18,0.49c0,0.19-0.06,0.35-0.18,0.47l-2.28,2.28h3.23c0.18,0,0.34,0.07,0.47,0.21\n\tc0.13,0.14,0.2,0.3,0.2,0.5c0,0.18-0.07,0.34-0.2,0.47c-0.13,0.13-0.29,0.2-0.47,0.2h-3.23l2.29,2.29c0.12,0.12,0.18,0.28,0.18,0.47\n\ts-0.06,0.35-0.18,0.49c-0.14,0.14-0.31,0.21-0.49,0.21c-0.18,0-0.35-0.07-0.48-0.21l-2.29-2.3v3.24c0,0.19-0.07,0.36-0.2,0.49\n\tc-0.13,0.13-0.29,0.2-0.48,0.2c-0.19,0-0.36-0.07-0.5-0.2c-0.14-0.13-0.21-0.3-0.21-0.49v-3.22l-2.27,2.27\n\tc-0.14,0.14-0.3,0.21-0.49,0.21s-0.35-0.07-0.49-0.21s-0.21-0.3-0.21-0.49s0.07-0.34,0.21-0.47l2.3-2.29h-3.24\n\tc-0.19,0-0.35-0.07-0.48-0.2C9.5,14.75,9.44,14.59,9.44,14.41z M9.45,19.25c0-0.18,0.07-0.35,0.21-0.48\n\tc0.12-0.14,0.28-0.21,0.47-0.21c0.19,0,0.35,0.07,0.49,0.21c0.14,0.14,0.21,0.3,0.21,0.48c0,0.18-0.07,0.35-0.21,0.48\n\tc-0.14,0.14-0.3,0.21-0.49,0.21c-0.19,0-0.35-0.07-0.47-0.21C9.52,19.6,9.45,19.44,9.45,19.25z M9.45,9.54\n\tc0-0.18,0.07-0.35,0.21-0.48c0.12-0.14,0.28-0.21,0.47-0.21c0.19,0,0.35,0.07,0.49,0.21c0.14,0.14,0.21,0.3,0.21,0.48\n\ts-0.07,0.35-0.21,0.49c-0.14,0.14-0.3,0.21-0.49,0.21c-0.19,0-0.35-0.07-0.47-0.21C9.52,9.89,9.45,9.72,9.45,9.54z M14.3,21.25\n\tc0-0.18,0.07-0.34,0.21-0.47c0.14-0.13,0.3-0.2,0.5-0.2c0.19,0,0.35,0.07,0.48,0.2c0.13,0.13,0.2,0.29,0.2,0.47\n\tc0,0.19-0.07,0.36-0.2,0.49c-0.13,0.13-0.29,0.2-0.48,0.2c-0.19,0-0.36-0.07-0.5-0.2C14.37,21.61,14.3,21.45,14.3,21.25z M14.3,7.54\n\tc0-0.19,0.07-0.36,0.21-0.49s0.3-0.2,0.5-0.2c0.19,0,0.35,0.07,0.48,0.2c0.13,0.13,0.2,0.3,0.2,0.49c0,0.18-0.07,0.34-0.2,0.47\n\tc-0.13,0.13-0.29,0.2-0.48,0.2c-0.19,0-0.36-0.07-0.5-0.2C14.37,7.88,14.3,7.72,14.3,7.54z M19.17,19.25c0-0.18,0.07-0.35,0.21-0.48\n\tc0.12-0.14,0.28-0.21,0.47-0.21c0.19,0,0.35,0.07,0.49,0.21c0.14,0.14,0.21,0.3,0.21,0.48c0,0.18-0.07,0.35-0.21,0.48\n\tc-0.14,0.14-0.3,0.21-0.49,0.21c-0.19,0-0.35-0.07-0.47-0.21C19.24,19.6,19.17,19.44,19.17,19.25z M19.17,9.54\n\tc0-0.18,0.07-0.35,0.21-0.48c0.12-0.14,0.28-0.21,0.47-0.21c0.19,0,0.35,0.07,0.49,0.21c0.14,0.14,0.21,0.3,0.21,0.48\n\ts-0.07,0.35-0.21,0.49c-0.14,0.14-0.3,0.21-0.49,0.21c-0.19,0-0.35-0.07-0.47-0.21C19.24,9.89,19.17,9.72,19.17,9.54z M21.17,14.41\n\tc0-0.19,0.07-0.36,0.2-0.5c0.13-0.14,0.3-0.21,0.49-0.21c0.18,0,0.34,0.07,0.47,0.21c0.13,0.14,0.2,0.3,0.2,0.5\n\tc0,0.18-0.07,0.34-0.2,0.47c-0.13,0.13-0.29,0.2-0.47,0.2c-0.19,0-0.36-0.07-0.49-0.2C21.24,14.75,21.17,14.59,21.17,14.41z\"/>\n</svg>",
  "fog": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M2.62,21.05c0-0.24,0.08-0.45,0.25-0.61c0.17-0.16,0.38-0.24,0.63-0.24h18.67c0.25,0,0.45,0.08,0.61,0.24\n\tc0.16,0.16,0.24,0.36,0.24,0.61c0,0.23-0.08,0.43-0.25,0.58c-0.17,0.16-0.37,0.23-0.6,0.23H3.5c-0.25,0-0.46-0.08-0.63-0.23\n\tC2.7,21.47,2.62,21.28,2.62,21.05z M5.24,17.91c0-0.24,0.09-0.44,0.26-0.6c0.15-0.15,0.35-0.23,0.59-0.23h18.67\n\tc0.23,0,0.42,0.08,0.58,0.24c0.16,0.16,0.23,0.35,0.23,0.59c0,0.24-0.08,0.44-0.23,0.6c-0.16,0.17-0.35,0.25-0.58,0.25H6.09\n\tc-0.24,0-0.44-0.08-0.6-0.25C5.32,18.34,5.24,18.14,5.24,17.91z M5.37,15.52c0,0.09,0.05,0.13,0.15,0.13h1.43\n\tc0.06,0,0.13-0.05,0.2-0.16c0.24-0.52,0.59-0.94,1.06-1.27c0.47-0.33,0.99-0.52,1.55-0.56l0.55-0.07c0.11,0,0.17-0.06,0.17-0.18\n\tl0.07-0.5c0.11-1.08,0.56-1.98,1.37-2.7c0.81-0.72,1.76-1.08,2.85-1.08c1.08,0,2.02,0.36,2.83,1.07c0.8,0.71,1.26,1.61,1.37,2.68\n\tl0.08,0.57c0,0.11,0.07,0.17,0.2,0.17h1.59c0.64,0,1.23,0.17,1.76,0.52s0.92,0.8,1.18,1.37c0.07,0.11,0.14,0.16,0.21,0.16h1.43\n\tc0.12,0,0.17-0.07,0.14-0.23c-0.29-1.02-0.88-1.86-1.74-2.51c-0.87-0.65-1.86-0.97-2.97-0.97h-0.32c-0.33-1.33-1.03-2.42-2.1-3.27\n\ts-2.28-1.27-3.65-1.27c-1.4,0-2.64,0.44-3.73,1.32s-1.78,2-2.09,3.36c-0.85,0.2-1.6,0.6-2.24,1.21c-0.64,0.61-1.09,1.33-1.34,2.18\n\tv-0.04C5.37,15.45,5.37,15.48,5.37,15.52z M6.98,24.11c0-0.24,0.09-0.43,0.26-0.59c0.15-0.15,0.35-0.23,0.6-0.23h18.68\n\tc0.24,0,0.44,0.08,0.6,0.23c0.17,0.16,0.25,0.35,0.25,0.58c0,0.24-0.08,0.44-0.25,0.61c-0.17,0.17-0.37,0.25-0.6,0.25H7.84\n\tc-0.23,0-0.43-0.09-0.6-0.26C7.07,24.55,6.98,24.34,6.98,24.11z\"/>\n</svg>",
  "hail": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M4.64,16.9c0,1.33,0.46,2.47,1.39,3.43c0.93,0.96,2.06,1.47,3.4,1.53c0.11,0,0.17-0.06,0.17-0.17v-1.34\n\tc0-0.11-0.06-0.17-0.17-0.17c-0.86-0.04-1.58-0.38-2.18-1.02c-0.6-0.64-0.9-1.39-0.9-2.26c0-0.83,0.28-1.54,0.84-2.16\n\tc0.56-0.61,1.26-0.97,2.09-1.07l0.53-0.03c0.13,0,0.2-0.06,0.2-0.19l0.06-0.53c0.11-1.08,0.56-1.99,1.37-2.71\n\tc0.81-0.73,1.76-1.09,2.85-1.09c1.09,0,2.04,0.36,2.85,1.09c0.81,0.73,1.27,1.63,1.39,2.71l0.08,0.58c0,0.11,0.06,0.17,0.18,0.17\n\th1.61c0.89,0,1.66,0.32,2.31,0.96c0.65,0.64,0.98,1.39,0.98,2.27c0,0.87-0.3,1.62-0.9,2.26c-0.6,0.64-1.33,0.98-2.18,1.02\n\tc-0.13,0-0.2,0.06-0.2,0.17v1.34c0,0.11,0.07,0.17,0.2,0.17c0.87-0.02,1.67-0.26,2.4-0.71c0.73-0.45,1.31-1.05,1.73-1.8\n\tc0.42-0.75,0.63-1.57,0.63-2.44c0-0.89-0.22-1.72-0.67-2.47c-0.44-0.75-1.05-1.35-1.81-1.78S21.29,12,20.4,12h-0.32\n\tc-0.32-1.34-1.03-2.43-2.1-3.28s-2.3-1.28-3.68-1.28c-1.41,0-2.66,0.44-3.75,1.31c-1.09,0.87-1.79,1.99-2.1,3.35\n\tc-1.11,0.26-2.02,0.83-2.73,1.73S4.64,15.75,4.64,16.9z M10.09,24.1c0.09,0.21,0.25,0.37,0.46,0.46c0.2,0.1,0.41,0.11,0.62,0.02\n\tc0.22-0.09,0.36-0.24,0.45-0.45c0.1-0.22,0.11-0.43,0.02-0.64c-0.08-0.21-0.24-0.35-0.45-0.44c-0.2-0.11-0.4-0.12-0.61-0.03\n\tc-0.21,0.09-0.36,0.24-0.46,0.47C10.01,23.66,10.01,23.86,10.09,24.1z M10.72,21.28c0,0.16,0.05,0.31,0.15,0.45\n\tc0.1,0.15,0.26,0.25,0.46,0.32c0.19,0.11,0.4,0.12,0.62,0.01c0.22-0.1,0.37-0.3,0.44-0.6l0.9-3.38c0.06-0.25,0.04-0.47-0.08-0.67\n\tc-0.12-0.2-0.29-0.32-0.53-0.36c-0.08-0.02-0.16-0.03-0.24-0.03c-0.16,0-0.32,0.05-0.47,0.15c-0.15,0.1-0.26,0.25-0.32,0.44\n\tl-0.88,3.39C10.73,21.16,10.72,21.25,10.72,21.28z M12.58,26.87c0,0.12,0.02,0.22,0.06,0.29c0.09,0.22,0.24,0.37,0.45,0.45\n\tc0.09,0.05,0.2,0.08,0.33,0.08c0.06,0,0.16-0.02,0.3-0.06c0.22-0.08,0.38-0.23,0.47-0.45c0.1-0.22,0.1-0.44,0-0.66\n\tc-0.1-0.22-0.25-0.37-0.45-0.46c-0.2-0.09-0.4-0.09-0.62,0c-0.19,0.08-0.32,0.2-0.41,0.36C12.62,26.58,12.58,26.73,12.58,26.87z\n\t M13.31,24.26c0,0.37,0.21,0.61,0.63,0.73c0.11,0.03,0.19,0.04,0.24,0.04c0.15,0,0.28-0.03,0.38-0.08c0.21-0.08,0.35-0.27,0.42-0.57\n\tl1.67-6.29c0.06-0.24,0.04-0.45-0.06-0.65c-0.1-0.19-0.27-0.32-0.49-0.38c-0.08-0.02-0.17-0.03-0.27-0.03\n\tc-0.16,0-0.32,0.05-0.48,0.15c-0.16,0.1-0.26,0.25-0.3,0.44l-1.71,6.34C13.32,24.1,13.31,24.2,13.31,24.26z M16.74,23.8\n\tc0,0.12,0.02,0.23,0.08,0.32c0.08,0.19,0.23,0.34,0.44,0.44c0.11,0.04,0.23,0.07,0.35,0.07c0.06,0,0.16-0.02,0.3-0.06\n\tc0.21-0.08,0.37-0.23,0.46-0.44c0.07-0.22,0.07-0.43-0.01-0.63c-0.08-0.2-0.22-0.35-0.42-0.45c-0.23-0.11-0.44-0.12-0.65-0.03\n\tc-0.21,0.09-0.36,0.24-0.46,0.47C16.77,23.59,16.74,23.69,16.74,23.8z M17.47,21.23c0,0.14,0.05,0.29,0.16,0.45\n\tc0.11,0.16,0.26,0.27,0.45,0.33c0.16,0.03,0.25,0.05,0.27,0.05c0.09,0,0.22-0.03,0.37-0.1c0.2-0.09,0.33-0.27,0.4-0.52l0.9-3.34\n\tc0.02-0.17,0.03-0.26,0.03-0.26c0-0.16-0.05-0.31-0.15-0.46c-0.1-0.15-0.25-0.25-0.45-0.31c-0.09-0.02-0.18-0.03-0.26-0.03\n\tc-0.16,0-0.32,0.05-0.47,0.15s-0.25,0.25-0.31,0.45l-0.9,3.36L17.47,21.23z\"/>\n</svg>",
  "lightning": "<svg fill=\"currentColor\" aria-hidden=\"true\" focusable=\"false\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\"0px\" y=\"0px\"\n\t viewBox=\"0 0 30 30\" style=\"enable-background:new 0 0 30 30;\" xml:space=\"preserve\">\n<path d=\"M7.96,24.51h0.39l6.88-10.18c0.09-0.18,0.04-0.27-0.15-0.27h-2.84l2.99-5.45c0.09-0.18,0.02-0.27-0.2-0.27h-3.81\n\tc-0.11,0-0.2,0.06-0.29,0.18l-2.78,7.4c-0.02,0.18,0.04,0.27,0.19,0.27h2.75L7.96,24.51z M16.46,18.18h0.27l5.22-7.67\n\tc0.05-0.08,0.06-0.15,0.04-0.2s-0.08-0.07-0.17-0.07h-2.1l2.18-4.03c0.12-0.2,0.06-0.3-0.18-0.3h-2.74c-0.13,0-0.23,0.06-0.3,0.19\n\tl-2.08,5.48c-0.03,0.09-0.03,0.16,0.01,0.21c0.04,0.05,0.1,0.07,0.19,0.07h2.04L16.46,18.18z\"/>\n</svg>",
  // wi:sandstorm (Weather Icons, Erik Flowers, OFL-1.1), géométrie Iconify.
  "sandstorm": "<svg xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 30 30\"><path fill=\"currentColor\" d=\"M3.1 16.97c0 .24.09.45.28.62c.16.19.37.28.63.28H18.7c.29 0 .53.1.73.3s.3.45.3.74q0 .435-.3.72c-.2.19-.44.29-.74.29c-.29 0-.54-.1-.73-.29a.76.76 0 0 0-.6-.26c-.25 0-.46.09-.64.26s-.27.38-.27.61c0 .25.09.46.28.63c.56.55 1.22.83 1.96.83q1.17 0 2.01-.81c.56-.54.83-1.19.83-1.97s-.28-1.44-.84-2s-1.23-.84-2-.84H4.01a.9.9 0 0 0-.64.26q-.27.255-.27.63m0-3.28c0 .23.09.43.28.61c.17.18.38.26.63.26h20.04c.78 0 1.45-.27 2.01-.82c.56-.54.84-1.2.84-1.97s-.28-1.44-.84-1.99s-1.23-.83-2.01-.83c-.77 0-1.42.27-1.95.8c-.18.16-.27.38-.27.67c0 .26.09.47.26.63q.255.24.63.24q.36 0 .63-.24c.19-.21.42-.31.7-.31c.29 0 .53.1.73.3s.3.44.3.73q0 .435-.3.72c-.2.19-.44.29-.73.29H4.01a.91.91 0 0 0-.91.91m1.57 6.92c0 .24.08.43.24.58c.16.16.36.24.58.24c.24 0 .45-.08.62-.23s.25-.35.25-.59c0-.23-.09-.43-.26-.6a.84.84 0 0 0-.61-.25c-.22 0-.42.08-.58.25q-.24.255-.24.6m.95-9.93c0 .24.08.43.24.58c.16.16.36.24.58.24c.24 0 .45-.08.61-.23c.17-.16.25-.35.25-.59c0-.23-.09-.43-.25-.6a.84.84 0 0 0-.61-.25c-.22 0-.42.08-.58.25q-.24.255-.24.6m3.03-2.31c0 .24.08.43.24.58c.16.17.36.25.58.25c.24 0 .45-.08.62-.23c.17-.16.25-.35.25-.59c0-.23-.09-.43-.26-.6a.8.8 0 0 0-.61-.25c-.22 0-.42.08-.58.25c-.16.16-.24.36-.24.59m.09 11.6c0 .23.08.43.25.58q.24.24.57.24c.24 0 .45-.08.62-.23c.17-.16.25-.35.25-.59c0-.23-.09-.43-.26-.6a.84.84 0 0 0-.61-.25c-.22 0-.42.08-.58.25q-.24.255-.24.6m4.18-9.83c0 .24.08.43.24.58c.16.16.36.24.58.24c.24 0 .45-.08.62-.23s.25-.35.25-.59c0-.23-.09-.43-.26-.6a.84.84 0 0 0-.61-.25c-.22 0-.42.08-.58.25q-.24.255-.24.6m.32 10.99c0 .23.08.42.25.58q.24.24.57.24c.24 0 .45-.08.62-.23c.17-.16.25-.35.25-.59c0-.23-.09-.43-.26-.6a.84.84 0 0 0-.61-.25c-.22 0-.42.08-.58.25s-.24.37-.24.6m4.48-11.15q0 .345.24.57c.17.17.36.25.58.25c.24 0 .45-.08.62-.23c.17-.16.25-.35.25-.59c0-.23-.09-.43-.26-.6a.84.84 0 0 0-.61-.25c-.22 0-.42.08-.58.25c-.15.17-.24.37-.24.6m5.09 7.06c0 .24.08.43.24.58c.16.16.36.24.58.24c.24 0 .45-.08.62-.23c.17-.16.25-.35.25-.59c0-.23-.09-.43-.26-.6a.82.82 0 0 0-.61-.25c-.23 0-.42.08-.58.25c-.15.17-.24.37-.24.6\"/></svg>"
};


},
"phenomena":function(module,exports,__require){
/* Règles OWD de ressenti, indépendantes du générateur physique Wadjet.
 * Une valeur par catégorie ; aucune humidité ni formule NWS supplémentaire,
 * aucun état Mouillé. Les coefficients sont des conventions de jeu validées.
 * La classification utilise la référence Monde, jamais le résultat corrigé :
 * une baisse de ressenti ne transforme pas sa propre pluie en neige. */
'use strict';
const {uniform,drawKey}=__require("vendor/wadjet/core/rng");
const ICONS=__require("icons");
const CHOICES={
  sky:{clear:'Ciel dégagé',partly:'Ciel partiellement nuageux',covered:'Ciel couvert'},
  wind:{none:'Sans vent',light:'Vent léger',strong:'Vent fort'},
  rain:{none:'Sans pluie',light:'Pluie légère',heavy:'Pluie forte'},
  snow:{none:'Sans neige',light:'Neige légère',heavy:'Neige forte'},
  hail:{none:'Sans grêle',light:'Grêle légère',heavy:'Grêle forte'},
  fog:{none:'Sans brouillard',present:'Brouillard'},
  thunder:{none:'Sans orage',present:'Orage'},
  sandstorm:{none:'Sans tempête',light:'Tempête légère',strong:'Tempête forte',violent:'Tempête violente'}
};
const RULES={sky:{clear:[2,-2],partly:[0,0],covered:[-2,2]},wind:{none:0,light:-2,strong:-5},
  rain:{none:0,light:-1,heavy:-3},snow:{none:0,light:-1,heavy:-3},hail:{none:0,light:-1,heavy:-3},fog:{none:0,present:-4},thunder:{none:0,present:0},sandstorm:{none:0,light:0,strong:0,violent:0}};
// Seuils et fréquences de conception, distincts des coefficients thermiques.
const THRESHOLDS={clearCloud:.25,coveredCloud:.75,lightWindKph:6,strongWindKph:30,heavyPrecipMmH:2.5};
function validateChoices(choices){
  if(choices===undefined)return;
  if(!choices||typeof choices!=='object'||Array.isArray(choices))throw new Error('Choix météo invalides');
  for(const [category,value] of Object.entries(choices)){
    if(!Object.hasOwn(CHOICES,category)||!Object.hasOwn(CHOICES[category],value))throw new Error('Phénomène météo invalide : '+category);
  }
}
function events(m){
  const p=m.precipitation,t=m.temperature;
  const roll=name=>uniform(drawKey(m.provenance.seed,m.regionId,Math.floor((m.dayOrdinal*24+m.hour)/6),'owd-events/1/'+name));
  // Épisodes reproductibles de six heures, soumis aux conditions horaires.
  // Les probabilités sont des réglages OWD, pas des observations terrestres.
  const thunder=m.conditions.includes('thunderstorm')||(p.active&&t!==null&&t>5&&m.cloudCover>=.65&&p.rateMmH>=1&&roll('thunder')<.18);
  const hail=p.type==='hail'||(thunder&&roll('hail')<.15);
  return {thunder,hail};
}
// Un tirage déterministe par tranche de six heures, avec conditions horaires.
const SANDSTORM_CHANCE=[.25,.20,.10,.05];
const SANDSTORM_WIND={light:[30,49.999],strong:[50,69.999],violent:[70,Infinity]};
const SANDSTORM_VISIBILITY={light:1,strong:.3,violent:.05};
function sandstorm(m,selection){
  if(m.regionId!=='abrassar'||m.humidity>=.30||m.precipitation.active||m.wind.speedKph<30||selection.wind!=='strong'||['rain','snow','hail','fog','thunder'].some(k=>selection[k]!=='none'))return 'none';
  const season=Math.floor(((m.dayOrdinal%336+336)%336)/84),roll=uniform(drawKey(m.provenance.seed,m.regionId,Math.floor((m.dayOrdinal*24+m.hour)/6),'owd-events/1/sandstorm'));
  if(roll>=SANDSTORM_CHANCE[season])return 'none';
  return m.wind.speedKph>=70?'violent':m.wind.speedKph>=50?'strong':'light';
}
function classify(m,choices={}){
  validateChoices(choices);
  const e=events(m),p=m.precipitation;
  const force=p.rateMmH>=THRESHOLDS.heavyPrecipMmH?'heavy':'light';
  const automatic={sky:m.cloudCover<THRESHOLDS.clearCloud?'clear':m.cloudCover<THRESHOLDS.coveredCloud?'partly':'covered',
    wind:m.wind.speedKph<THRESHOLDS.lightWindKph?'none':m.wind.speedKph<THRESHOLDS.strongWindKph?'light':'strong',
    rain:p.active&&!['snow','hail'].includes(p.type)?(p.type==='sleet'?'light':force):'none',
    snow:p.active&&['snow','sleet'].includes(p.type)?(p.type==='sleet'?'light':force):'none',
    hail:e.hail?force:'none',
    fog:m.conditions.includes('fog')?'present':'none',thunder:e.thunder?'present':'none'};
  const selection={...automatic,...choices};
  selection.sandstorm=m.regionId==='abrassar'?(choices.sandstorm||sandstorm(m,selection)):'none';
  // Un forçage explicite reste possible pour le MJ. Le sable ne se cumule
  // pas avec une pluie ou un orage forcé, et utilise une seule perte de vent.
  if(selection.sandstorm!=='none'){selection.wind='strong';for(const k of ['rain','snow','hail','fog','thunder'])selection[k]='none';}
  return selection;
}
function evaluate(selection,isDay){
  validateChoices(selection);
  return Object.keys(CHOICES).map(category=>{
    const id=selection[category]|| (category==='sky'?'partly':'none'),rule=RULES[category][id];
    return {category,id,label:CHOICES[category][id],modifier:Array.isArray(rule)?rule[isDay?0:1]:rule};
  });
}
function iconName(category,id,isDay){
  const prefix=isDay?'day-':'night-';
  if(category==='sky')return id==='clear'?(isDay?'day-sunny':'night-clear'):id==='partly'?(isDay?'day-cloudy':'night-partly-cloudy'):'cloudy';
  if(id==='none')return null;
  if(category==='wind')return id==='light'?'windy':'strong-wind';
  if(category==='fog')return prefix+'fog';
  if(category==='thunder')return prefix+'lightning';
  if(category==='sandstorm')return 'sandstorm';
  return prefix+(category==='rain'?(id==='light'?'sprinkle':'rain'):category==='snow'?'snow':'hail');
}
function describe(m,isDay,choices){
  const selection=classify(m,choices),components=evaluate(selection,isDay).map(c=>({...c,icon:iconName(c.category,c.id,isDay)}));
  return {selection,components,modifier:components.reduce((n,c)=>n+c.modifier,0)};
}
module.exports={choices:CHOICES,rules:RULES,thresholds:THRESHOLDS,sandstormChance:SANDSTORM_CHANCE,sandstormWind:SANDSTORM_WIND,sandstormVisibility:SANDSTORM_VISIBILITY,validateChoices,classify,evaluate,describe,iconName,icons:ICONS};


},
"index":function(module,exports,__require){
/* Adaptateur OWD : moteur amont et profils régionaux horaires.
 * La référence est fournie par Monde ; les règles de ressenti sont séparées. */
'use strict';
const generator=__require("vendor/wadjet/core/generator");
const report=__require("vendor/wadjet/core/report");
const rng=__require("vendor/wadjet/core/rng");
const classification=__require("vendor/wadjet/core/classify");
const glyphs=__require("vendor/wadjet/core/glyphs");
const versions=__require("vendor/wadjet/core/version");
const regional=__require("regional");
const profiles=__require("profiles");
const phenomena=__require("phenomena");

const SAISONS=['Printemps','Été','Automne','Hiver'];
const CALENDRIER='owd-336-v1';
function ordinal(n){
  // La préparation interne du moteur peut précéder l'année 1.
  if(!Number.isSafeInteger(n)||Math.abs(n)>Number.MAX_SAFE_INTEGER-512)throw new RangeError('Jour météo invalide');
  return n;
}
function dateToDay(date){
  if(!date||!Number.isInteger(date.annee)||date.annee<1||date.annee>1000000000||!Number.isInteger(date.mois)||date.mois<1||date.mois>12||!Number.isInteger(date.jour)||date.jour<1||date.jour>28)throw new RangeError('Date météo invalide');
  return ordinal((date.annee-1)*336+(date.mois-1)*28+date.jour-1);
}
function timeOf(day){
  ordinal(day);
  const annee=Math.floor(day/336)+1,j=((day%336)+336)%336;
  return {year:annee,yearPhase:(j+0.5)/336,dayOfYear:j,tags:['season:'+SAISONS[Math.floor(j/84)]],moons:[{name:'Lune blanche',phase:(j%28)/28}]};
}
function clone(x){return JSON.parse(JSON.stringify(x));}
function canonical(x){
  if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';
  if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
  return JSON.stringify(x);
}
function createEngine(options){
  if(!options||typeof options.seed!=='string'||!options.seed||typeof options.zoneId!=='string'||!options.zoneId)throw new TypeError('Graine et région météo requises');
  if(!options.climate||!Array.isArray(options.regimes))throw new TypeError('Profil météo requis');
  const cfg={seed:options.seed,zoneId:options.zoneId,climate:clone(options.climate),regimes:clone(options.regimes),timeOf};
  const engine=new generator.Generator(cfg),blocks=new Set();
  const provenance={profileHash:'owd:'+rng.hash53(canonical({climate:cfg.climate,regimes:cfg.regimes})),calendarHash:CALENDRIER};
  const builder={seed:cfg.seed,generatorVersion:versions.GENERATOR_VERSION,provenance};
  // Au plus quatre blocs en mémoire par instance ; aucun historique complet.
  function getReport(day,hour){
    ordinal(day);
    if(hour!==undefined&&(!Number.isFinite(hour)||hour<0||hour>=24))throw new RangeError('Heure météo invalide');
    const block=Math.floor(day/generator.BLOCK);
    if(!blocks.has(block)){
      if(blocks.size===4){engine.clearCache();blocks.clear();}
      blocks.add(block);
    }
    return report.buildReport(engine.day(day),cfg.zoneId,builder,hour);
  }
  function getRange(from,to){
    ordinal(from);ordinal(to);
    if(to<from||to-from>=3660)throw new RangeError('Plage météo invalide');
    const out=[];for(let day=from;day<=to;day++)out.push(getReport(day));return out;
  }
  return Object.freeze({getReport,getRange,clearCache(){engine.clearCache();blocks.clear();},cacheInfo(){return {blocks:blocks.size,maxBlocks:4};}});
}
function deepFreeze(x){Object.values(x).forEach(v=>{if(v&&typeof v==='object')deepFreeze(v);});return Object.freeze(x);}
deepFreeze(profiles);
deepFreeze(phenomena);
const regionalCache=new Map();
function getRegionEngine(regionId,seed='0'){
  if(!Object.prototype.hasOwnProperty.call(profiles,regionId))throw new RangeError('Région météo inconnue');
  const key=JSON.stringify([regionId,seed]);
  if(!regionalCache.has(key)){
    if(regionalCache.size>=6)regionalCache.delete(regionalCache.keys().next().value);
    regionalCache.set(key,regional.createRegionalEngine({regionId,seed,timeOf}));
  }
  return regionalCache.get(key);
}
module.exports=Object.freeze({
  version:'owd-meteo/3',generatorVersion:versions.GENERATOR_VERSION,rngVersion:versions.RNG_VERSION,
  calendar:Object.freeze({id:CALENDRIER,yearLength:336,monthLength:28,dateToDay,timeOf}),
  createEngine,
  profiles,getRegionEngine,phenomena,
  // Les modules originaux restent accessibles pour les futures règles.
  core:Object.freeze({generator,report,rng,classification,glyphs})
});


}
},cache={};
function __require(id){if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;modules[id](m,m.exports,__require);return m.exports;}
const api=__require("index");if(typeof module==="object"&&module.exports)module.exports=api;else root.OwdMeteo=api;
})(typeof window!=="undefined"?window:globalThis);
