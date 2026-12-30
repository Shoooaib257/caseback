/** Shown when a guide was picked by kind of watch, not by the exact model. */
export function TypeNote({ brand }: { brand: string }) {
  return (
    <p className="card mt-4 p-4" role="note">
      <strong>Matches this type, not confirmed for your exact {brand}.</strong> Your crown may turn the other way or have a different number of positions. If a step does not do what it says, stop and ask {brand}.
    </p>
  );
}
