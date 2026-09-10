import React, { useState } from "react";
import { motion } from "framer-motion";
import { Leaf, FlaskConical, Plus, Check } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export default function ShopProduct({ product, index, onAdd, added }) {
  const { t } = useLanguage();
  const [addedLocal, setAddedLocal] = useState(false);
  const isHerb = product.category === "hanbang";

  const handleAdd = () => {
    onAdd(product);
    setAddedLocal(true);
    setTimeout(() => setAddedLocal(false), 1500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="bg-card rounded-2xl border border-border overflow-hidden pearl-glow flex flex-col"
    >
      <div className={`aspect-square relative ${isHerb ? "bg-gradient-to-br from-green-50 to-green-100" : "bg-gradient-to-br from-blue-50 to-blue-100"}`}>
        <div className="absolute inset-0 flex items-center justify-center">
          {isHerb ? (
            <Leaf className="w-12 h-12 text-green-500/60" />
          ) : (
            <FlaskConical className="w-12 h-12 text-blue-500/60" />
          )}
        </div>
        <span className={`absolute top-3 start-3 text-sm font-semibold uppercase tracking-wider px-2 py-1 rounded-full ${
          isHerb ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
        }`}>
          {isHerb ? t("routine.hanbang") : t("routine.active")}
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="text-sm font-heading font-semibold text-foreground leading-snug">{product.name}</h3>
        <p className="text-sm text-muted-foreground mt-1">{product.ingredient}</p>
        <p className="text-sm text-muted-foreground/70 mt-1 italic">{product.step}</p>
        <div className="flex items-end justify-between mt-auto pt-4">
          <span className="text-lg font-heading font-bold text-foreground">${product.price}</span>
          <button
            onClick={handleAdd}
            disabled={added}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium transition-all ${
              addedLocal || added
                ? "bg-green-500 text-white"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
          >
            {addedLocal || added ? (
              <><Check className="w-3 h-3" /> {t("shop.added")}</>
            ) : (
              <><Plus className="w-3 h-3" /> {t("shop.add")}</>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}