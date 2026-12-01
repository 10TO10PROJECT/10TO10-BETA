import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="bottom-center"
      // 떠 있는 하단 탭(72px + 아래 24px) 위에 뜨도록 올린다.
      offset={112}
      mobileOffset={112}
      toastOptions={{
        classNames: {
          toast:
            // 앱 스낵바와 같은 어두운 배경 + 흰 글자
            "group toast group-[.toaster]:!bg-app-text group-[.toaster]:!text-white group-[.toaster]:!border-transparent group-[.toaster]:!rounded-lg group-[.toaster]:shadow-[0_4px_12px_rgba(0,0,0,0.16)]",
          description: "group-[.toast]:!text-white/80",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
