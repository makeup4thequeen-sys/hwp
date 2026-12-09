-- Allow Highway Hub to publish and read its JSON update manifest from game-downloads.
update storage.buckets
set allowed_mime_types = array_append(coalesce(allowed_mime_types, array[]::text[]), 'application/json')
where id = 'game-downloads'
  and not ('application/json' = any(coalesce(allowed_mime_types, array[]::text[])));
