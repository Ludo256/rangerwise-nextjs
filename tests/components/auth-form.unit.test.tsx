import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { AuthForm } from "@/app/components/auth/auth-form";
import { LocaleProvider } from "@/app/components/shared/locale-provider";
import { translations, type Locale } from "@/src/lib/translations";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

function renderAuthForm(locale: Locale, mode: "login" | "signup") {
  render(
    <LocaleProvider locale={locale}>
      <AuthForm mode={mode} />
    </LocaleProvider>,
  );
}

describe("authentication password visibility", () => {
  test.each(["en", "fr"] as const)(
    "toggles the login password with localized labels in %s",
    (locale) => {
      renderAuthForm(locale, "login");
      const text = translations[locale];
      const password = screen.getByLabelText(text.password);

      expect(password).toHaveAttribute("type", "password");
      fireEvent.click(screen.getByRole("button", { name: text.showPassword }));
      expect(password).toHaveAttribute("type", "text");

      fireEvent.click(screen.getByRole("button", { name: text.hidePassword }));
      expect(password).toHaveAttribute("type", "password");
    },
  );

  test("toggles signup and confirmation passwords independently", () => {
    renderAuthForm("en", "signup");
    const text = translations.en;
    const name = screen.getByLabelText(text.name);
    const password = screen.getByLabelText(text.password);
    const confirmation = screen.getByLabelText(text.confirmPassword);

    expect(name).toBeEnabled();
    expect(name).toBeRequired();
    expect(name).toHaveAttribute("name", "name");
    expect(name).toHaveAttribute("maxLength", "100");
    expect(confirmation).toHaveAttribute("minLength", "12");
    expect(confirmation).toHaveAttribute("maxLength", "128");

    fireEvent.click(
      screen.getByRole("button", { name: text.showConfirmPassword }),
    );
    expect(confirmation).toHaveAttribute("type", "text");
    expect(password).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByRole("button", { name: text.showPassword }));
    expect(password).toHaveAttribute("type", "text");
    expect(confirmation).toHaveAttribute("type", "text");
  });
});
