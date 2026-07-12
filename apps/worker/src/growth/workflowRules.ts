export type CommercialLine = { quantity: number; unitPrice: number };

export function commercialLineTotal(lines: readonly CommercialLine[]) {
  return lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
}

export function invoiceTotalFromLines(lines: readonly CommercialLine[], taxTotal = 0, discountTotal = 0) {
  return Math.max(commercialLineTotal(lines) + taxTotal - discountTotal, 0);
}

export function remainingProposalValue(proposalValue: number, invoiceTotals: readonly number[]) {
  return Math.max(proposalValue - invoiceTotals.reduce((sum, total) => sum + total, 0), 0);
}

export function conversionIsComplete(selection: { project: boolean; contract: boolean; invoice: boolean }) {
  return selection.project && selection.contract && selection.invoice;
}
