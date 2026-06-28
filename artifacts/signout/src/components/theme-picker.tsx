import { Check, Lock } from "lucide-react";
import { BOARD_THEMES, PREMIUM_THEMES } from "@/lib/themes";

interface ThemePickerProps {
  selectedTheme: string;
  onSelect: (themeId: string) => void;
  isPremium: boolean;
}

export function ThemePicker({ selectedTheme, onSelect, isPremium }: ThemePickerProps) {
  return (
    <div className="space-y-3">
      {!isPremium && (
        <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          <Lock className="h-4 w-4 flex-shrink-0" />
          <span>Upgrade to Premium to unlock custom themes.</span>
        </div>
      )}

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
        {BOARD_THEMES.map((theme) => {
          const locked = theme.isPremiumOnly && !isPremium;
          const active = selectedTheme === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              disabled={locked}
              onClick={() => !locked && onSelect(theme.id)}
              title={locked ? "Premium only" : theme.name}
              className={`relative flex flex-col items-center gap-1.5 rounded-xl border-2 p-2 text-center transition-all focus:outline-none
                ${locked ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:scale-105"}
                ${active ? "border-foreground shadow-md scale-105" : "border-border/50 hover:border-foreground/40"}
              `}
            >
              <div
                className="w-full h-10 rounded-lg"
                style={{ background: theme.swatchStyle }}
              />
              <span className="text-[10px] font-medium leading-tight text-foreground/80 line-clamp-2">
                {theme.emoji} {theme.name}
              </span>
              {active && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-foreground text-background shadow">
                  <Check className="h-3 w-3" />
                </span>
              )}
              {locked && (
                <span className="absolute top-1 right-1">
                  <Lock className="h-3 w-3 text-muted-foreground" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isPremium && (
        <p className="text-xs text-muted-foreground">
          {PREMIUM_THEMES.length} premium themes available.
          {selectedTheme === "default" && " You're using the Classic Blue theme."}
        </p>
      )}
    </div>
  );
}
