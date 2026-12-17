"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { fieldClass } from "@/components/ui/Field";

/** Group digits with Indonesian thousand separators: 150000 -> "150.000". */
function group(digits: string) {
  return digits ? Number(digits).toLocaleString("id-ID") : "";
}

/**
 * A money field that shows thousand separators while typing (e.g. 150.000)
 * and submits the raw integer via a hidden input, so server actions keep
 * reading a plain number.
 */
export function MoneyInput({
  name,
  id,
  defaultValue,
  placeholder,
  required,
}: {
  name: string;
  id?: string;
  defaultValue?: number;
  placeholder?: string;
  required?: boolean;
}) {
  const [digits, setDigits] = useState(
    defaultValue != null && Number.isFinite(defaultValue) ? String(defaultValue) : "",
  );

  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted">
        Rp
      </span>
      {/* Raw integer that actually gets submitted */}
      <input type="hidden" name={name} value={digits} />
      <input
        id={id}
        inputMode="numeric"
        required={required}
        placeholder={placeholder}
        value={group(digits)}
        onChange={(e) => setDigits(e.target.value.replace(/\D/g, ""))}
        className={cn(fieldClass, "pl-9 tabular-nums")}
      />
    </div>
  );
}
