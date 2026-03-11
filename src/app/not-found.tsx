import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-zinc-50 dark:bg-zinc-950">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
        Page not found
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        The port or page you’re looking for doesn’t exist.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-5 py-2.5 text-sm font-medium hover:opacity-90"
      >
        Back to map
      </Link>
    </div>
  );
}
