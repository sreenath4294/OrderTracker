// Shown when Firebase environment variables are missing. Does not use Firebase.
export default function ConfigError({ missingKeys }) {
  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-2xl font-bold text-cold">Firebase is not configured</h1>
      <p className="mt-3">
        Copy <code className="font-semibold">.env.example</code> to{' '}
        <code className="font-semibold">.env</code>, fill in the values from your Firebase
        project settings, then restart the dev server.
      </p>
      <p className="mt-4 font-semibold">Missing values:</p>
      <ul className="mt-2 list-disc pl-6">
        {missingKeys.map((key) => (
          <li key={key}>
            <code>{key}</code>
          </li>
        ))}
      </ul>
    </main>
  );
}
