import { APP_NAME } from "@/lib/brand";

export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`grid h-8 w-8 place-items-center rounded-[9px] font-serif text-lg leading-none font-bold ${
          light ? "bg-white text-brand" : "bg-brand text-white"
        }`}
      >
        ₹
      </span>
      <span
        className={`font-serif text-lg font-semibold tracking-tight ${
          light ? "text-white" : ""
        }`}
      >
        {APP_NAME}
      </span>
    </span>
  );
}