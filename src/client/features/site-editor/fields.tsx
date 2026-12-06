/** Controles del constructor de sitios: cada uno enlazado a un valor del borrador. */
import { useId, type CSSProperties, type ReactNode } from 'react';
import { Input } from '@client/components/ui/input';
import { Label } from '@client/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@client/components/ui/select';
import { Switch } from '@client/components/ui/switch';
import { Textarea } from '@client/components/ui/textarea';
import { cn } from '@client/lib/utils';

export function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mt-6 mb-3 text-sm font-semibold first:mt-1">{children}</h3>;
}

export function Hint({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-xs text-muted-foreground', className)}>{children}</p>;
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="mb-4 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <Hint>{hint}</Hint>}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  maxLength,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: ReactNode;
  maxLength?: number;
  type?: 'text' | 'email' | 'tel';
}) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint}>
      <Input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function AreaField({
  label,
  value,
  onChange,
  hint,
  maxLength,
  rows = 6,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: ReactNode;
  maxLength?: number;
  rows?: number;
}) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint}>
      <Textarea id={id} rows={rows} value={value} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function ToggleField({
  label,
  checked,
  onChange,
  disabled,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="mb-3">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <Label htmlFor={id} className={cn(disabled && 'text-muted-foreground')}>
          {label}
        </Label>
        <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
      </div>
      {hint && <Hint>{hint}</Hint>}
    </div>
  );
}

export function SelectField<T extends string | number>({
  label,
  value,
  onChange,
  options,
  hint,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: readonly { value: T; label: string; style?: CSSProperties }[];
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint}>
      <Select value={String(value)} onValueChange={(v) => onChange(options.find((o) => String(o.value) === v)!.value)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={String(o.value)} value={String(o.value)} style={o.style}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <div className="mb-2 flex items-center gap-3 rounded-lg border p-2">
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value.toLowerCase())}
        className="size-10 shrink-0 cursor-pointer rounded-md border-0 bg-transparent p-0"
      />
      <Label htmlFor={id} className="flex min-w-0 flex-col items-start gap-0.5 font-normal">
        <span className="text-sm">{label}</span>
        <span className="font-mono text-xs text-muted-foreground uppercase">{value}</span>
      </Label>
    </div>
  );
}

export function RangeField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  unit = '',
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  unit?: string;
}) {
  const id = useId();
  return (
    <div className="mb-4 space-y-1.5">
      <Label htmlFor={id} className="flex justify-between">
        <span>{label}</span>
        <output htmlFor={id} className="font-mono text-xs text-muted-foreground">
          {value}
          {unit}
        </output>
      </Label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary"
      />
    </div>
  );
}
