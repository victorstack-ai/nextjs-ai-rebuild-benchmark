export function summarizeDurations(msValues) {
  if (!Array.isArray(msValues) || msValues.length === 0) {
    throw new Error("summarizeDurations requires a non-empty array");
  }

  const values = [...msValues].sort((a, b) => a - b);
  const count = values.length;
  const sum = values.reduce((acc, value) => acc + value, 0);
  return {
    count,
    minMs: values[0],
    maxMs: values[count - 1],
    meanMs: Number((sum / count).toFixed(2)),
    medianMs: quantile(values, 0.5),
    p95Ms: quantile(values, 0.95)
  };
}

export function quantile(sortedValues, percentile) {
  if (percentile < 0 || percentile > 1) {
    throw new Error("percentile must be between 0 and 1");
  }
  if (!sortedValues.length) {
    throw new Error("quantile requires values");
  }
  const index = (sortedValues.length - 1) * percentile;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) {
    return sortedValues[lower];
  }
  const weight = index - lower;
  const value = sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
  return Number(value.toFixed(2));
}

export function compareRegression(currentMean, baselineMean, thresholdPct) {
  if (baselineMean === 0) {
    return { pctChange: 0, regression: false };
  }
  const pctChange = Number((((currentMean - baselineMean) / baselineMean) * 100).toFixed(2));
  return {
    pctChange,
    regression: pctChange > thresholdPct
  };
}

