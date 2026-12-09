import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function ThemeSwitcher({ variant = "dots" }) {
  const { theme, setTheme, toggleTheme, themes = {} } = useTheme();
  const themeEntries = Object.entries(themes || {});

  if (variant === "icon") {
    const isDark = theme === "dark";
    return (
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
        aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
        className="flex cursor-pointer items-center rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition-all hover:border-blue-300 hover:text-slate-900 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-blue-800 dark:hover:text-white"
      >
        {isDark ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
      {themeEntries.map(([key, t]) => (
        <button
          key={key}
          onClick={() => setTheme(key)}
          title={t.name}
          className={`h-5 w-5 rounded-full transition ${
            theme === key
              ? `${t.dot} ring-2 ring-offset-1 ring-offset-slate-100 dark:ring-offset-slate-800`
              : "bg-slate-300 dark:bg-slate-600"
          }`}
        />
      ))}
    </div>
  );
}