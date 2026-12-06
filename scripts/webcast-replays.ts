const REPLAY_WINDOW_SECONDS = 14 * 24 * 60 * 60;

export const webcastEndpoint = () =>
  `broadcasters/saintfieldbaptist/webcasts?pageSize=100&startTime=${Math.floor(Date.now() / 1000) - REPLAY_WINDOW_SECONDS}`;

type Webcast = {
  webcastID: number;
  startTime: number;
  isCompleted: boolean;
  webcastReplay: boolean;
  passwordProtected: boolean;
  audioOnly: boolean;
  webcastTitle: string | null;
  webcastSpeakerName: string | null;
  previewImageURL: string | null;
};

export function publicWebcastReplays({ results }: { results: Webcast[] }) {
  return results
    .filter((webcast) => webcast.isCompleted && webcast.webcastReplay && webcast.passwordProtected === false)
    .sort((a, b) => b.startTime - a.startTime)
    .map((webcast) => ({
      id: webcast.webcastID,
      date: new Date(webcast.startTime * 1000).toISOString(),
      expiresAt: (webcast.startTime + REPLAY_WINDOW_SECONDS) * 1000,
      title: webcast.webcastTitle?.trim() || 'Church service',
      speaker: webcast.webcastSpeakerName,
      thumbnail: webcast.previewImageURL,
      audioOnly: webcast.audioOnly,
    }));
}
