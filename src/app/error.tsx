"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[60vh] place-items-center p-8 text-center">
      <div>
        <h1 className="text-4xl font-semibold">Oops — something went a bit melty.</h1>
        <p className="mt-2 text-cocoa/70">Please try again in a moment.</p>
        <button onClick={reset} className="btn-cocoa mt-6">Try again</button>
      </div>
    </div>
  );
}
