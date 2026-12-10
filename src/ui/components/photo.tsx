import { Camera } from 'lucide-react';
import { useObjectUrl } from '../hooks/use-object-url';
import { buttonClasses } from './button-classes';

export function PhotoPicker({ label, onPick }: { label: string; onPick: (photo: Blob) => void }) {
  return (
    <label className={`${buttonClasses('secondary')} has-focus-visible:outline-3 has-focus-visible:outline-tinta`}>
      <Camera aria-hidden className="size-6 shrink-0" />
      {label}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const photo = event.target.files?.[0];
          if (photo) onPick(photo);
          event.target.value = '';
        }}
      />
    </label>
  );
}

export function Photo({ photo }: { photo: Blob }) {
  const url = useObjectUrl(photo);
  return url && <img src={url} alt="Foto da nota" className="max-h-96 w-full rounded-3xl object-contain" />;
}
