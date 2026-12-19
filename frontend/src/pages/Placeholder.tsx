export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center">
      <h1 className="font-display text-2xl font-normal">{title}</h1>
      <p className="text-muted-foreground">Coming in a later phase.</p>
    </div>
  );
}
