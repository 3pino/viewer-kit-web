// The sound of the video players, for as long as the app runs: muted at startup, then whatever was last set with the controls of a
// player, so that the next video starts the same way. An app whose screen is created anew while it keeps running (a window closed
// to the tray, a second window) hands the sound over with setVideoSound and follows the changes with watchVideoSound.

export type VideoSound = { muted: boolean; volume: number };

let sound: VideoSound = { muted: true, volume: 1 };
const watchers = new Set<(sound: VideoSound) => void>();

/** Takes over a sound that was set elsewhere. It applies from the next video; watchers are not called */
export function setVideoSound(next: VideoSound): void {
  sound = { muted: next.muted, volume: next.volume };
}

/** Calls `changed` when the sound is changed in a player. Returns the function that stops it */
export function watchVideoSound(changed: (sound: VideoSound) => void): () => void {
  watchers.add(changed);
  return () => void watchers.delete(changed);
}

/** For a player, before it loads a file */
export function applyVideoSound(video: HTMLMediaElement): void {
  const { muted, volume } = sound;
  video.muted = muted;
  video.volume = volume;
}

/** For a player, on volumechange. An element with nothing loaded is being set up, not operated */
export function keepVideoSound(video: HTMLMediaElement): void {
  if (!video.getAttribute('src') || (video.muted === sound.muted && video.volume === sound.volume)) return;
  sound = { muted: video.muted, volume: video.volume };
  for (const changed of watchers) changed(sound);
}
