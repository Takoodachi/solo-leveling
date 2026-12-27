import { Toaster as Sonner } from "sonner"
import { useActiveTheme } from "@/features/settings/hooks/useTheme"
import { useStageOn } from "@/features/gamification/celebration"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  const { mode } = useActiveTheme()
  // Toasts already up when the rank-up sequence opens stay out of sight under it (new ones wait: afterStage)
  const stage = useStageOn()
  return (
    <Sonner
      theme={mode}
      className={stage ? "invisible" : undefined}
      toastOptions={{
        classNames: {
          // pointer-events-auto: an open dialog switches them off for everything outside it
          toast:
            "pointer-events-auto !rounded-2xl !border-foreground/10 !bg-popover !text-sm !text-foreground !shadow-xl",
          title: "!font-semibold",
          description: "!text-muted-foreground",
          actionButton: "!h-9 !bg-transparent !px-2 !text-sm !font-semibold !text-primary",
          cancelButton: "!h-9 !bg-transparent !px-2 !text-sm !text-muted-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
