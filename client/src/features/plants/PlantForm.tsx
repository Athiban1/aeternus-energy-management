import { z } from 'zod';
import { RecordForm, type FormField } from '../../components/common/RecordForm';
import { useSave } from '../../services/api';
import { dateInput, label, plantStatuses } from '../../lib/utils';
import type { Plant } from '../../types';
const coordinate = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === '' || v === null ? null : Number(v)),
    z.number().min(min).max(max).nullable(),
  );
const schema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters'),
  plantCode: z.string().trim().min(2, 'Plant code is required'),
  description: z.string(),
  location: z.string().trim().min(2, 'Location is required'),
  latitude: coordinate(-90, 90),
  longitude: coordinate(-180, 180),
  capacityMWp: z.coerce.number().positive('Capacity must be positive'),
  commissionedDate: z.string().min(1, 'Date is required'),
  status: z.enum(plantStatuses as [string, ...string[]]),
});
const fields: FormField[] = [
  { name: 'name', label: 'Plant name', required: true },
  { name: 'plantCode', label: 'Plant code', required: true },
  { name: 'location', label: 'City / location', required: true },
  { name: 'capacityMWp', label: 'Installed capacity (MWp)', type: 'number', required: true },
  { name: 'latitude', label: 'Latitude', type: 'number' },
  { name: 'longitude', label: 'Longitude', type: 'number' },
  { name: 'commissionedDate', label: 'Commissioning date', type: 'date', required: true },
  {
    name: 'status',
    label: 'Status',
    options: plantStatuses.map((value) => ({ value, label: label(value) })),
  },
  { name: 'description', label: 'Description', type: 'textarea', wide: true },
];
export function PlantForm({ plant, onClose }: { plant?: Plant; onClose: () => void }) {
  const save = useSave(
    plant ? `/plants/${plant.id}` : '/plants',
    plant ? 'PATCH' : 'POST',
    onClose,
  );
  return (
    <RecordForm
      title={plant ? 'Edit solar plant' : 'Add new solar plant'}
      fields={fields}
      schema={schema}
      values={{
        name: plant?.name ?? '',
        plantCode: plant?.plantCode ?? '',
        location: plant?.location ?? '',
        capacityMWp: plant?.capacityMWp ?? '',
        latitude: plant?.latitude ?? '',
        longitude: plant?.longitude ?? '',
        commissionedDate: dateInput(plant?.commissionedDate),
        status: plant?.status ?? 'OPERATIONAL',
        description: plant?.description ?? '',
      }}
      onSubmit={(v) => save.mutate(v)}
      onClose={onClose}
      pending={save.isPending}
    />
  );
}
