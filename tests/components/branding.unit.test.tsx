import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test, vi } from "vitest";
import Home from "@/app/page";
import { AuthPage } from "@/app/components/auth-page";
import { Brand } from "@/app/components/brand";
import { LocaleProvider } from "@/app/components/locale-provider";
import { translations } from "@/src/lib/translations";

vi.mock("@/app/components/account-status", () => ({ AccountStatus: () => <a href="/login">Sign in</a> }));
vi.mock("@/app/components/auth-form", () => ({ AuthForm: () => null }));

describe("RangerWise branding", () => {
  test("keeps the Forest & Sage app icon and shared logo in sync", () => {
    const { container } = render(<Brand />);
    const logo = container.querySelector("svg");
    const icon = new DOMParser().parseFromString(
      readFileSync(join(process.cwd(), "app/icon.svg"), "utf8"),
      "image/svg+xml",
    ).documentElement;
    expect(logo).not.toBeNull();
    expect(logo?.getAttribute("viewBox")).toBe("0 0 80 80");
    expect(icon.getAttribute("viewBox")).toBe(logo?.getAttribute("viewBox"));
    const shapes = (element: Element) => Array.from(element.children, (child) => ({
      tag: child.localName,
      attributes: Object.fromEntries(Array.from(child.attributes, ({ name, value }) => [name, value])),
    }));
    if (!logo) throw new Error("Brand logo is missing");
    expect(shapes(icon)).toEqual(shapes(logo));
    expect(logo?.querySelector('[fill="#83c9ad"]')).toBeInTheDocument();
  });

  test.each(["en", "fr"] as const)("shows the localized landing page and brand in %s", (locale) => {
    render(<LocaleProvider locale={locale}><Home /></LocaleProvider>);
    expect(screen.getByText("Wise").parentElement).toHaveTextContent("RangerWise");
    expect(screen.getByRole("heading", { name: translations[locale].homeTitle })).toBeInTheDocument();
    expect(screen.getByText(translations[locale].homeDescription)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: translations[locale].homeIllustrationCaption })).toBeInTheDocument();
    expect(screen.getByText(translations[locale].homeIllustrationDescription)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  });

  test.each(["en", "fr"] as const)("uses the brand on authentication pages in %s", (locale) => {
    render(<LocaleProvider locale={locale}><AuthPage mode="login" /></LocaleProvider>);
    expect(screen.getByRole("link", { name: "RangerWise" })).toHaveAttribute("href", "/");
    expect(screen.getByText(translations[locale].loginDescription)).toHaveTextContent("RangerWise");
    expect(screen.queryByText(translations[locale].homeIllustrationDescription)).not.toBeInTheDocument();
  });

  test.each(["en", "fr"] as const)("shows the nature-led illustration on sign-up in %s", (locale) => {
    render(<LocaleProvider locale={locale}><AuthPage mode="signup" /></LocaleProvider>);
    const text = translations[locale];
    expect(screen.getByRole("heading", { name: text.signupTitle })).toBeInTheDocument();
    expect(screen.getByText(text.signupDescription)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: text.homeIllustrationCaption })).toBeInTheDocument();
    expect(screen.getByText(text.homeIllustrationDescription)).toBeInTheDocument();
  });

  test("keeps the approved landing headline in both languages", () => {
    expect(translations.en.homeTitle).toBe("Better information. Better days outside.");
    expect(translations.fr.homeTitle).toBe("Mieux informer. Mieux profiter du plein air.");
  });
});
