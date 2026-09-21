import React from "react";
import { Link } from "react-router-dom";
import BrandLogo from "@/components/BrandLogo";
import { useLanguage } from "@/lib/LanguageContext";

export default function PublicFooter() {
  const { t } = useLanguage();

  return (
    <footer className="safe-bottom border-t border-border bg-background mt-auto">
      <div className="max-w-6xl mx-auto px-5 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Brand */}
          <div className="flex flex-col gap-2">
            <BrandLogo className="h-8" />
            <p className="text-sm text-muted-foreground mt-1">
              {t("web.footer.tagline")}
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">
              {t("web.footer.navigation")}
            </h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.nav.home")}
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.nav.howItWorks")}
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.nav.about")}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.nav.contact")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">
              {t("web.footer.legal")}
            </h3>
            <ul className="space-y-2">
              <li>
                <Link to="/privacy" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.footer.privacy")}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.footer.terms")}
                </Link>
              </li>
              <li>
                <Link to="/medical-disclaimer" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.footer.medical")}
                </Link>
              </li>
              <li>
                <Link to="/cookie" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.footer.cookie")}
                </Link>
              </li>
              <li>
                <Link to="/data-deletion" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.footer.dataDeletion")}
                </Link>
              </li>
              <li>
                <Link to="/privacy-officer" className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
                  {t("web.footer.privacyOfficer")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Zabella Global
          </p>
        </div>
      </div>
    </footer>
  );
}