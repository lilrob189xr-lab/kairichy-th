import GreekIcon, { type GreekIconName } from "@/components/ui/GreekIcon";

// Subtle ancient-Greek icon beside section labels (matched on the existing label text; no copy is changed).
const iconFor: Record<string, GreekIconName> = {
  Categories: "column",
  Selected: "laurel",
  "Our Stores": "column",
  "Our Branches": "column",
  "We Buy": "scales",
};

export default function SectionHead({ label, title, children, onGreen = false, icon }: { label?: string; title: string; children?: React.ReactNode; onGreen?: boolean; icon?: GreekIconName }) {
  const ic = icon ?? (label ? iconFor[label] : undefined);
  return (
    <header className="shead">
      {label && (
        <p className={`label shead__label${onGreen ? " shead__label--green" : ""}`}>
          {ic && <GreekIcon name={ic} size={18} />}
          {label}
        </p>
      )}
      <h2>{title}</h2>
      {children && <div className="reading shead__text">{children}</div>}
    </header>
  );
}
