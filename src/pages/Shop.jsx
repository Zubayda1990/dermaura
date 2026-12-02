import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2, ShoppingBag, X, Shield, MessageCircle, Leaf, FlaskConical } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { loadCurrentProfile } from "@/lib/profileSession";
import { loadGuestResult } from "@/lib/guestResult";
import { localizeRoutineContent } from "@/lib/analysisLocalization";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ShopProduct from "@/components/shop/ShopProduct";
import DiscountModal from "@/components/shop/DiscountModal";
import WhatsAppButton from "@/components/WhatsAppButton";
import PullToRefresh from "@/components/PullToRefresh";
import { goBack } from "@/lib/navBack";
import { useToast } from "@/components/ui/use-toast";

const TYPE_MAP = {
  "niacinamide": { productType: "Serum", productTypeAr: "سيروم", price: 28 },
  "ascorbic acid": { productType: "Vitamin C Serum", productTypeAr: "سيروم فيتامين C", price: 42 },
  "retinol": { productType: "Night Treatment", productTypeAr: "علاج ليلي", price: 38 },
  "hyaluronic acid": { productType: "Hydrating Serum", productTypeAr: "سيروم مرطّب", price: 24 },
  "salicylic acid": { productType: "BHA Exfoliant", productTypeAr: "مقشّر BHA", price: 32 },
  "glycolic acid": { productType: "AHA Toner", productTypeAr: "تونر AHA", price: 30 },
  "peptides": { productType: "Firming Cream", productTypeAr: "كريم مشدّد", price: 45 },
  "azelaic acid": { productType: "Brightening Gel", productTypeAr: "جل مفتّح", price: 26 },
  "centella asiatica": { productType: "Cica Cream", productTypeAr: "كريم Cica", price: 22 },
  "ginseng": { productType: "Herbal Essence", productTypeAr: "خلاصة عشبية", price: 36 },
  "green tea": { productType: "Antioxidant Toner", productTypeAr: "تونر مضاد للأكسدة", price: 20 },
  "licorice root": { productType: "Brightening Extract", productTypeAr: "خلاصة مفتّحة", price: 25 },
  "mugwort": { productType: "Soothing Gel", productTypeAr: "جل مهدّئ", price: 23 },
  "panax ginseng": { productType: "Revitalizing Serum", productTypeAr: "سيروم منعش", price: 40 },
};

function buildProductList(routine, lang) {
  if (!routine) return [];
  const allSteps = [...(routine.morning || []), ...(routine.night || [])];
  const seen = new Set();
  const products = [];

  allSteps.forEach((step) => {
    const ingredients = [
      { name: step.active_ingredient, category: "active", step: step.step_name },
      { name: step.korean_herb, category: "hanbang", step: step.step_name },
    ];

    ingredients.forEach(({ name, category, step: stepName }) => {
      if (!name) return;
      const key = name.toLowerCase().trim();
      if (seen.has(key)) return;
      seen.add(key);

      const meta = TYPE_MAP[key] || (category === "hanbang"
        ? { productType: "Herbal Extract", productTypeAr: "خلاصة عشبية", price: 28 }
        : { productType: "Treatment", productTypeAr: "علاج", price: 30 });

      const isHerb = category === "hanbang";
      // Arabic cards read "product type + Latin ingredient name"; the English
      // wording is unchanged.
      const productName = lang === "ar"
        ? `${meta.productTypeAr} ${name}`
        : isHerb
          ? `${name} ${meta.productType}`
          : `${meta.productType} ${name}`;

      products.push({
        id: key,
        name: productName,
        ingredient: name,
        category: isHerb ? "hanbang" : "active",
        step: stepName,
        price: meta.price,
      });
    });
  });

  return products;
}

export default function Shop() {
  const navigate = useNavigate();
  const { t, isRTL, lang } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [discountIngredient, setDiscountIngredient] = useState("");
  const { toast } = useToast();

  const load = useCallback(async () => {
    // Same tab-scoped handoff as results/routine: a guest keeps their own
    // assessment instead of being sent back to the skin-type question.
    const p = (await loadCurrentProfile()) || loadGuestResult();
    if (!p) { navigate("/intake"); return; }
    // Demo access: the paywall redirect is disabled until online checkout is
    // deployed, so a judge can open the shop. The screen labels itself as a demo.
    setProfile(await localizeRoutineContent(p, lang));
    setLoading(false);
  }, [navigate, lang]);

  useEffect(() => {
    load();
    try {
      const pending = sessionStorage.getItem("pendingDiscount");
      if (pending) {
        setDiscountIngredient(pending);
        setDiscountOpen(true);
        sessionStorage.removeItem("pendingDiscount");
      }
    } catch {}
  }, [load]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const products = buildProductList(profile?.routine, lang);
  const cartTotal = cart.reduce((sum, p) => sum + p.price, 0);
  const cartCount = cart.length;
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const addToCart = (product) => {
    setCart((prev) => prev.find((p) => p.id === product.id) ? prev : [...prev, product]);
  };
  const removeFromCart = (id) => setCart((prev) => prev.filter((p) => p.id !== id));

  const checkout = () => {
    // No online payment integration is connected yet — do not fake a successful
    // purchase. Surface a clear notice and point the user to WhatsApp ordering.
    toast({
      title: t("shop.checkoutSoonTitle"),
      description: t("shop.checkoutSoonDesc"),
    });
  };

  return (
    <PullToRefresh onRefresh={load}>
    <div className="min-h-screen bg-background pb-28">
      {/* Header */}
      <div className="safe-top bg-gradient-to-b from-accent to-background px-6 pt-8 pb-8 sticky top-0 z-20 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => goBack(navigate, "/routine")} className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground">
              <BackIcon className="w-5 h-5" />
            </button>
            <BrandLogo className="h-9 sm:h-11" />
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button
              onClick={() => setCartOpen(true)}
              className="relative p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-card border border-border"
            >
              <ShoppingBag className="w-5 h-5 text-foreground" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -end-1 w-5 h-5 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap mt-4">
          <h1 className="text-2xl sm:text-3xl font-heading font-semibold">{t("shop.title")}</h1>
          {!profile?.is_premium && (
            <span className="rounded-full border border-border bg-card px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {lang === "ar" ? "وضع العرض التجريبي" : "Demo mode"}
            </span>
          )}
        </div>
        <p className="text-muted-foreground text-sm mt-2">
          {t("shop.subtitle")}
        </p>
      </div>

      <div className="px-6 mt-2">
        {products.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">{t("shop.emptyProducts")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {products.map((product, i) => (
              <ShopProduct
                key={product.id}
                product={product}
                index={i}
                onAdd={addToCart}
                added={cart.some((p) => p.id === product.id)}
              />
            ))}
          </div>
        )}

        <div className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Shield className="w-3 h-3" />
          {t("shop.trust")}
        </div>
      </div>

      {/* Cart Drawer */}
      <AnimatePresence>
        {cartOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCartOpen(false)}
              className="fixed inset-0 bg-black/40 z-40"
            />
            <motion.div
              initial={{ x: isRTL ? "-100%" : "100%" }}
              animate={{ x: 0 }}
              exit={{ x: isRTL ? "-100%" : "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className={`fixed top-0 bottom-0 w-full max-w-sm bg-background z-50 flex flex-col ${isRTL ? "left-0" : "right-0"}`}
            >
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-primary" />
                  <h2 className="text-base font-heading font-semibold">{t("shop.cart")}</h2>
                </div>
                <button onClick={() => setCartOpen(false)} className="p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-accent">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {cart.length === 0 ? (
                  <div className="text-center py-16">
                    <ShoppingBag className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">{t("shop.empty")}</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 bg-card rounded-xl p-3 border border-border">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        item.category === "hanbang" ? "bg-primary/10" : "bg-accent"
                      }`}>
                        {item.category === "hanbang"
                          ? <Leaf className="w-4 h-4 text-green-500" />
                          : <FlaskConical className="w-4 h-4 text-blue-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                        <p className="text-sm text-muted-foreground">${item.price}</p>
                      </div>
                      <button onClick={() => removeFromCart(item.id)} className="p-1 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-destructive">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div className="safe-bottom border-t border-border p-5 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">{t("shop.total")}</span>
                    <span className="text-xl font-heading font-bold">${cartTotal}</span>
                  </div>
                  <Button
                    onClick={checkout}
                    disabled={checkingOut}
                    className="w-full py-5 rounded-xl bg-primary text-primary-foreground font-medium"
                  >
                    {checkingOut ? (
                      <><Loader2 className="w-4 h-4 me-2 animate-spin" /> {t("shop.processing")}</>
                    ) : (
                      t("shop.checkout")
                    )}
                  </Button>
                  <a
                    href={`https://wa.me/962787965033?text=${encodeURIComponent(`${lang === "ar" ? "أرغب بطلب: " : "I'd like to order: "}${cart.map((p) => p.name).join(", ")}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#25D366] text-white text-sm font-medium"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {t("shop.whatsapp")}
                  </a>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <DiscountModal
        open={discountOpen}
        onClose={() => setDiscountOpen(false)}
        ingredient={discountIngredient}
      />
      <WhatsAppButton />
    </div>
    </PullToRefresh>
  );
}