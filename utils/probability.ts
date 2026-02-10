/**
 * Probability utilities for weighted random quote selection
 * 
 * The slider interpolates between two extremes:
 * - s = 0 (Extreme A): Each SOURCE has equal probability
 * - s = 1 (Extreme B): Each QUOTE has equal probability
 */

import { Quote } from '@/types';

interface SourceQuoteMap {
  [source: string]: Quote[];
}

/**
 * Groups quotes by their source
 */
export function groupQuotesBySource(quotes: Quote[]): SourceQuoteMap {
  return quotes.reduce((acc, quote) => {
    if (!acc[quote.source]) {
      acc[quote.source] = [];
    }
    acc[quote.source].push(quote);
    return acc;
  }, {} as SourceQuoteMap);
}

/**
 * Calculates the weight for each quote based on the probability balance slider
 * 
 * @param quotes - Array of quotes to calculate weights for
 * @param balance - Slider value from 0 to 1
 *   - 0 = source-weighted (each source has equal probability)
 *   - 1 = quote-weighted (each quote has equal probability)
 * @returns Map of quote ID to its weight
 */
export function calculateQuoteWeights(
  quotes: Quote[],
  balance: number
): Map<string, number> {
  if (quotes.length === 0) {
    return new Map();
  }

  const weights = new Map<string, number>();
  const sourceGroups = groupQuotesBySource(quotes);
  const numSources = Object.keys(sourceGroups).length;
  const totalQuotes = quotes.length;

  // Clamp balance to [0, 1]
  const s = Math.max(0, Math.min(1, balance));

  for (const [source, sourceQuotes] of Object.entries(sourceGroups)) {
    const quotesInSource = sourceQuotes.length;
    
    for (const quote of sourceQuotes) {
      // Linear interpolation between the two extremes:
      // - At s=0: weight = (1/numSources) * (1/quotesInSource) = 1/(numSources * quotesInSource)
      // - At s=1: weight = 1/totalQuotes
      const sourceWeight = (1 - s) * (1 / numSources) * (1 / quotesInSource);
      const quoteWeight = s * (1 / totalQuotes);
      const totalWeight = sourceWeight + quoteWeight;
      
      weights.set(quote.id, totalWeight);
    }
  }

  return weights;
}

/**
 * Selects a random quote using weighted probability
 * 
 * @param quotes - Array of quotes to select from
 * @param balance - Probability balance slider value (0-1)
 * @returns Selected quote or null if no quotes
 */
export function selectRandomQuote(
  quotes: Quote[],
  balance: number
): Quote | null {
  if (quotes.length === 0) {
    return null;
  }

  if (quotes.length === 1) {
    return quotes[0];
  }

  const weights = calculateQuoteWeights(quotes, balance);
  
  // Calculate total weight for normalization
  let totalWeight = 0;
  for (const weight of weights.values()) {
    totalWeight += weight;
  }

  // Generate random value
  let random = Math.random() * totalWeight;

  // Select quote based on weighted probability
  for (const quote of quotes) {
    const weight = weights.get(quote.id) || 0;
    random -= weight;
    if (random <= 0) {
      return quote;
    }
  }

  // Fallback to last quote (shouldn't happen due to floating point)
  return quotes[quotes.length - 1];
}

/**
 * Gets a human-readable description of the current probability distribution
 */
export function getProbabilityDescription(balance: number): string {
  if (balance === 0) {
    return 'Each source has equal chance. Rare sources play more often.';
  } else if (balance === 1) {
    return 'Each quote has equal chance. Prolific sources dominate.';
  } else if (balance < 0.3) {
    return 'Favoring rare sources slightly.';
  } else if (balance < 0.7) {
    return 'Balanced between sources and quotes.';
  } else {
    return 'Favoring prolific sources slightly.';
  }
}

/**
 * Gets the translation key for the current probability distribution
 */
export function getProbabilityDescriptionKey(balance: number): string {
  if (balance === 0) {
    return 'probability.sourceEqual';
  } else if (balance === 1) {
    return 'probability.quoteEqual';
  } else if (balance < 0.3) {
    return 'probability.favorRare';
  } else if (balance < 0.7) {
    return 'probability.balanced';
  } else {
    return 'probability.favorProlific';
  }
}

/**
 * Simulates the distribution to show expected play percentages per source
 * Useful for UI preview
 */
export function simulateDistribution(
  quotes: Quote[],
  balance: number,
  iterations: number = 1000
): Map<string, number> {
  const sourceCounts = new Map<string, number>();
  
  // Initialize counts
  const sources = [...new Set(quotes.map(q => q.source))];
  for (const source of sources) {
    sourceCounts.set(source, 0);
  }

  // Simulate selections
  for (let i = 0; i < iterations; i++) {
    const selected = selectRandomQuote(quotes, balance);
    if (selected) {
      sourceCounts.set(selected.source, (sourceCounts.get(selected.source) || 0) + 1);
    }
  }

  // Convert to percentages
  const percentages = new Map<string, number>();
  for (const [source, count] of sourceCounts) {
    percentages.set(source, (count / iterations) * 100);
  }

  return percentages;
}
