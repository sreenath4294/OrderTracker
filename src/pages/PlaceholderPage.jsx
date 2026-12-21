// Temporary page for screens not built yet.
export default function PlaceholderPage({ title, step }) {
  return (
    <section>
      <h2 className="text-2xl font-bold text-cold">{title}</h2>
      <p className="alert alert-info mt-4">
        {step ? `This screen is built in step ${step}.` : 'This screen is not built yet.'}
      </p>
    </section>
  );
}
