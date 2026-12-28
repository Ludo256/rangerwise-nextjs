import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test, vi } from "vitest";
import Home from "@/app/page";
import { AuthPage } from "@/app/components/auth/auth-page";
import { Brand } from "@/app/components/shared/brand";
import { LocaleProvider } from "@/app/components/shared/locale-provider";
import { translations } from "@/src/lib/translations";

vi.mock("@/app/components/auth/account-status", () => ({ AccountStatus: () => <a href="/login">Sign in</a> }));
vi.mock("@/app/components/auth/auth-form", () => ({ AuthForm: () => null }));

describe("RangerWise branding", () => {
  test("keeps the Forest & Sage app icon and shared logo in sync", () => {
    const { container } = render(<Brand />);
    const logo = container.querySelector("img");
    const icon = new DOMParser().parseFromString(
      readFileSync(join(process.cwd(), "app/icon.svg"), "utf8"),
      "image/svg+xml",
    ).documentElement;
    const brandMark = new DOMParser().parseFromString(
      readFileSync(join(process.cwd(), "public/illustrations/brand-mark.svg"), "utf8"),
      "image/svg+xml",
    ).documentElement;
    expect(logo).not.toBeNull();
    expect(logo).toHaveAttribute("src", "/illustrations/brand-mark.svg");
    expect(logo).toHaveClass("h-10", "w-10");
    const shapes = (element: Element) => Array.from(element.children, (child) => ({
      tag: child.localName,
      attributes: Object.fromEntries(Array.from(child.attributes, ({ name, value }) => [name, value])),
    }));
    expect(icon.getAttribute("viewBox")).toBe("0 0 80 80");
    expect(brandMark.getAttribute("viewBox")).toBe(icon.getAttribute("viewBox"));
    expect(shapes(icon)).toEqual(shapes(brandMark));
    expect(brandMark.querySelector('[fill="#83c9ad"]')).not.toBeNull();
  });

  test.each(["en", "fr"] as const)("shows the localized landing page and brand in %s", (locale) => {
    render(<LocaleProvider locale={locale}><Home /></LocaleProvider>);
    expect(screen.getByText("Wise").parentElement).toHaveTextContent("RangerWise");
    expect(screen.getByRole("heading", { name: translations[locale].homeTitle })).toBeInTheDocument();
    expect(screen.getByText(translations[locale].homeDescription)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: translations[locale].homeIllustrationCaption })).toBeInTheDocument();
    expect(screen.getByText(translations[locale].homeIllustrationDescription)).toBeInTheDocument();
    expect(screen.getByTestId("park-landscape-illustration")).toHaveAttribute("src", "/illustrations/park-landscape.svg");
    expect(screen.getByTestId("park-landscape-illustration")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  });

  test.each([
    ["en", "login"], ["en", "signup"], ["fr", "login"], ["fr", "signup"],
  ] as const)("shows the larger brand and operations card in %s on %s", (locale, mode) => {
    render(<LocaleProvider locale={locale}><AuthPage mode={mode} searchParams={Promise.resolve({})} /></LocaleProvider>);
    expect(screen.getByRole("link", { name: "RangerWise" })).toHaveAttribute("href", "/");
    const text = translations[locale];
    expect(screen.getByRole("link", { name: "RangerWise" }).querySelector("img")).toHaveClass("h-14", "w-14");
    expect(screen.getByRole("heading", { name: mode === "login" ? text.loginTitle : text.signupTitle })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: text.homeIllustrationCaption })).toBeInTheDocument();
    expect(screen.getByText(text.authIllustrationDescription)).toBeInTheDocument();
    expect(screen.getByTestId("park-operations-illustration")).toHaveAttribute("src", "/illustrations/park-landscape.svg");
    expect(screen.getByTestId("park-operations-illustration")).toHaveAttribute("aria-hidden", "true");
  });

  test("keeps the approved landing headline in both languages", () => {
    expect(translations.en.homeTitle).toBe("Better information. Better days outside.");
    expect(translations.fr.homeTitle).toBe("Mieux informer. Mieux profiter du plein air.");
  });
});
