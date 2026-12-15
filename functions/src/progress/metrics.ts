export interface PriorProgress {
  positionSeconds?: number;
  watchedSeconds?: number;
  lastHeartbeatAtMs?: number;
  completionVerified?: boolean;
  completed?: boolean;
}

export interface ProgressMetrics {
  positionSeconds: number;
  watchedSeconds: number;
  completed: boolean;
}

export function updateProgressMetrics(
  prior: PriorProgress | undefined,
  requestedPositionSeconds: number,
  durationSeconds: number,
  nowMs: number,
): ProgressMetrics {
  const positionSeconds = Math.min(requestedPositionSeconds, durationSeconds);
  const previousPosition = Math.min(prior?.positionSeconds ?? 0, durationSeconds);
  const previousHeartbeat = prior?.lastHeartbeatAtMs ?? nowMs;
  const elapsedSeconds = Math.min(30, Math.max(0, (nowMs - previousHeartbeat) / 1000));
  const playbackAdvanced = positionSeconds > previousPosition
    && positionSeconds - previousPosition <= elapsedSeconds * 2.5 + 2;
  const watchedSeconds = Math.min(
    durationSeconds,
    (prior?.watchedSeconds ?? 0) + (playbackAdvanced ? elapsedSeconds : 0),
  );

  return {
    positionSeconds,
    watchedSeconds,
    completed: (prior?.completionVerified === true && prior.completed === true)
      || watchedSeconds / durationSeconds >= 0.95,
  };
}
