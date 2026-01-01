export type PublishParams = {
  title: string
  artist?: string
  description?: string
  spotifyUrl: string
}

// Instagram publishing is disabled.
export async function publishToInstagram(_params: PublishParams) {
  return { ok: false, error: 'Instagram publishing disabled' }
}
