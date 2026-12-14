import { Flame } from "lucide-react";

export function FullPageLoader({ label = "Acendendo a brasa..." }: { label?: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-creme">
      <div className="flex flex-col items-center gap-4">
        <div className="relative grid h-16 w-16 place-items-center rounded-2xl bg-carvao-950">
          <Flame className="h-8 w-8 animate-pulse text-brasa-500" strokeWidth={2.2} />
          <span className="absolute inset-0 -z-10 animate-ping rounded-2xl bg-brasa-500/20" />
        </div>
        <p className="text-sm font-medium text-carvao-500">{label}</p>
      </div>
    </div>
  );
}
