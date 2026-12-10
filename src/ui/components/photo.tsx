import { Camera } from 'lucide-react';
import { useObjectUrl } from '../hooks/use-object-url';

export function PhotoPicker({ label, onPick }: { label: string; onPick: (photo: Blob) => void }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-leite bg-white px-4 py-2 text-center font-bold text-leite has-focus-visible:outline-3 has-focus-visible:outline-ouro">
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
  return url && <img src={url} alt="Foto da nota" className="max-h-96 w-full rounded-2xl object-contain" />;
}
