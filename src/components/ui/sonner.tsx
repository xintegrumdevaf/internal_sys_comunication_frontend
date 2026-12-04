import { useEffect, useState, type CSSProperties } from "react";
import { useTheme } from "@/shared/theme/theme-provider";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const MOBILE_MEDIA_QUERY = "(max-width: 639px)";

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return isMobile;
}

const Toaster = ({ ...props }: ToasterProps) => {
  const isMobile = useIsMobileViewport();
  let theme: "light" | "dark" | "system" = "system";
  try {
    const themeCtx = useTheme();
    theme = themeCtx.theme;
  } catch {
    // Fallback if rendered outside ThemeProvider
    theme = "system";
  }

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position={isMobile ? "bottom-center" : "bottom-right"}
      expand={!isMobile}
      visibleToasts={isMobile ? 1 : 2}
      gap={8}
      offset={{ bottom: 72, right: 20 }}
      mobileOffset={{ bottom: 14, left: 12, right: 12 }}
      style={{ "--width": "356px" } as CSSProperties}
      className="toaster group"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "group toast w-full group-[.toaster]:shadow-xl group-[.toaster]:rounded-xl group-[.toaster]:border group-[.toaster]:p-3.5 sm:group-[.toaster]:p-4 group-[.toaster]:font-sans",
          title: "group-[.toast]:font-semibold group-[.toast]:text-xs",
          description: "group-[.toast]:text-xs group-[.toast]:leading-relaxed opacity-90",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:font-semibold group-[.toast]:text-xs group-[.toast]:rounded-lg group-[.toast]:px-3 group-[.toast]:py-1.5 group-[.toast]:shadow-xs group-[.toast]:cursor-pointer",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground group-[.toast]:text-xs group-[.toast]:rounded-lg group-[.toast]:px-2.5 group-[.toast]:py-1",
          closeButton:
            "!border-border/50 !bg-background/95 !text-foreground/80 hover:!text-foreground hover:!bg-background shadow-xs transition-colors",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
