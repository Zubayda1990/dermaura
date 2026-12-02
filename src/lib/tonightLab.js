/**
 * Product screening remains fail-closed until every rule is source-linked,
 * independently reviewed, and enforced by the server-side registry.
 *
 * Do not infer GREEN from the absence of a hard-coded pattern. Do not turn
 * static ingredient-name matches into medical, pregnancy, allergy, or
 * compatibility determinations.
 */
export function evaluateTonightProduct(ingredientsText) {
  const hasIngredientList = String(ingredientsText || "").trim().length >= 3;

  return {
    status: "unknown",
    title: hasIngredientList
      ? "لا تتوفر حالياً قواعد توافق معتمدة"
      : "قائمة المكونات غير كافية",
    reasons: [
      hasIngredientList
        ? "لم تُفعّل بعد قواعد فحص منتجات مرتبطة بمصادر موثقة ومراجعة بشكل مستقل. لذلك لا يصدر المختبر تصنيفاً أخضر أو أصفر أو أحمر."
        : "لم تصل قائمة مكونات كافية، ولا يمكن إصدار أي تصنيف.",
    ],
    plan: "UNKNOWN لا تعني أن المنتج آمن أو غير آمن. لا تعتمدي على هذا الفحص لاتخاذ قرار طبي أو متعلق بالحمل أو الحساسية. يلزم الرجوع إلى مختص مؤهل عند وجود سؤال سلامة شخصي.",
    matched: [],
  };
}
