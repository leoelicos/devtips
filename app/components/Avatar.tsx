import { hue, initials } from '~/lib/text';

export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" style={{ '--h': hue(name) } as React.CSSProperties} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
