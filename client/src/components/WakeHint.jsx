// client/src/components/WakeHint.jsx
// "Server so raha tha, jag raha hai" wala message (free hosting ke cold start ke liye).
export default function WakeHint({ show }) {
  if (!show) return null;
  return (
    <p role="status" className="mt-3 text-sm bg-indigo-50 text-primary-dark rounded-lg px-3 py-2">
      The server was asleep and is waking up. On the free plan this can take up to a minute. Thanks for your patience!
    </p>
  );
}
