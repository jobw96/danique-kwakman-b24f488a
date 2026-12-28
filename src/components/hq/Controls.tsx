import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ReactNode } from "react";
export function HQSelect({
  label,
  value,
  onChange,
  options,
  labels,
  hideLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  labels?: Record<string, string>;
  hideLabel?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <span className={hideLabel ? "sr-only" : "text-sm"}>{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="shadow-none">
          {options.map((v) => (
            <SelectItem key={v} value={v}>
              {labels?.[v] ?? v}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span>{label}</span>
      {children}
    </label>
  );
}
export const inputClass =
  "w-full min-w-0 rounded-md border border-border bg-card px-3 py-2.5 text-sm focus:outline-2 focus:outline-primary";
export const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-md border border-primary bg-card px-4 py-2.5 text-sm disabled:opacity-50";
export const bigButtonClass =
  "flex w-full items-center justify-center gap-3 rounded-md border border-primary bg-card px-4 py-5 text-lg";
export function Message({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm border-l-2 border-primary pl-3 py-2">
      {children}
    </p>
  );
}
