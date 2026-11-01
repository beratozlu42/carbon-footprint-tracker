export type ReviewActivityFactor = {
  id: number;
  category: string;
};

export type EditableActivityProposal = {
  category: string | null;
  selectedFactorId: string;
  quantityInput: string;
};

export function isReviewActivityReady(
  proposal: EditableActivityProposal,
  factors: ReviewActivityFactor[],
): boolean {
  const factorId = Number(proposal.selectedFactorId);
  const factor = factors.find((item) => item.id === factorId);
  const quantity = Number(proposal.quantityInput);

  return Boolean(
    Number.isSafeInteger(factorId) &&
    factor &&
    factor.category === proposal.category &&
    proposal.quantityInput.trim() !== "" &&
    Number.isFinite(quantity) &&
    quantity >= 0 &&
    quantity <= 99_999_999.9999,
  );
}

export function canConfirmReviewActivities(
  proposals: EditableActivityProposal[],
  factors: ReviewActivityFactor[],
): boolean {
  return proposals.length > 0 && proposals.every((proposal) => isReviewActivityReady(proposal, factors));
}
