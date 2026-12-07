import type { Control, FieldValues, Path } from 'react-hook-form';
import { Checkbox } from '@client/components/ui/checkbox';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@client/components/ui/form';

/** Autorización de datos personales con enlace a la política de Servigo (campo `privacy_consent`). */
export function ConsentField<T extends FieldValues>({ control }: { control: Control<T> }) {
  return (
    <FormField
      control={control}
      name={'privacy_consent' as Path<T>}
      render={({ field }) => (
        <FormItem className="space-y-1">
          <div className="flex items-start gap-3">
            <FormControl>
              <Checkbox checked={field.value === true} onCheckedChange={(v) => field.onChange(v === true)} />
            </FormControl>
            <FormLabel className="leading-snug font-normal">
              Autorizo a Roquintech a usar mis datos para atender esta solicitud.{' '}
              <a href="/privacidad" target="_blank" rel="noreferrer" className="underline">
                Política de privacidad
              </a>
            </FormLabel>
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
