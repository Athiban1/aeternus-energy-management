import { useForm, type DefaultValues, type FieldValues, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';
import type { Resolver } from 'react-hook-form';
import { Modal } from './index';
import { Button } from '../ui/button';
export interface FormField {
  name: string;
  label: string;
  type?: string;
  options?: { value: string; label: string }[];
  wide?: boolean;
  required?: boolean;
  step?: string;
}
export function RecordForm<T extends FieldValues>({
  title,
  fields,
  schema,
  values,
  onSubmit,
  onClose,
  pending,
}: {
  title: string;
  fields: FormField[];
  schema: ZodType;
  values: DefaultValues<T>;
  onSubmit: (v: T) => void;
  onClose: () => void;
  pending: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<T>({ resolver: zodResolver(schema as never) as Resolver<T>, defaultValues: values });
  return (
    <Modal
      title={title}
      open
      onClose={onClose}
      description="Required fields are marked with an asterisk."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-grid">
          {fields.map((f) => (
            <label className={f.wide ? 'field field-wide' : 'field'} key={f.name}>
              <span>
                {f.label}
                {f.required ? ' *' : ''}
              </span>
              {f.options ? (
                <select {...register(f.name as Path<T>)}>
                  {f.options.map((o) => (
                    <option value={o.value} key={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea rows={3} {...register(f.name as Path<T>)} />
              ) : (
                <input
                  type={f.type ?? 'text'}
                  step={f.step ?? 'any'}
                  {...register(f.name as Path<T>)}
                  aria-invalid={!!errors[f.name]}
                />
              )}
              <small className="field-error">{errors[f.name]?.message as string}</small>
            </label>
          ))}
        </div>
        <div className="form-footer">
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={pending} type="submit">
            {pending ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
