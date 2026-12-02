/**
 * Rádio — the three tapes on /radio. Each tape is one Spotify track (its 30s preview).
 * `id` is the track id from the share link (open.spotify.com/track/<id>).
 * Title / artist / cover are stored here so the page shows them instantly
 * (cover = Spotify's 640px album art).
 */
export interface RadioTape {
  id: string;
  title: string;
  artist: string;
  cover: string;
  /**
   * Spotify's 30-second preview MP3 (taken from the track's embed page). Played with a
   * plain <audio> element so the page controls volume. Not an official API: if a link stops
   * working, grab the new one from open.spotify.com/embed/track/<id> ("audioPreview").
   */
  preview: string;
  /** Label colour (paper sticker on the shell) */
  label: string;
}

export const RADIO_TAPES: RadioTape[] = [
  {
    id: '4oVdhvxZrKQTM9ZsUIZa3S',
    title: 'December',
    artist: 'Neck Deep',
    cover: 'https://i.scdn.co/image/ab67616d0000b273858e191c07bf2ab4b9992dd7',
    preview: 'https://p.scdn.co/mp3-preview/aa27f761307c81510126ad7b0f23615241d8c2b4',
    label: '#f3d3d9',
  },
  {
    id: '3vqncwFkp7HynTUnsLxqWw',
    title: 'Family And Friends',
    artist: "Arm's Length",
    cover: 'https://i.scdn.co/image/ab67616d0000b2730433253f3c025c82fb2c5374',
    preview: 'https://p.scdn.co/mp3-preview/81f5195b16a3df7929ce0254f4fff02e3c81011d',
    label: '#f1e3a8',
  },
  {
    id: '003vvx7Niy0yvhvHt4a68B',
    title: 'Mr. Brightside',
    artist: 'The Killers',
    cover: 'https://i.scdn.co/image/ab67616d0000b273ccdddd46119a4ff53eaf1f5d',
    preview: 'https://p.scdn.co/mp3-preview/848b1bd5544e82f62f9cfcec65362d0f5369781f',
    label: '#cfe1ef',
  },
];
