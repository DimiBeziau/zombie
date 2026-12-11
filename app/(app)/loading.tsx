export default function Loading() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Chargement">
      <div className="skeleton h-14 w-1/2" />
      <div className="skeleton h-24" />
      <div className="skeleton h-24" />
      <div className="skeleton h-24" />
    </div>
  );
}
