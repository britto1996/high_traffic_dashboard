"use client";

import { memo } from "react";

export type ErrorStateProps = {
  title?: string;
  message?: string;
  onRetry: () => void;
};

function ErrorStateComponent({
  title = "Something went wrong",
  message = "We couldn’t load the latest data.",
  onRetry,
}: ErrorStateProps): React.ReactNode {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-6 text-black dark:border-white/15 dark:bg-black dark:text-white">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-black/70 dark:text-white/70">{message}</p>
      </div>
      <div className="mt-5">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-10 items-center justify-center rounded-full bg-black px-4 text-sm font-medium text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

const ErrorState = memo(ErrorStateComponent);
export default ErrorState;
